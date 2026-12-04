import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useSimulationStore } from '../hooks/useSimulationStore'
import { Line } from '@react-three/drei'

interface PathVisualizationProps {
  path: Array<{ x: number; y: number }>
}

export function PathVisualization({ path }: PathVisualizationProps) {
  const { robot, showPath, travelledPath } = useSimulationStore()
  const pulsePhase = useRef(0)

  // Animate path pulse effect
  useFrame((state, delta) => {
    pulsePhase.current += delta * 2
  })

  // Build planned path line positions
  const buildPlannedPathData = () => {
    if (path.length < 2) return [] as [number, number, number][]

    return path.map(point => [point.x, 0.05, point.y] as [number, number, number])
  }

  // Build travelled path line positions
  const buildTravelledPathData = () => {
    if (travelledPath.length < 2) return [] as [number, number, number][]

    return travelledPath.map(point => [point.x, 0.03, point.y] as [number, number, number])
  }

  // Create waypoint marker data
  const createWaypointData = () => {
    const waypoints: Array<{ x: number; y: number; z: number; isStart: boolean; isEnd: boolean; isCorner: boolean }> = []
    for (let i = 0; i < path.length; i++) {
      const point = path[i]
      const isStart = i === 0
      const isEnd = i === path.length - 1
      const isCorner = i > 0 && i < path.length - 1

      if (isStart || isEnd || isCorner) {
        waypoints.push({ x: point.x, y: 0.1, z: point.y, isStart, isEnd, isCorner })
      }
    }
    return waypoints
  }

  const plannedData = buildPlannedPathData()
  const travelledData = buildTravelledPathData()
  const waypointData = createWaypointData()

  return (
    <group name="path-visualization">
      {/* Planned Path - Animated gradient line */}
      {showPath && plannedData.length > 0 && (
                <Line
          points={plannedData}
          color="#06b6d4"
          lineWidth={0.003}
          dashed={true}
          dashScale={2}
          dashSize={0.3}
          gapSize={0.15}
          dashOffset={pulsePhase.current}
          transparent={true}
          opacity={0.8}
          depthWrite={false}
        />
      )}

      {/* Travelled Path - Solid green line */}
      {travelledData.length > 0 && (
                <Line
          points={travelledData}
          color="#10b981"
          lineWidth={0.004}
          transparent={true}
          opacity={0.9}
          depthWrite={false}
        />
      )}

      {/* Waypoint Markers */}
      {showPath && path.length > 0 && waypointData.length > 0 && (
        <group name="waypoints">
          {waypointData.map((wp, i) => (
            <WaypointMarker
              key={i}
              position={{ x: wp.x, y: wp.y, z: wp.z }}
              isStart={wp.isStart}
              isEnd={wp.isEnd}
            />
          ))}
        </group>
      )}

      {/* Path Direction Arrows */}
      {showPath && path.length > 2 && (
        <PathDirectionArrows path={path} phase={pulsePhase.current} />
      )}

      {/* Next Target Indicator */}
      {robot.navigationStatus === 'NAVIGATING' && path.length > 0 && (
        <NextTargetIndicator target={path[1] || path[0]} />
      )}
    </group>
  )
}

// Animated Waypoint Marker
function WaypointMarker({ position, isStart, isEnd }: { position: { x: number; y: number; z: number }; isStart: boolean; isEnd: boolean }) {
  const time = typeof window !== 'undefined' ? performance.now() / 1000 : 0
  const bounce = Math.sin(time * 2) * 0.02
  const pulse = 1 + Math.sin(time * 3) * 0.15

  return (
    <group position={[position.x, position.y + bounce, position.z]} scale={pulse}>
      {/* Waypoint sphere */}
      <mesh>
        <sphereGeometry args={[isStart || isEnd ? 0.08 : 0.05, 16, 16]} />
        <meshBasicMaterial
          color={isStart ? '#10b981' : isEnd ? '#ef4444' : '#f59e0b'}
          transparent
          opacity={0.8}
          depthWrite={false}
        />
      </mesh>
      {/* Glow ring */}
      <mesh position={[0, -0.02, 0]}>
        <sphereGeometry args={[isStart || isEnd ? 0.12 : 0.08, 16, 8]} />
        <meshBasicMaterial
          color={isStart ? '#10b981' : isEnd ? '#ef4444' : '#f59e0b'}
          transparent
          opacity={0.3}
          depthWrite={false}
          side={2}
        />
      </mesh>
      {/* Label */}
      {(isStart || isEnd) && (
        <mesh position={[0, 0.15, 0]}>
          <sphereGeometry args={[0.001, 4, 4]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      )}
    </group>
  )
}

// Direction arrows along the path
function PathDirectionArrows({ path, phase }: { path: Array<{ x: number; y: number }>; phase: number }) {
  const arrows: JSX.Element[] = []

  for (let i = 1; i < path.length; i++) {
    const prev = path[i - 1]
    const curr = path[i]
    const dx = curr.x - prev.x
    const dy = curr.y - prev.y
    const dist = Math.sqrt(dx * dx + dy * dy)

    // Place arrow at 30% and 70% of segment
    for (const t of [0.3, 0.7]) {
      const x = prev.x + dx * t
      const y = prev.y + dy * t
      const angle = Math.atan2(dy, dx)

      // Animate arrow along path
      const animatedT = (t + phase * 0.1) % 1
      const animatedX = prev.x + dx * animatedT
      const animatedY = prev.y + dy * animatedT

      arrows.push(
        <mesh
          key={`${i}-${t}`}
          position={[animatedX, 0.07, animatedY]}
          rotation={[0, angle, 0]}
        >
          <group>
            <mesh>
              <sphereGeometry args={[0.03, 8, 8]} />
              <meshBasicMaterial color="#06b6d4" transparent opacity={0.8} depthWrite={false} />
            </mesh>
            <mesh position={[0.04, 0, 0]}>
              <coneGeometry args={[0.015, 0.04, 6]} />
              <meshBasicMaterial color="#06b6d4" transparent opacity={0.8} depthWrite={false} />
            </mesh>
          </group>
        </mesh>
      )
    }
  }

  return <group name="path-arrows">{arrows}</group>
}

// Next target indicator (shows where robot is heading next)
function NextTargetIndicator({ target }: { target: { x: number; y: number } }) {
  const time = typeof window !== 'undefined' ? performance.now() / 1000 : 0
  const pulse = 1 + Math.sin(time * 4) * 0.2
  const ringPulse = 0.5 + Math.sin(time * 3) * 0.5

  return (
    <group name="next-target" position={[target.x, 0, target.y]}>
      {/* Pulsing ring on ground */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[ringPulse * 0.5, ringPulse * 0.5, 1]}
      >
        <sphereGeometry args={[0.25, 32, 16]} />
        <meshBasicMaterial
          color="#06b6d4"
          transparent
          opacity={0.3 * ringPulse}
          depthWrite={false}
          side={2}
        />
      </mesh>

      {/* Target marker */}
      <group scale={pulse}>
        <mesh position={[0, 0.15, 0]}>
          <coneGeometry args={[0.06, 0.2, 8]} />
          <meshBasicMaterial color="#06b6d4" transparent opacity={0.9} depthWrite={false} side={2} />
        </mesh>
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <sphereGeometry args={[0.12, 16, 8]} />
          <meshBasicMaterial color="#06b6d4" transparent opacity={0.4} depthWrite={false} side={2} />
        </mesh>
      </group>

      {/* "NEXT" label particles */}
      <TargetParticles />
    </group>
  )
}

function TargetParticles() {
  const time = typeof window !== 'undefined' ? performance.now() / 1000 : 0
  const particles: JSX.Element[] = []

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + time
    const radius = 0.15 + Math.sin(time * 2 + i) * 0.05
    const height = 0.1 + Math.sin(time * 3 + i) * 0.1

    particles.push(
      <mesh
        key={i}
        position={[Math.cos(angle) * radius, height, Math.sin(angle) * radius]}
        scale={0.5 + Math.sin(time * 4 + i) * 0.5}
      >
        <sphereGeometry args={[0.02, 6, 6]} />
        <meshBasicMaterial color="#06b6d4" transparent opacity={0.8} depthWrite={false} />
      </mesh>
    )
  }

  return <group name="target-particles">{particles}</group>
}
