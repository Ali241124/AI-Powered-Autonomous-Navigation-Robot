import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useSimulationStore } from '../hooks/useSimulationStore'

export function Robot() {
  const { robot, mode } = useSimulationStore()

  // Animation state
  const wheelRotationRef = useRef(0)
  const lidarRotationRef = useRef(0)

  // Animate wheels and LiDAR
  useFrame((state, delta) => {
    if (mode.isPaused) return

    const speed = Math.abs(robot.linearVelocity.x) + Math.abs(robot.linearVelocity.y)
    wheelRotationRef.current += speed * delta * 10
    lidarRotationRef.current += delta * 5 // 5 rad/s LiDAR rotation
  })

  // Convert quaternion to Euler for rotation display
  const yaw = robot.rotation ? Math.atan2(
    2 * (robot.rotation.w * robot.rotation.z + robot.rotation.x * robot.rotation.y),
    1 - 2 * (robot.rotation.y ** 2 + robot.rotation.z ** 2)
  ) : 0

  return (
    <group name="robot" position={[robot.position.x, robot.position.y, robot.position.z]} rotation={[0, yaw, 0]}>
      {/* Robot Base - TurtleBot3 Waffle style */}
      <mesh name="base" castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.19, 0.08, 32]} />
        <meshStandardMaterial color="#1f2937" roughness={0.4} metalness={0.6} />
      </mesh>

      {/* Top Plate */}
      <mesh name="top-plate" position={[0, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.03, 32]} />
        <meshStandardMaterial color="#374151" roughness={0.3} metalness={0.7} />
      </mesh>

      {/* Wheels - Differential Drive */}
      <Wheel name="wheel-left" position={[-0.16, -0.04, 0]} rotation={wheelRotationRef} />
      <Wheel name="wheel-right" position={[0.16, -0.04, 0]} rotation={wheelRotationRef} />

      {/* Caster Wheels */}
      <CasterWheel name="caster-front" position={[0, -0.04, 0.16]} />
      <CasterWheel name="caster-rear" position={[0, -0.04, -0.16]} />

      {/* LiDAR Mount */}
      <group name="lidar-mount" position={[0, 0.08, 0]}>
        <mesh name="lidar-base" castShadow receiveShadow>
          <cylinderGeometry args={[0.06, 0.06, 0.02, 16]} />
          <meshStandardMaterial color="#374151" roughness={0.4} metalness={0.5} />
        </mesh>

        {/* LiDAR Sensor (rotating) */}
        <group name="lidar-sensor" rotation={[0, lidarRotationRef.current, 0]}>
          <mesh name="lidar-body" castShadow receiveShadow>
            <cylinderGeometry args={[0.05, 0.04, 0.06, 16]} />
            <meshStandardMaterial color="#111827" roughness={0.2} metalness={0.8} />
          </mesh>
          <mesh name="lidar-cap" position={[0, 0.04, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.04, 0.03, 0.01, 16]} />
            <meshStandardMaterial color="#06b6d4" roughness={0.1} metalness={0.9} emissive="#06b6d4" emissiveIntensity={0.5} />
          </mesh>
          {/* LiDAR detail - scan line indicator */}
          <mesh name="lidar-scan-indicator" position={[0.045, 0.02, 0]} castShadow>
            <boxGeometry args={[0.01, 0.02, 0.005]} />
            <meshBasicMaterial color="#06b6d4" transparent opacity={0.8} />
          </mesh>
        </group>
      </group>

      {/* Camera Mount (front) */}
      <group name="camera-mount" position={[0.18, 0.08, 0]}>
        <mesh name="camera-body" castShadow receiveShadow>
          <boxGeometry args={[0.04, 0.03, 0.04]} />
          <meshStandardMaterial color="#374151" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh name="camera-lens" position={[0.022, 0, 0]} castShadow>
          <cylinderGeometry args={[0.015, 0.015, 0.01, 12]} />
          <meshStandardMaterial color="#1e3a5f" roughness={0.1} metalness={0.9} />
        </mesh>
      </group>

      {/* IMU / Electronics Box (rear) */}
      <mesh name="imu-box" position={[-0.16, 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.06, 0.05, 0.08]} />
        <meshStandardMaterial color="#374151" roughness={0.5} metalness={0.3} />
      </mesh>

      {/* Battery Indicator LED */}
      <mesh name="battery-led" position={[0, 0.08, 0.18]} castShadow>
        <sphereGeometry args={[0.015, 8, 8]} />
        <meshBasicMaterial
          color={robot.batteryLevel > 20 ? '#10b981' : robot.batteryLevel > 10 ? '#f59e0b' : '#ef4444'}
          transparent
          opacity={0.9}
        />
      </mesh>

      {/* Status LED Ring (around LiDAR) */}
      <StatusLEDRing status={robot.navigationStatus} />

      {/* Direction Indicator (arrow showing forward direction) */}
      <DirectionIndicator />

      {/* Collision Visualizer */}
      {robot.collisions > 0 && <CollisionEffect count={robot.collisions} />}
    </group>
  )
}

// Wheel Component
function Wheel({ name, position, rotation }: { name: string; position: [number, number, number]; rotation: { current: number } }) {
  return (
    <group name={name} position={position}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.033, 0.033, 0.02, 16]} />
        <meshStandardMaterial color="#111827" roughness={0.6} metalness={0.2} />
      </mesh>
      {/* Wheel tread pattern */}
      <mesh rotation={[Math.PI / 2, 0, rotation.current]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 0.022, 8]} />
        <meshStandardMaterial color="#1f2937" roughness={0.8} metalness={0.1} wireframe />
      </mesh>
    </group>
  )
}

// Caster Wheel Component
function CasterWheel({ name, position }: { name: string; position: [number, number, number] }) {
  return (
    <group name={name} position={position}>
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[0.02, 8, 8]} />
        <meshStandardMaterial color="#374151" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[0, -0.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.015, 0.015, 0.01, 8]} />
        <meshStandardMaterial color="#111827" roughness={0.6} metalness={0.2} />
      </mesh>
    </group>
  )
}

// Status LED Ring - shows robot status with colors
function StatusLEDRing({ status }: { status: string }) {
  const statusColors: Record<string, string> = {
    IDLE: '#64748b',
    NAVIGATING: '#06b6d4',
    ARRIVED: '#10b981',
    BLOCKED: '#f59e0b',
    FAILED: '#ef4444',
    RECOVERING: '#8b5cf6',
  }

  const color = statusColors[status] || '#64748b'
  const isPulsing = status === 'NAVIGATING' || status === 'RECOVERING'

  return (
    <group name="status-led-ring" position={[0, 0.11, 0]}>
      <RingSegment angle={0} color={color} pulsing={isPulsing} />
      <RingSegment angle={Math.PI / 2} color={color} pulsing={isPulsing} />
      <RingSegment angle={Math.PI} color={color} pulsing={isPulsing} />
      <RingSegment angle={3 * Math.PI / 2} color={color} pulsing={isPulsing} />
    </group>
  )
}

function RingSegment({ angle, color, pulsing }: { angle: number; color: string; pulsing: boolean }) {
  const time = typeof window !== 'undefined' ? performance.now() / 1000 : 0
  const pulse = pulsing ? 0.5 + 0.5 * Math.sin(time * 3) : 1

  return (
    <mesh
      position={[Math.cos(angle) * 0.07, 0, Math.sin(angle) * 0.07]}
      rotation={[0, angle, 0]}
      scale={pulse}
    >
      <boxGeometry args={[0.02, 0.02, 0.005]} />
      <meshBasicMaterial color={color} transparent opacity={0.8 * pulse} />
    </mesh>
  )
}

// Direction Indicator Arrow
function DirectionIndicator() {
  return (
    <group name="direction-indicator" position={[0.22, 0.08, 0]}>
      {/* Arrow shaft */}
      <mesh castShadow>
        <boxGeometry args={[0.08, 0.02, 0.01]} />
        <meshStandardMaterial color="#06b6d4" roughness={0.2} metalness={0.8} emissive="#06b6d4" emissiveIntensity={0.3} />
      </mesh>
      {/* Arrow head */}
      <mesh position={[0.05, 0, 0]} castShadow>
        <coneGeometry args={[0.015, 0.03, 8]} />
        <meshStandardMaterial color="#06b6d4" roughness={0.2} metalness={0.8} emissive="#06b6d4" emissiveIntensity={0.3} />
      </mesh>
    </group>
  )
}

// Collision Effect - brief flash when collision occurs
function CollisionEffect({ count }: { count: number }) {
  return (
    <group name="collision-effect">
      <mesh
        name="collision-flash"
        position={[0, 0.15, 0]}
        scale={[1 + count * 0.1, 1 + count * 0.1, 1 + count * 0.1]}
      >
        <sphereGeometry args={[0.25, 16, 16]} />
        <meshBasicMaterial
          color="#ef4444"
          transparent
          opacity={0.3}
          side={2} // DoubleSide
        />
      </mesh>
    </group>
  )
}