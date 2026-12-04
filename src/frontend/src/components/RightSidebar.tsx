import { useEffect, useRef } from 'react'
import { useSimulationStore, type NavigationTask } from '../hooks/useSimulationStore'

export function RightSidebar() {
  const {
    robot,
    currentTask,
    taskHistory,
    plannedPath,
    travelledPath,
    obstacles,
    sensorData,
    mode,
  } = useSimulationStore()

  return (
    <aside className="sidebar right-sidebar glass-panel">
      <div className="sidebar-header">
        <h2 className="sidebar-title">ROBOT STATUS</h2>
        <ModeBadge mode={mode} />
      </div>

      <div className="sidebar-section">
        <h3 className="section-title">POSE</h3>
        <div className="pose-grid">
          <PoseItem label="X" value={robot.position.x.toFixed(3)} unit="m" />
          <PoseItem label="Y" value={robot.position.y.toFixed(3)} unit="m" />
          <PoseItem label="Z" value={robot.position.z.toFixed(3)} unit="m" />
          <PoseItem label="Yaw" value={(robot.rotation ? getYaw(robot.rotation) : 0).toFixed(3)} unit="rad" />
        </div>

        <div className="pose-grid">
          <PoseItem label="Lin. Vel" value={robot.linearVelocity.x.toFixed(3)} unit="m/s" />
          <PoseItem label="Ang. Vel" value={robot.angularVelocity.z.toFixed(3)} unit="rad/s" />
          <PoseItem label="Speed" value={Math.sqrt(robot.linearVelocity.x ** 2 + robot.linearVelocity.y ** 2).toFixed(3)} unit="m/s" />
          <PoseItem label="Heading" value={getHeadingDeg(robot.rotation).toFixed(1)} unit="°" />
        </div>
      </div>

      <div className="sidebar-section">
        <h3 className="section-title">POWER & HEALTH</h3>
        <div className="power-grid">
          <BatteryIndicator level={robot.batteryLevel} />
          <TemperatureIndicator temp={robot.temperature || 35} />
          <CPUIndicator usage={robot.cpuUsage || 25} />
          <MemoryIndicator usage={robot.memoryUsage || 45} />
        </div>

        <div className="health-bars">
          <HealthBar label="Localization" value={robot.localizationScoreValue || 95} />
          <HealthBar label="Path Quality" value={robot.pathQuality || 88} />
          <HealthBar label="Sensor Health" value={robot.sensorHealth || 100} />
        </div>
      </div>

      <div className="sidebar-section">
        <h3 className="section-title">CURRENT TASK</h3>
        {currentTask ? (
          <TaskCard task={currentTask} />
        ) : (
          <div className="no-task">No active task</div>
        )}
      </div>

      <div className="sidebar-section">
        <h3 className="section-title">LIDAR DATA</h3>
        <LidarDataPanel sensorData={sensorData} />
      </div>

      <div className="sidebar-section">
        <h3 className="section-title">PATH INFO</h3>
        <PathInfoPanel plannedPath={plannedPath} travelledPath={travelledPath} robot={robot} />
      </div>

      <div className="sidebar-section">
        <h3 className="section-title">TASK HISTORY</h3>
        <TaskHistoryList history={taskHistory.slice(-10)} />
      </div>

      <div className="sidebar-section">
        <h3 className="section-title">OBSTACLES</h3>
        <ObstacleList obstacles={obstacles} robotPos={robot.position} />
      </div>
    </aside>
  )
}

function getYaw(rotation: { x: number; y: number; z: number; w: number }): number {
  return Math.atan2(
    2 * (rotation.w * rotation.z + rotation.x * rotation.y),
    1 - 2 * (rotation.y ** 2 + rotation.z ** 2)
  )
}

function getHeadingDeg(rotation: { x: number; y: number; z: number; w: number } | null): number {
  if (!rotation) return 0
  const yaw = getYaw(rotation)
  return (yaw * 180 / Math.PI + 360) % 360
}

function ModeBadge({ mode }: { mode: { mode: 'AUTONOMOUS' | 'MANUAL'; speed: number; isPaused: boolean } }) {
  const modeColors: Record<string, string> = {
    AUTONOMOUS: '#06b6d4',
    MANUAL: '#8b5cf6',
  }

  const color = modeColors[mode.mode] || '#64748b'

  return (
    <div className="mode-badge" style={{ borderColor: color }}>
      <span className="mode-dot" style={{ backgroundColor: color }}></span>
      <span className="mode-text">{mode.mode}</span>
      {mode.isPaused && <span className="mode-paused">⏸ PAUSED</span>}
      <span className="mode-speed">{mode.speed}x</span>
    </div>
  )
}

function PoseItem({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="pose-item">
      <span className="pose-label">{label}</span>
      <div className="pose-value-group">
        <span className="pose-value">{value}</span>
        <span className="pose-unit">{unit}</span>
      </div>
    </div>
  )
}

function BatteryIndicator({ level }: { level: number }) {
  const color = level > 50 ? '#10b981' : level > 20 ? '#f59e0b' : '#ef4444'

  return (
    <div className="power-item battery">
      <div className="power-label">BATTERY</div>
      <div className="battery-visual">
        <div
          className="battery-fill"
          style={{ width: `${level}%`, backgroundColor: color }}
        ></div>
      </div>
      <div className="power-value" style={{ color }}>{level}%</div>
    </div>
  )
}

function TemperatureIndicator({ temp }: { temp: number }) {
  const color = temp > 60 ? '#ef4444' : temp > 45 ? '#f59e0b' : '#10b981'

  return (
    <div className="power-item">
      <div className="power-label">TEMP</div>
      <div className="power-value" style={{ color }}>{temp}°C</div>
    </div>
  )
}

function CPUIndicator({ usage }: { usage: number }) {
  const color = usage > 80 ? '#ef4444' : usage > 60 ? '#f59e0b' : '#10b981'

  return (
    <div className="power-item">
      <div className="power-label">CPU</div>
      <div className="power-value" style={{ color }}>{usage}%</div>
    </div>
  )
}

function MemoryIndicator({ usage }: { usage: number }) {
  const color = usage > 85 ? '#ef4444' : usage > 70 ? '#f59e0b' : '#10b981'

  return (
    <div className="power-item">
      <div className="power-label">MEM</div>
      <div className="power-value" style={{ color }}>{usage}%</div>
    </div>
  )
}

function HealthBar({ label, value }: { label: string; value: number }) {
  const color = value > 80 ? '#10b981' : value > 60 ? '#f59e0b' : '#ef4444'

  return (
    <div className="health-bar">
      <div className="health-header">
        <span className="health-label">{label}</span>
        <span className="health-value" style={{ color }}>{value}%</span>
      </div>
      <div className="health-track">
        <div
          className="health-fill"
          style={{ width: `${value}%`, backgroundColor: color }}
        ></div>
      </div>
    </div>
  )
}

function TaskCard({ task }: { task: NavigationTask }) {
  const statusColors: Record<string, string> = {
    PENDING: '#64748b',
    IN_PROGRESS: '#06b6d4',
    COMPLETED: '#10b981',
    FAILED: '#ef4444',
    CANCELLED: '#f59e0b',
  }

  const color = statusColors[task.status] || '#64748b'
  const elapsed = Date.now() - task.startTime
  const minutes = Math.floor(elapsed / 60000)
  const seconds = Math.floor((elapsed % 60000) / 1000)
  const subTask = task.subTasks[task.currentSubTaskIndex]

  return (
    <div className="task-card">
      <div className="task-header">
        <span className="task-type">{task.description}</span>
        <span className="task-status" style={{ color }}>{task.status}</span>
      </div>

      <div className="task-detail">
        <span className="task-label">Progress:</span>
        <div className="task-progress">
          <div
            className="task-progress-fill"
            style={{ width: `${Math.round(task.progress)}%`, backgroundColor: color }}
          ></div>
        </div>
        <span className="task-progress-text">{Math.round(task.progress)}%</span>
      </div>

      <div className="task-detail">
        <span className="task-label">Action:</span>
        <span className="task-value">{task.currentAction}</span>
      </div>

      <div className="task-detail">
        <span className="task-label">Elapsed:</span>
        <span className="task-value">{minutes}:{seconds.toString().padStart(2, '0')}</span>
      </div>

      {subTask && task.status === 'IN_PROGRESS' && (
        <div className="task-detail">
          <span className="task-label">Sub-task:</span>
          <span className="task-value">{subTask}</span>
        </div>
      )}
    </div>
  )
}

function LidarDataPanel({ sensorData }: { sensorData: { lidar: number[] } }) {
  const ranges = sensorData?.lidar
  if (!ranges || ranges.length === 0) {
    return <div className="no-data">No LiDAR data</div>
  }

  const valid = ranges.filter((r: number) => r > 0 && r < 10)
  if (valid.length === 0) {
    return <div className="no-data">No LiDAR data</div>
  }

  const minRange = Math.min(...valid)
  const maxRange = Math.max(...valid)
  const avgRange = valid.reduce((a: number, b: number) => a + b, 0) / valid.length
  const numDetections = ranges.filter((r: number) => r < 5.0).length

  return (
    <div className="lidar-panel">
      <div className="lidar-stats">
        <StatItem label="Rays" value={ranges.length} />
        <StatItem label="Detections" value={numDetections} color="#06b6d4" />
        <StatItem label="Min" value={`${minRange.toFixed(2)}m`} color="#ef4444" />
        <StatItem label="Max" value={`${maxRange.toFixed(2)}m`} color="#10b981" />
        <StatItem label="Avg" value={`${avgRange.toFixed(2)}m`} color="#f59e0b" />
      </div>

      <div className="lidar-minimap">
        <LidarMinimap ranges={ranges} />
      </div>
    </div>
  )
}

function StatItem({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="stat-item">
      <span className="stat-label">{label}</span>
      <span className="stat-value" style={{ color: color || 'inherit' }}>{value}</span>
    </div>
  )
}

function LidarMinimap({ ranges }: { ranges: number[] }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  // Draw minimap on mount and whenever the data changes.
  const drawMinimap = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const size = 120
    canvas.width = size
    canvas.height = size
    const center = size / 2
    const scale = center / 5.0 // 5m range

    // Clear
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)'
    ctx.fillRect(0, 0, size, size)

    // Range rings
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.15)'
    ctx.lineWidth = 1
    for (let r = 1; r <= 5; r++) {
      ctx.beginPath()
      ctx.arc(center, center, r * scale, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Robot at center
    ctx.fillStyle = '#06b6d4'
    ctx.beginPath()
    ctx.arc(center, center, 4, 0, Math.PI * 2)
    ctx.fill()

    // Forward indicator
    ctx.strokeStyle = '#06b6d4'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(center, center)
    ctx.lineTo(center, center - 15)
    ctx.stroke()

    // LiDAR points
    ctx.fillStyle = '#06b6d4'
    ranges.forEach((range, i) => {
      if (range > 0 && range < 5.0) {
        const angle = (i / ranges.length) * Math.PI * 2 - Math.PI / 2
        const x = center + Math.cos(angle) * range * scale
        const y = center + Math.sin(angle) * range * scale
        ctx.beginPath()
        ctx.arc(x, y, 1.5, 0, Math.PI * 2)
        ctx.fill()
      }
    })
  }

  // Redraw whenever the data changes.
  useEffect(() => {
    drawMinimap()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ranges])

  return (
    <canvas
      ref={canvasRef}
      width={120}
      height={120}
      className="lidar-minimap-canvas"
      onMouseEnter={drawMinimap}
    />
  )
}

function PathInfoPanel({
  plannedPath,
  travelledPath,
  robot
}: {
  plannedPath: Array<{ x: number; y: number }>
  travelledPath: Array<{ x: number; y: number }>
  robot: any
}) {
  const plannedLength = calculatePathLength(plannedPath)
  const travelledLength = calculatePathLength(travelledPath)
  const remainingLength = Math.max(0, plannedLength - travelledLength)
  const progress = plannedLength > 0 ? (travelledLength / plannedLength) * 100 : 0

  return (
    <div className="path-info">
      <div className="path-stats">
        <PathStat label="Planned" value={`${plannedLength.toFixed(2)}m`} color="#06b6d4" />
        <PathStat label="Travelled" value={`${travelledLength.toFixed(2)}m`} color="#10b981" />
        <PathStat label="Remaining" value={`${remainingLength.toFixed(2)}m`} color="#f59e0b" />
        <PathStat label="Progress" value={`${progress.toFixed(1)}%`} color="#8b5cf6" />
      </div>

      <div className="progress-bar-container">
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      </div>

      <div className="path-stats">
        <PathStat label="Waypoints" value={plannedPath.length} color="#06b6d4" />
        <PathStat label="Visited" value={travelledPath.length} color="#10b981" />
      </div>
    </div>
  )
}

function calculatePathLength(path: Array<{ x: number; y: number }>): number {
  if (path.length < 2) return 0
  let length = 0
  for (let i = 1; i < path.length; i++) {
    const dx = path[i].x - path[i - 1].x
    const dy = path[i].y - path[i - 1].y
    length += Math.sqrt(dx * dx + dy * dy)
  }
  return length
}

function PathStat({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="path-stat">
      <span className="path-stat-label">{label}</span>
      <span className="path-stat-value" style={{ color }}>{value}</span>
    </div>
  )
}

function TaskHistoryList({ history }: { history: NavigationTask[] }) {
  if (history.length === 0) {
    return <div className="no-history">No tasks completed</div>
  }

  // The store prepends newest-first; copy before reversing so we never mutate
  // the shared array.
  return (
    <div className="history-list">
      {[...history].reverse().map((task, index) => (
        <div key={task.id} className="history-item">
          <div className="history-main">
            <span className="history-type">Navigation</span>
            <span className="history-room">{task.description}</span>
          </div>
          <div className="history-meta">
            <span className={`history-status ${task.status.toLowerCase()}`}>{task.status}</span>
            <span className="history-time">
              {new Date(task.startTime).toLocaleTimeString()}
            </span>
            <span className="history-duration">
              {Math.round(task.progress)}%
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

function ObstacleList({ obstacles, robotPos }: { obstacles: Array<{ id: string; type: string; position: { x: number; z: number }; velocity?: { x: number; y: number } }>; robotPos: { x: number; y: number; z: number } }) {
  if (obstacles.length === 0) {
    return <div className="no-obstacles">No dynamic obstacles</div>
  }

  return (
    <div className="obstacle-list">
      {obstacles.map((obs) => {
        const dx = obs.position.x - robotPos.x
        const dz = obs.position.z - robotPos.z
        const dist = Math.sqrt(dx * dx + dz * dz)
        // velocity is {x, y} in 2D world coords; static obstacles have no velocity.
        const speed = obs.velocity
          ? Math.sqrt(obs.velocity.x ** 2 + obs.velocity.y ** 2)
          : 0

        return (
          <div key={obs.id} className="obstacle-item">
            <div className="obstacle-info">
              <span className="obstacle-type">{obs.type}</span>
              <span className="obstacle-id">{obs.id.slice(-6)}</span>
            </div>
            <div className="obstacle-meta">
              <span className="obstacle-distance">{dist.toFixed(2)}m</span>
              <span className="obstacle-speed">
                {speed.toFixed(2)}m/s
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}