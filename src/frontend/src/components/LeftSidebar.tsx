import { useSimulationStore } from '../hooks/useSimulationStore'
import { RoomSelectorGrid, type RoomId, ROOM_CONFIG } from './RoomLabels'

// Type guard to ensure selectedRoom is RoomId
function isRoomId(value: string | null): value is RoomId {
  if (!value) return true
  return value in ROOM_CONFIG
}

export function LeftSidebar() {
  const {
    selectedRoom,
    setSelectedRoom,
    robot,
    mode,
    connectionStatus,
    isInitialized,
    showPath,
    setShowPath,
    showLidar,
    setShowLidar,
    showSensors,
    setShowSensors,
    logs,
    addLog,
  } = useSimulationStore()

  const handleRoomSelect = (roomId: RoomId) => {
    setSelectedRoom(roomId)
  }

  // Cast selectedRoom to RoomId for the component
  const selectedRoomTyped = isRoomId(selectedRoom) ? selectedRoom : null

  const handleAddRandomObstacle = () => {
    useSimulationStore.getState().addRandomObstacle()
  }

  const handleClearDynamicObstacles = () => {
    useSimulationStore.getState().clearDynamicObstacles()
  }

  const handleClearLogs = () => {
    useSimulationStore.setState({ logs: [] })
    addLog('info', 'Event log cleared')
  }

  return (
    <aside className="sidebar left-sidebar glass-panel">
      <div className="sidebar-header">
        <h2 className="sidebar-title">NAVIGATION</h2>
        <ConnectionIndicator status={connectionStatus} />
      </div>

      <div className="sidebar-section">
        <h3 className="section-title">DESTINATION</h3>
        <RoomSelectorGrid
          selectedRoom={selectedRoomTyped}
          onRoomSelect={handleRoomSelect}
          robotPosition={robot.position}
        />
      </div>

      <div className="sidebar-section">
        <h3 className="section-title">ENVIRONMENT</h3>
        <div className="control-group">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={showPath}
              onChange={(e) => setShowPath(e.target.checked)}
              className="toggle-input"
            />
            <span className="toggle-slider"></span>
            <span className="toggle-text">Planned Path</span>
          </label>

          <label className="toggle-label">
            <input
              type="checkbox"
              checked={showLidar}
              onChange={(e) => setShowLidar(e.target.checked)}
              className="toggle-input"
            />
            <span className="toggle-slider"></span>
            <span className="toggle-text">LiDAR Scan</span>
          </label>

          <label className="toggle-label">
            <input
              type="checkbox"
              checked={showSensors}
              onChange={(e) => setShowSensors(e.target.checked)}
              className="toggle-input"
            />
            <span className="toggle-slider"></span>
            <span className="toggle-text">Sensors</span>
          </label>
        </div>

        <div className="control-group">
          <button
            className="btn btn-secondary"
            onClick={handleAddRandomObstacle}
            disabled={mode.mode !== 'AUTONOMOUS'}
          >
            + Add Dynamic Obstacle
          </button>

          <button
            className="btn btn-secondary"
            onClick={handleClearDynamicObstacles}
          >
            Clear Obstacles
          </button>
        </div>
      </div>

      <div className="sidebar-section">
        <h3 className="section-title">SYSTEM STATUS</h3>
        <div className="status-grid">
          <StatusItem label="ROS 2" value={connectionStatus} />
          <StatusItem label="Nav2" value={robot.navigationStatus} />
          <StatusItem label="SLAM" value={robot.slamStatus || 'ACTIVE'} />
          <StatusItem label="Localization" value={robot.localizationScoreValue ? `${Math.round(robot.localizationScoreValue)}%` : 'HIGH'} />
        </div>
      </div>

      <div className="sidebar-section">
        <h3 className="section-title">EVENT LOG</h3>
        <div className="log-container">
          {logs.slice(-20).reverse().map((log, index) => (
            <LogEntry key={index} log={log} />
          ))}
          {logs.length === 0 && (
            <div className="log-empty">No events yet...</div>
          )}
        </div>
        {logs.length > 0 && (
          <button className="btn btn-ghost" onClick={handleClearLogs}>
            Clear Log
          </button>
        )}
      </div>

      {!isInitialized && (
        <div className="initialization-banner">
          <div className="loading-spinner-small"></div>
          <span>Initializing simulation...</span>
        </div>
      )}
    </aside>
  )
}

function ConnectionIndicator({ status }: { status: string }) {
  const statusConfig: Record<string, { color: string; label: string }> = {
    connected: { color: '#10b981', label: '● CONNECTED' },
    connecting: { color: '#f59e0b', label: '◐ CONNECTING' },
    disconnected: { color: '#ef4444', label: '○ DISCONNECTED' },
    error: { color: '#ef4444', label: '✕ ERROR' },
  }

  const config = statusConfig[status] || statusConfig.disconnected

  return (
    <span
      className="connection-indicator"
      style={{ color: config.color }}
    >
      {config.label}
    </span>
  )
}

function StatusItem({ label, value }: { label: string; value: string }) {
  const statusColors: Record<string, string> = {
    ACTIVE: '#10b981',
    INACTIVE: '#64748b',
    HIGH: '#10b981',
    MEDIUM: '#f59e0b',
    LOW: '#ef4444',
    CONNECTED: '#10b981',
    CONNECTING: '#f59e0b',
    DISCONNECTED: '#ef4444',
    connected: '#10b981',
    connecting: '#f59e0b',
    disconnected: '#ef4444',
    IDLE: '#64748b',
    NAVIGATING: '#06b6d4',
    ARRIVED: '#10b981',
    BLOCKED: '#f59e0b',
    FAILED: '#ef4444',
    RECOVERING: '#8b5cf6',
  }

  const color = statusColors[value] || '#64748b'

  return (
    <div className="status-item">
      <span className="status-label">{label}</span>
      <span className="status-value" style={{ color }}>
        {value}
      </span>
    </div>
  )
}

function LogEntry({ log }: { log: { time: string; type: 'info' | 'warn' | 'error' | 'success'; message: string } }) {
  const levelColors: Record<string, string> = {
    info: '#06b6d4',
    warn: '#f59e0b',
    error: '#ef4444',
    debug: '#64748b',
    success: '#10b981',
  }

  const color = levelColors[log.type] || '#64748b'

  return (
    <div className="log-entry">
      <span className="log-time">{log.time}</span>
      <span className="log-level" style={{ color }}>
        {log.type.toUpperCase()}
      </span>
      <span className="log-message">{log.message}</span>
    </div>
  )
}