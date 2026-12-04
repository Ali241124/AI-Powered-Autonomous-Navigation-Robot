import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useSimulationStore } from '../hooks/useSimulationStore'
import { Line } from '@react-three/drei'
import { isInCollision } from '../utils/pathfinding'

interface LidarHit {
  angle: number
  distance: number
  point: { x: number; y: number }
  intensity: number
}

export function LidarVisualization() {
  const { robot, showSensors } = useSimulationStore()

  // LiDAR simulation parameters
  const numRays = 360
  const maxRange = 5.0

  // Generate LiDAR hits
  const hits = generateLidarHits(robot.position, robot.rotation, numRays, maxRange)

  // Animate sweep
  const sweepAngle = useRef(0)
  useFrame((state, delta) => {
    sweepAngle.current += delta * 3 // 3 rad/s sweep
    if (sweepAngle.current > Math.PI * 2) sweepAngle.current -= Math.PI * 2
  })

  return (
    <group name="lidar-visualization" position={[robot.position.x, 0.14, robot.position.z]}>
      {/* LiDAR Rays - visualize as lines from origin to each hit */}
      {showSensors && hits.map((hit, i) => (
        <Line
          key={i}
          points={[
            [0, 0.14, 0],
            [hit.point.x, 0.14, hit.point.y]
          ]}
          color="#06b6d4"
          transparent={true}
          opacity={0.3}
          lineWidth={0.01}
        />
      ))}

      {/* LiDAR Points Cloud */}
      {showSensors && hits.map((hit, i) => (
        <mesh key={i} position={[hit.point.x, 0.14, hit.point.y]}>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshBasicMaterial color="#06b6d4" transparent opacity={0.6} depthWrite={false} />
        </mesh>
      ))}

      {/* Sweep Line - rotating line showing current angle */}
      <Line
        points={[
          [0, 0.14, 0],
          [Math.cos(sweepAngle.current) * maxRange, 0.14, Math.sin(sweepAngle.current) * maxRange]
        ]}
        color="#f59e0b"
        transparent={true}
        opacity={0.8}
        lineWidth={0.02}
      />

      {/* Range Rings */}
      {Array.from({ length: 5 }, (_, i) => i + 1).map(radius => (
        <mesh
          key={radius}
          position={[0, 0.14, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[radius * 0.2 - 0.02, radius * 0.2, 64]} />
          <meshBasicMaterial
            color="#10b981"
            transparent
            opacity={0.1}
            side={2}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* LiDAR Origin Marker */}
      <mesh position={[0, 0.14, 0]}>
        <sphereGeometry args={[0.03, 16, 16]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.9} depthWrite={false} />
      </mesh>
    </group>
  )
}

// Helper: generate synthetic LiDAR hits with ray casting (replace with real ROS 2 data)
function generateLidarHits(
  robotPos: { x: number; y: number; z: number },
  robotRot: { x: number; y: number; z: number; w: number } | null,
  numRays: number,
  maxRange: number
): LidarHit[] {
  const hits: LidarHit[] = []

  // Get robot yaw from quaternion
  let yaw = 0
  if (robotRot) {
    yaw = Math.atan2(
      2 * (robotRot.w * robotRot.z + robotRot.x * robotRot.y),
      1 - 2 * (robotRot.y ** 2 + robotRot.z ** 2)
    )
  }

  for (let i = 0; i < numRays; i++) {
    const angle = yaw + (i / numRays) * Math.PI * 2
    const hit = castRay(robotPos, angle, maxRange)
    hits.push(hit)
  }

  return hits
}

function castRay(
  origin: { x: number; y: number; z: number },
  angle: number,
  maxRange: number
): LidarHit {
  // Ray direction
  const dx = Math.cos(angle)
  const dy = Math.sin(angle)

  // Step along ray
  const stepSize = 0.05
  let distance = 0

  while (distance < maxRange) {
    const x = origin.x + dx * distance
    const y = origin.z + dy * distance // z is y in 2D

    // Check collision with obstacles
    if (isInCollision({ x, y })) {
      // Add some noise to simulate real sensor
      const noise = (Math.random() - 0.5) * 0.02
      return {
        angle,
        distance: distance + noise,
        point: { x: x + dx * noise, y: y + dy * noise },
        intensity: 1.0 - distance / maxRange,
      }
    }

    distance += stepSize
  }

  // No hit - return max range
  return {
    angle,
    distance: maxRange,
    point: { x: origin.x + dx * maxRange, y: origin.z + dy * maxRange },
    intensity: 0.1,
  }
}