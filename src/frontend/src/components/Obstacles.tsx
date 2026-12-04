import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useSimulationStore } from '../hooks/useSimulationStore'
import { Obstacle, RobotState } from '../hooks/useSimulationStore'

// Extended obstacle type for dynamic obstacles with physics
interface DynamicObstacle {
  id: string
  position: { x: number; y: number; z: number }
  velocity: { x: number; y: number; z: number }
  radius: number
  height: number
  color: string
  type: 'person' | 'pet' | 'object'
}

// Convert store Obstacle to DynamicObstacle
function convertToDynamicObstacle(obs: Obstacle): DynamicObstacle {
  const typeMap: Record<string, 'person' | 'pet' | 'object'> = {
    'box': 'object',
    'chair': 'object',
    'table': 'object',
    'pedestrian': 'person',
  }
  const colorMap: Record<string, string> = {
    'box': '#64748b',
    'chair': '#8b5cf6',
    'table': '#f59e0b',
    'pedestrian': '#f59e0b',
  }
  return {
    id: obs.id,
    position: obs.position,
    velocity: { x: obs.velocity?.x || 0, y: 0, z: obs.velocity?.y || 0 },
    radius: Math.max(obs.scale.x, obs.scale.z) * 0.5,
    height: obs.scale.y,
    color: colorMap[obs.type] || '#64748b',
    type: typeMap[obs.type] || 'object',
  }
}

export function Obstacles() {
  const { obstacles, robot, mode } = useSimulationStore()

  return (
    <group name="obstacles">
      {/* Static furniture from house environment (already in HouseEnvironment) */}
      {/* This component handles DYNAMIC obstacles only */}

      {obstacles
        .filter(obs => obs.isDynamic)
        .map((obstacle) => (
          <DynamicObstacle key={obstacle.id} obstacle={convertToDynamicObstacle(obstacle)} robot={robot} isPaused={mode.isPaused} />
        ))}
    </group>
  )
}

function DynamicObstacle({ obstacle, robot, isPaused }: { obstacle: DynamicObstacle; robot: RobotState; isPaused: boolean }) {
  const positionRef = useRef({ x: obstacle.position.x, y: obstacle.position.y, z: obstacle.position.z })
  const velocityRef = useRef({ x: obstacle.velocity.x, y: obstacle.velocity.y, z: obstacle.velocity.z })
  const animationTime = useRef(0)
  const collisionFlash = useRef(0)

  // Update obstacle physics
  useFrame((state, delta) => {
    if (isPaused) return

    animationTime.current += delta

    // Simple wandering behavior for dynamic obstacles
    const wanderForce = { x: Math.sin(animationTime.current * 0.5 + obstacle.id.charCodeAt(0)) * 0.3, y: 0, z: Math.cos(animationTime.current * 0.7 + obstacle.id.charCodeAt(0)) * 0.3 }

    // Avoid robot if too close
    const toRobot = { x: robot.position.x - positionRef.current.x, y: robot.position.y - positionRef.current.y, z: robot.position.z - positionRef.current.z }
    const distToRobot = Math.sqrt(toRobot.x * toRobot.x + toRobot.z * toRobot.z)

    let avoidForce = { x: 0, y: 0, z: 0 }
    if (distToRobot < 1.5 && distToRobot > 0.01) {
      avoidForce = { x: toRobot.x / distToRobot * (-0.5 / distToRobot), y: 0, z: toRobot.z / distToRobot * (-0.5 / distToRobot) }
    }

    // Avoid walls/boundaries
    const bounds = 2.8 // Slightly inside 6m world
    let boundaryForce = { x: 0, y: 0, z: 0 }
    if (positionRef.current.x < -bounds) boundaryForce.x += (bounds + positionRef.current.x) * 0.5
    if (positionRef.current.x > bounds) boundaryForce.x -= (positionRef.current.x - bounds) * 0.5
    if (positionRef.current.z < -bounds) boundaryForce.z += (bounds + positionRef.current.z) * 0.5
    if (positionRef.current.z > bounds) boundaryForce.z -= (positionRef.current.z - bounds) * 0.5

    // Apply forces
    const acceleration = { x: wanderForce.x + avoidForce.x + boundaryForce.x, y: wanderForce.y + avoidForce.y + boundaryForce.y, z: wanderForce.z + avoidForce.z + boundaryForce.z }
    velocityRef.current.x += acceleration.x * delta
    velocityRef.current.y += acceleration.y * delta
    velocityRef.current.z += acceleration.z * delta

    // Limit speed
    const maxSpeed = obstacle.type === 'person' ? 0.5 : obstacle.type === 'pet' ? 0.8 : 0.2
    const currentSpeed = Math.sqrt(velocityRef.current.x * velocityRef.current.x + velocityRef.current.y * velocityRef.current.y + velocityRef.current.z * velocityRef.current.z)
    if (currentSpeed > maxSpeed) {
      velocityRef.current.x = (velocityRef.current.x / currentSpeed) * maxSpeed
      velocityRef.current.y = (velocityRef.current.y / currentSpeed) * maxSpeed
      velocityRef.current.z = (velocityRef.current.z / currentSpeed) * maxSpeed
    }

    // Apply velocity
    positionRef.current.x += velocityRef.current.x * delta
    positionRef.current.y += velocityRef.current.y * delta
    positionRef.current.z += velocityRef.current.z * delta

    // Keep Y at obstacle height
    positionRef.current.y = obstacle.height / 2

    // Collision flash decay
    if (collisionFlash.current > 0) {
      collisionFlash.current = Math.max(0, collisionFlash.current - delta * 2)
    }
  })

  // Check collision with robot
  const checkCollision = () => {
    const dx = positionRef.current.x - robot.position.x
    const dz = positionRef.current.z - robot.position.z
    const dist = Math.sqrt(dx * dx + dz * dz)
    const minDist = obstacle.radius + 0.25 // robot radius

    if (dist < minDist && collisionFlash.current === 0) {
      collisionFlash.current = 1.0
      // Trigger collision in store
      // This would be handled by the simulation loop
      return true
    }
    return false
  }

  const isColliding = checkCollision()

  // Different appearance based on type
  const renderObstacle = () => {
    switch (obstacle.type) {
      case 'person':
        return <PersonObstacle
          position={positionRef.current}
          velocity={velocityRef.current}
          color={obstacle.color}
          collisionFlash={collisionFlash.current}
        />
      case 'pet':
        return <PetObstacle
          position={positionRef.current}
          velocity={velocityRef.current}
          color={obstacle.color}
          collisionFlash={collisionFlash.current}
        />
      case 'object':
        return <ObjectObstacle
          position={positionRef.current}
          color={obstacle.color}
          collisionFlash={collisionFlash.current}
        />
      default:
        return <GenericObstacle
          position={positionRef.current}
          radius={obstacle.radius}
          height={obstacle.height}
          color={obstacle.color}
          collisionFlash={collisionFlash.current}
        />
    }
  }

  return (
    <group
      name={`obstacle-${obstacle.id}`}
      position={[positionRef.current.x, positionRef.current.y, positionRef.current.z]}
    >
      {renderObstacle()}

      {/* Collision radius visualization (debug) */}
      <CollisionRadiusIndicator radius={obstacle.radius + 0.25} visible={isColliding} />
    </group>
  )
}

// Person obstacle - walking human
function PersonObstacle({
  position,
  velocity,
  color = '#f59e0b',
  collisionFlash
}: {
  position: { x: number; y: number; z: number }
  velocity: { x: number; y: number; z: number }
  color: string
  collisionFlash: number
}) {
  const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y + velocity.z * velocity.z)
  const walkCycle = Math.sin(speed * 20 + position.x * 10) * 0.3

  return (
    <group name="person">
      {/* Body */}
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.15, 0.12, 0.6, 8]} />
        <meshStandardMaterial color={color} roughness={0.6} metalness={0.1} />
      </mesh>

      {/* Head */}
      <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.1, 12, 12]} />
        <meshStandardMaterial color="#fdb813" roughness={0.8} metalness={0.0} />
      </mesh>

      {/* Legs - animated walking */}
      <mesh
        position={[-0.08, 0.35 + Math.abs(walkCycle) * 0.1, walkCycle * 0.15]}
        rotation={[walkCycle * 0.5, 0, 0]}
        castShadow receiveShadow
      >
        <cylinderGeometry args={[0.04, 0.04, 0.7, 6]} />
        <meshStandardMaterial color="#1f2937" roughness={0.7} metalness={0.1} />
      </mesh>

      <mesh
        position={[0.08, 0.35 + Math.abs(walkCycle) * 0.1, -walkCycle * 0.15]}
        rotation={[-walkCycle * 0.5, 0, 0]}
        castShadow receiveShadow
      >
        <cylinderGeometry args={[0.04, 0.04, 0.7, 6]} />
        <meshStandardMaterial color="#1f2937" roughness={0.7} metalness={0.1} />
      </mesh>

      {/* Arms */}
      <mesh
        position={[-0.18, 1.1, -walkCycle * 0.1]}
        rotation={[walkCycle * 0.3, 0, -0.3]}
        castShadow receiveShadow
      >
        <cylinderGeometry args={[0.03, 0.03, 0.5, 6]} />
        <meshStandardMaterial color="#fdb813" roughness={0.8} metalness={0.0} />
      </mesh>

      <mesh
        position={[0.18, 1.1, walkCycle * 0.1]}
        rotation={[-walkCycle * 0.3, 0, 0.3]}
        castShadow receiveShadow
      >
        <cylinderGeometry args={[0.03, 0.03, 0.5, 6]} />
        <meshStandardMaterial color="#fdb813" roughness={0.8} metalness={0.0} />
      </mesh>

      {/* Collision flash */}
      {collisionFlash > 0 && (
        <mesh position={[0, 1, 0]} scale={[1 + collisionFlash, 1 + collisionFlash, 1 + collisionFlash]}>
          <sphereGeometry args={[0.3, 16, 16]} />
          <meshBasicMaterial
            color="#ef4444"
            transparent
            opacity={0.3 * collisionFlash}
            side={2}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Velocity indicator */}
      {speed > 0.1 && (
        <mesh position={[0, 1.6, 0]} rotation={[-Math.PI / 2, Math.atan2(velocity.x, velocity.z), 0]}>
          <coneGeometry args={[0.03, 0.1, 6]} />
          <meshBasicMaterial color={color} transparent opacity={0.6} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}

// Pet obstacle - cat/dog
function PetObstacle({
  position,
  velocity,
  color = '#8b5cf6',
  collisionFlash
}: {
  position: { x: number; y: number; z: number }
  velocity: { x: number; y: number; z: number }
  color: string
  collisionFlash: number
}) {
  const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y + velocity.z * velocity.z)
  const runCycle = Math.sin(speed * 40 + position.x * 20) * 0.5

  return (
    <group name="pet">
      {/* Body */}
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.4, 0.15, 0.2]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.1} />
      </mesh>

      {/* Head */}
      <mesh position={[0.22, 0.25, 0]} castShadow receiveShadow>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.1} />
      </mesh>

      {/* Ears */}
      <mesh position={[0.25, 0.32, 0.05]} castShadow>
        <coneGeometry args={[0.03, 0.06, 4]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.1} />
      </mesh>
      <mesh position={[0.25, 0.32, -0.05]} castShadow>
        <coneGeometry args={[0.03, 0.06, 4]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.1} />
      </mesh>

      {/* Legs - animated */}
      {[[ -0.15, 0.1 ], [ 0.15, 0.1 ], [ -0.15, -0.1 ], [ 0.15, -0.1 ]].map(([x, z], i) => (
        <mesh
          key={i}
          position={[x, 0.04 + Math.abs(runCycle) * 0.05, z + (i % 2 === 0 ? runCycle : -runCycle) * 0.1]}
          rotation={[runCycle * (i % 2 === 0 ? 1 : -1) * 0.8, 0, 0]}
          castShadow receiveShadow
        >
          <cylinderGeometry args={[0.025, 0.025, 0.12, 4]} />
          <meshStandardMaterial color={color} roughness={0.5} metalness={0.1} />
        </mesh>
      ))}

      {/* Tail */}
      <mesh position={[-0.22, 0.18, 0]} rotation={[0, 0, runCycle * 0.3]} castShadow>
        <cylinderGeometry args={[0.015, 0.005, 0.15, 4]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.1} />
      </mesh>

      {/* Collision flash */}
      {collisionFlash > 0 && (
        <mesh position={[0, 0.15, 0]} scale={[1 + collisionFlash, 1 + collisionFlash, 1 + collisionFlash]}>
          <sphereGeometry args={[0.25, 12, 12]} />
          <meshBasicMaterial
            color="#ef4444"
            transparent
            opacity={0.3 * collisionFlash}
            side={2}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Speed lines */}
      {speed > 0.3 && (
        <SpeedLines velocity={velocity} />
      )}
    </group>
  )
}

// Falling/moving object obstacle
function ObjectObstacle({
  position,
  color = '#64748b',
  collisionFlash
}: {
  position: { x: number; y: number; z: number }
  color: string
  collisionFlash: number
}) {
  return (
    <group name="object">
      {/* Box/Crate */}
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.35, 0.4, 0.35]} />
        <meshStandardMaterial color={color} roughness={0.6} metalness={0.2} />
      </mesh>

      {/* Detail lines */}
      <mesh position={[0, 0.2, 0.18]} castShadow>
        <boxGeometry args={[0.36, 0.41, 0.01]} />
        <meshStandardMaterial color="#374151" roughness={0.8} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.2, -0.18]} castShadow>
        <boxGeometry args={[0.36, 0.41, 0.01]} />
        <meshStandardMaterial color="#374151" roughness={0.8} metalness={0.1} />
      </mesh>
      <mesh position={[0.18, 0.2, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
        <boxGeometry args={[0.36, 0.41, 0.01]} />
        <meshStandardMaterial color="#374151" roughness={0.8} metalness={0.1} />
      </mesh>
      <mesh position={[-0.18, 0.2, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
        <boxGeometry args={[0.36, 0.41, 0.01]} />
        <meshStandardMaterial color="#374151" roughness={0.8} metalness={0.1} />
      </mesh>

      {/* Collision flash */}
      {collisionFlash > 0 && (
        <mesh position={[0, 0.2, 0]} scale={[1 + collisionFlash * 0.5, 1 + collisionFlash * 0.5, 1 + collisionFlash * 0.5]}>
          <boxGeometry args={[0.5, 0.55, 0.5]} />
          <meshBasicMaterial
            color="#ef4444"
            transparent
            opacity={0.3 * collisionFlash}
            side={2}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  )
}

// Generic obstacle fallback
function GenericObstacle({
  position,
  radius = 0.2,
  height = 0.4,
  color = '#64748b',
  collisionFlash
}: {
  position: { x: number; y: number; z: number }
  radius: number
  height: number
  color: string
  collisionFlash: number
}) {
  return (
    <group name="generic-obstacle">
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, height, 12]} />
        <meshStandardMaterial color={color} roughness={0.6} metalness={0.2} />
      </mesh>

      {collisionFlash > 0 && (
        <mesh position={[0, height / 2, 0]} scale={[1 + collisionFlash, 1 + collisionFlash, 1 + collisionFlash]}>
          <cylinderGeometry args={[radius * 1.5, radius * 1.5, height * 1.2, 16]} />
          <meshBasicMaterial
            color="#ef4444"
            transparent
            opacity={0.3 * collisionFlash}
            side={2}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  )
}

// Collision radius indicator (for debugging)
function CollisionRadiusIndicator({ radius, visible }: { radius: number; visible: boolean }) {
  if (!visible) return null

  return (
    <mesh
      position={[0, 0.02, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <sphereGeometry args={[radius, 32, 16]} />
      <meshBasicMaterial
        color="#ef4444"
        transparent
        opacity={0.2}
        side={2}
        depthWrite={false}
        wireframe
      />
    </mesh>
  )
}

// Speed lines effect for fast-moving obstacles
function SpeedLines({ velocity }: { velocity: { x: number; y: number; z: number } }) {
  const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y + velocity.z * velocity.z)
  if (speed < 0.3) return null

  const lines: JSX.Element[] = []
  const angle = Math.atan2(velocity.x, velocity.z)

  for (let i = 0; i < 3; i++) {
    const offset = (i - 1) * 0.1
    const length = 0.2 + speed * 0.3

    lines.push(
      <mesh
        key={i}
        position={[Math.sin(angle) * offset, 0.15, Math.cos(angle) * offset]}
        rotation={[0, angle + Math.PI, 0]}
        scale={[1, 1, length]}
      >
        <boxGeometry args={[0.01, 0.01, 1]} />
        <meshBasicMaterial
          color="#8b5cf6"
          transparent
          opacity={0.4 * (1 - i * 0.2)}
          depthWrite={false}
        />
      </mesh>
    )
  }

  return <group name="speed-lines">{lines}</group>
}