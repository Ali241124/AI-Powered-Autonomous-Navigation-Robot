import { useSimulationStore } from '../hooks/useSimulationStore'
import { Text as DreiText } from '@react-three/drei'

// TextProps type from troika-three-text (re-exported by @react-three/drei)
interface TextProps {
  text: string
  fontSize?: number
  color?: string | number
  anchorX?: 'left' | 'center' | 'right'
  anchorY?: 'top' | 'middle' | 'bottom'
  position?: [number, number, number]
  rotation?: [number, number, number]
  letterSpacing?: number
  font?: string
  maxWidth?: number
  outlineWidth?: number
  outlineColor?: string
  outlineOpacity?: number
  fontWeight?: string
  opacity?: number
}

// Room configuration with positions and colors
export const ROOM_CONFIG = {
  living_room: {
    position: { x: 1.0, y: 0.15, z: 1.0 },
    color: '#3b82f6',
    label: 'LIVING ROOM',
    icon: '🛋️',
  },
  kitchen: {
    position: { x: 4.0, y: 0.15, z: 1.0 },
    color: '#f97316',
    label: 'KITCHEN',
    icon: '🍳',
  },
  bedroom: {
    position: { x: 1.0, y: 0.15, z: 4.0 },
    color: '#8b5cf6',
    label: 'BEDROOM',
    icon: '🛏️',
  },
  bathroom: {
    position: { x: 4.0, y: 0.15, z: 4.0 },
    color: '#14b8a6',
    label: 'BATHROOM',
    icon: '🚿',
  },
  hallway: {
    position: { x: 2.5, y: 0.15, z: 2.5 },
    color: '#64748b',
    label: 'HALLWAY',
    icon: '🚪',
  },
}

export type RoomId = keyof typeof ROOM_CONFIG

export function RoomLabels() {
  const { robot, selectedRoom, showSensors } = useSimulationStore()

  return (
    <group name="room-labels">
      {Object.entries(ROOM_CONFIG).map(([roomId, config]) => (
        <RoomLabel
          key={roomId}
          roomId={roomId as RoomId}
          config={config}
          isSelected={selectedRoom === roomId}
          isCurrentRoom={isRobotInRoom(robot.position, roomId as RoomId)}
          robotPosition={robot.position}
        />
      ))}
    </group>
  )
}

function isRobotInRoom(robotPos: { x: number; y: number; z: number }, roomId: RoomId): boolean {
  const config = ROOM_CONFIG[roomId]
  const dx = Math.abs(robotPos.x - config.position.x)
  const dz = Math.abs(robotPos.z - config.position.z)
  return dx < 1.5 && dz < 1.5
}

interface RoomLabelProps {
  roomId: RoomId
  config: typeof ROOM_CONFIG[RoomId]
  isSelected: boolean
  isCurrentRoom: boolean
  robotPosition: { x: number; y: number; z: number }
}

function RoomLabel({ roomId, config, isSelected, isCurrentRoom, robotPosition }: RoomLabelProps) {
  const time = typeof window !== 'undefined' ? performance.now() / 1000 : 0
  const bounce = Math.sin(time * 2 + config.position.x + config.position.z) * 0.03
  const pulse = isSelected ? 1 + Math.sin(time * 4) * 0.1 : 1
  const glowPulse = isCurrentRoom ? 0.5 + Math.sin(time * 3) * 0.3 : 0

  // Calculate distance to robot for fade effect
  const dx = robotPosition.x - config.position.x
  const dz = robotPosition.z - config.position.z
  const dist = Math.sqrt(dx * dx + dz * dz)
  const fadeOpacity = Math.max(0.3, 1 - dist / 6)

  return (
    <group
      name={`label-${roomId}`}
      position={[config.position.x, config.position.y + bounce, config.position.z]}
      scale={pulse}
    >
      {/* Background panel */}
      <LabelBackground
        color={config.color}
        isSelected={isSelected}
        isCurrentRoom={isCurrentRoom}
        glowPulse={glowPulse}
      />

      {/* Room icon */}
      <LabelIcon icon={config.icon} color={config.color} />

      {/* Room name text */}
      <LabelText
        text={config.label}
        color={config.color}
        isSelected={isSelected}
      />

      {/* Status indicator */}
      {isCurrentRoom && <CurrentRoomIndicator color={config.color} />}
      {isSelected && <SelectedIndicator color={config.color} />}

      {/* Distance to robot */}
      <DistanceIndicator distance={dist} color={config.color} />
    </group>
  )
}

// Background panel with glassmorphism effect
function LabelBackground({
  color,
  isSelected,
  isCurrentRoom,
  glowPulse
}: {
  color: string
  isSelected: boolean
  isCurrentRoom: boolean
  glowPulse: number
}) {
  const hexColor = parseInt(color.replace('#', ''), 16)
  const r = ((hexColor >> 16) & 255) / 255
  const g = ((hexColor >> 8) & 255) / 255
  const b = (hexColor & 255) / 255

  return (
    <group name="background">
      {/* Main panel */}
      <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.2, 0.5]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isSelected ? 0.3 : isCurrentRoom ? 0.25 : 0.15}
          side={2}
          depthWrite={false}
        />
      </mesh>

      {/* Glassmorphism highlight */}
      <mesh position={[0, 0.121, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.15, 0.45]} />
        <meshBasicMaterial
          color="#ffffff"
          transparent
          opacity={0.05}
          side={2}
          depthWrite={false}
        />
      </mesh>

      {/* Glow ring for current room */}
      {isCurrentRoom && (
        <mesh position={[0, 0.119, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1 + glowPulse * 0.3, 1 + glowPulse * 0.3, 1]}>
          <planeGeometry args={[1.4, 0.7]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.2 * glowPulse}
            side={2}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Selection border */}
      {isSelected && (
        <mesh position={[0, 0.118, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.3, 0.6]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.5}
            side={2}
            depthWrite={false}
            wireframe
          />
        </mesh>
      )}
    </group>
  )
}

// Room icon
function LabelIcon({ icon, color }: { icon: string; color: string }) {
  return (
    <group position={[0, 0.35, 0.01]}>
      <planeGeometry args={[0.4, 0.4]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.9}
        depthWrite={false}
        // Using a sprite-like approach with the icon as texture would be better
        // For now, using a colored square with the icon as text overlay
      />
    </group>
  )
}

// Room name text using troika-three-text
function LabelText({ text, color, isSelected }: { text: string; color: string; isSelected: boolean }) {
  const textProps: TextProps = {
    text,
    fontSize: 0.12,
    color,
    anchorX: "center",
    anchorY: "middle",
    position: [0, 0.35, 0.02],
    rotation: [-Math.PI / 2, 0, 0],
    letterSpacing: 0.02,
    font: "https://fonts.gstatic.com/s/roboto/v30/KFOmCnqEu92Fr1Mu4mxK.woff2",
    maxWidth: 1.0,
    outlineWidth: isSelected ? 0.003 : 0,
    outlineColor: color,
    outlineOpacity: isSelected ? 0.8 : 0,
  }
  return <DreiText {...textProps}>
        {textProps.text}
      </DreiText>
}

// Current room indicator (robot is here)
function CurrentRoomIndicator({ color }: { color: string }) {
  const time = typeof window !== 'undefined' ? performance.now() / 1000 : 0
  const pulse = 0.5 + Math.sin(time * 4) * 0.5

  const textProps: TextProps = {
    text: "ROBOT HERE",
    fontSize: 0.06,
    color,
    anchorX: "center",
    anchorY: "middle",
    position: [0, 0.45, 0.01],
    rotation: [-Math.PI / 2, 0, 0],
    fontWeight: "bold",
  }

  return (
    <group name="current-indicator">
      <mesh position={[0, 0.45, 0]} scale={pulse}>
        <planeGeometry args={[0.2, 0.2]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.8 * pulse}
          side={2}
          depthWrite={false}
        />
      </mesh>
      <DreiText {...textProps}>
        {textProps.text}
      </DreiText>
    </group>
  )
}

// Selected room indicator (user clicked)
function SelectedIndicator({ color }: { color: string }) {
  const time = typeof window !== 'undefined' ? performance.now() / 1000 : 0
  const pulse = 1 + Math.sin(time * 3) * 0.15

  const textProps: TextProps = {
    text: "TARGET",
    fontSize: 0.07,
    color,
    anchorX: "center",
    anchorY: "middle",
    position: [0, 0.5, 0.01],
    rotation: [-Math.PI / 2, 0, 0],
    fontWeight: "bold",
  }

  return (
    <group name="selected-indicator" scale={pulse}>
      <mesh position={[0, 0.5, 0]}>
        <planeGeometry args={[0.3, 0.3]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.6}
          side={2}
          depthWrite={false}
        />
      </mesh>
      <DreiText {...textProps}>
        {textProps.text}
      </DreiText>
    </group>
  )
}

// Distance indicator
function DistanceIndicator({ distance, color }: { distance: number; color: string }) {
  if (distance > 5) return null // Don't show for far rooms

  const textProps: TextProps = {
    text: `${distance.toFixed(1)}m`,
    fontSize: 0.05,
    color,
    anchorX: "center",
    anchorY: "middle",
    position: [0, 0.05, 0.01],
    rotation: [-Math.PI / 2, 0, 0],
    opacity: 0.6,
  }

  return <DreiText {...textProps}>
        {textProps.text}
      </DreiText>
}

// Enhanced Room Card (for UI sidebar)
export function RoomCard({ roomId, onClick, isSelected, isCurrentRoom }: {
  roomId: RoomId
  onClick: () => void
  isSelected: boolean
  isCurrentRoom: boolean
}) {
  const config = ROOM_CONFIG[roomId]

  return (
    <div
      className={`room-card glass-panel ${isSelected ? 'selected' : ''} ${isCurrentRoom ? 'current' : ''}`}
      onClick={onClick}
    >
      <div className="room-card-header" style={{ borderColor: config.color }}>
        <span className="room-icon">{config.icon}</span>
        <span className="room-name">{config.label}</span>
      </div>

      <div className="room-card-status">
        {isCurrentRoom && <span className="status-badge current">🤖 Robot Here</span>}
        {isSelected && <span className="status-badge target">🎯 Target</span>}
        {!isCurrentRoom && !isSelected && <span className="status-badge available">Available</span>}
      </div>

      <div className="room-card-details">
        <div className="detail">
          <span className="detail-label">Area</span>
          <span className="detail-value">9 m²</span>
        </div>
        <div className="detail">
          <span className="detail-label">Furniture</span>
          <span className="detail-value">{getFurnitureCount(roomId)} items</span>
        </div>
      </div>

      <button
        className={`navigate-btn ${isSelected ? 'active' : ''}`}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        disabled={isCurrentRoom}
      >
        {isCurrentRoom ? 'Already Here' : isSelected ? 'Navigating...' : 'Go Here'}
      </button>
    </div>
  )
}

function getFurnitureCount(roomId: RoomId): number {
  const counts: Record<RoomId, number> = {
    living_room: 5,
    kitchen: 6,
    bedroom: 6,
    bathroom: 5,
    hallway: 2,
  }
  return counts[roomId]
}

// Room selector grid for sidebar
export function RoomSelectorGrid({ selectedRoom, onRoomSelect, robotPosition }: {
  selectedRoom: RoomId | null
  onRoomSelect: (roomId: RoomId) => void
  robotPosition: { x: number; y: number; z: number }
}) {
  return (
    <div className="room-selector-grid">
      <h3 className="section-title">DESTINATIONS</h3>
      <div className="room-grid">
        {Object.entries(ROOM_CONFIG).map(([roomId, config]) => (
          <RoomCard
            key={roomId}
            roomId={roomId as RoomId}
            onClick={() => onRoomSelect(roomId as RoomId)}
            isSelected={selectedRoom === roomId}
            isCurrentRoom={isRobotInRoom(robotPosition, roomId as RoomId)}
          />
        ))}
      </div>
    </div>
  )
}