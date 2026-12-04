import { useRef } from 'react'
import { useSimulationStore } from '../hooks/useSimulationStore'

export function BottomPanel() {
  const {
    mode,
    setMode,
    robot,
    currentTask,
    startNavigation,
    pauseNavigation,
    resumeNavigation,
    stopNavigation,
    resetSimulation,
    selectedRoom,
    connectionStatus,
    setManualVelocity,
  } = useSimulationStore()

  const isNavigating = robot.navigationStatus === 'NAVIGATING'
  const isPaused = mode.isPaused
  const canStart = selectedRoom && !isNavigating && !isPaused && connectionStatus === 'connected'
  const canPause = isNavigating && !isPaused
  const canResume = isPaused
  const canStop = isNavigating || isPaused

  return (
    <footer className="bottom-panel glass-panel">
      <div className="panel-section left-section">
        <h3 className="panel-title">NAVIGATION CONTROL</h3>

        <div className="nav-controls">
          {/* Start Navigation */}
          <button
            className={`btn btn-primary btn-large ${canStart ? '' : 'disabled'}`}
            onClick={() => startNavigation(selectedRoom!)}
            disabled={!canStart}
            title={!selectedRoom ? 'Select a destination first' : !canStart ? 'Cannot start navigation' : 'Start autonomous navigation to selected room'}
          >
            <span className="btn-icon">▶</span>
            <span className="btn-text">START</span>
          </button>

          {/* Pause */}
          <button
            className={`btn btn-warning btn-large ${canPause ? '' : 'disabled'}`}
            onClick={pauseNavigation}
            disabled={!canPause}
            title={canPause ? 'Pause navigation' : 'Navigation not active'}
          >
            <span className="btn-icon">⏸</span>
            <span className="btn-text">PAUSE</span>
          </button>

          {/* Resume */}
          <button
            className={`btn btn-success btn-large ${canResume ? '' : 'disabled'}`}
            onClick={resumeNavigation}
            disabled={!canResume}
            title={canResume ? 'Resume navigation' : 'Not paused'}
          >
            <span className="btn-icon">▶</span>
            <span className="btn-text">RESUME</span>
          </button>

          {/* Stop */}
          <button
            className={`btn btn-danger btn-large ${canStop ? '' : 'disabled'}`}
            onClick={stopNavigation}
            disabled={!canStop}
            title={canStop ? 'Stop navigation and return to idle' : 'No active navigation'}
          >
            <span className="btn-icon">⏹</span>
            <span className="btn-text">STOP</span>
          </button>

          {/* Reset */}
          <button
            className="btn btn-secondary btn-large"
            onClick={resetSimulation}
            title="Reset simulation to initial state"
          >
            <span className="btn-icon">↺</span>
            <span className="btn-text">RESET</span>
          </button>
        </div>

        {/* Current target display */}
        {selectedRoom && (
          <div className="target-display">
            <span className="target-label">TARGET:</span>
            <span className="target-room">{selectedRoom.toUpperCase().replace('_', ' ')}</span>
            {isNavigating && (
              <span className="target-status navigating">
                <span className="status-dot"></span>
                NAVIGATING
              </span>
            )}
            {isPaused && (
              <span className="target-status paused">
                <span className="status-dot"></span>
                PAUSED
              </span>
            )}
            {robot.navigationStatus === 'ARRIVED' && (
              <span className="target-status arrived">
                <span className="status-dot"></span>
                ARRIVED
              </span>
            )}
            {robot.navigationStatus === 'BLOCKED' && (
              <span className="target-status blocked">
                <span className="status-dot"></span>
                BLOCKED
              </span>
            )}
            {robot.navigationStatus === 'FAILED' && (
              <span className="target-status failed">
                <span className="status-dot"></span>
                FAILED
              </span>
            )}
          </div>
        )}
      </div>

      <div className="panel-section center-section">
        <h3 className="panel-title">MODE & SPEED</h3>

        <div className="mode-controls">
          {/* Mode Toggle */}
          <div className="mode-toggle-group">
            <label className="mode-toggle">
              <input
                type="radio"
                name="nav-mode"
                value="AUTONOMOUS"
                checked={mode.mode === 'AUTONOMOUS'}
                onChange={() => setMode({ mode: 'AUTONOMOUS' })}
                disabled={isNavigating}
              />
              <span className="mode-toggle-option autonomous">
                <span className="mode-icon">🤖</span>
                <span className="mode-label">AUTONOMOUS</span>
                <span className="mode-desc">A* pathfinding + dynamic replanning</span>
              </span>
            </label>

            <label className="mode-toggle">
              <input
                type="radio"
                name="nav-mode"
                value="MANUAL"
                checked={mode.mode === 'MANUAL'}
                onChange={() => setMode({ mode: 'MANUAL' })}
                disabled={isNavigating}
              />
              <span className="mode-toggle-option manual">
                <span className="mode-icon">🎮</span>
                <span className="mode-label">MANUAL</span>
                <span className="mode-desc">Direct velocity control</span>
              </span>
            </label>
          </div>

          {/* Speed Control */}
          <div className="speed-control">
            <div className="speed-header">
              <span className="speed-label">SIMULATION SPEED</span>
              <span className="speed-value">{mode.speed.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              className="speed-slider"
              min="0.1"
              max="3.0"
              step="0.1"
              value={mode.speed}
              onChange={(e) => setMode({ speed: parseFloat(e.target.value) })}
              disabled={isNavigating}
            />
            <div className="speed-markers">
              <span>0.1x</span>
              <span>1.0x</span>
              <span>3.0x</span>
            </div>
          </div>
        </div>

        {/* Manual Control (visible only in MANUAL mode) */}
        {mode.mode === 'MANUAL' && (
          <div className="manual-controls">
            <h4 className="manual-title">MANUAL CONTROL</h4>
            <div className="joystick-container">
              <Joystick
                onMove={(vx, vy) => {
                  setManualVelocity(vx, vy)
                }}
                onStop={() => {
                  setManualVelocity(0, 0)
                }}
              />
            </div>
            <div className="manual-vel-display">
              <span>Linear: {robot.linearVelocity.x.toFixed(2)} m/s</span>
              <span>Angular: {robot.angularVelocity.z.toFixed(2)} rad/s</span>
            </div>
          </div>
        )}

        {/* Task Progress */}
        {currentTask && (
          <div className="task-progress-panel">
            <div className="task-progress-header">
              <span className="task-progress-title">{currentTask.description}</span>
              <span className="task-progress-percent">{Math.round(currentTask.progress)}%</span>
            </div>
            <div className="task-progress-bar">
              <div
                className="task-progress-fill"
                style={{ width: `${currentTask.progress}%` }}
              ></div>
            </div>
            <div className="task-progress-meta">
              <span>Sub-task: {currentTask.currentAction}</span>
              <span>Elapsed: {((Date.now() - currentTask.startTime) / 1000).toFixed(0)}s</span>
            </div>
          </div>
        )}
      </div>

      <div className="panel-section right-section">
        <h3 className="panel-title">TELEMETRY</h3>

        <div className="telemetry-grid">
          <TelemetryItem
            label="POSITION"
            value={`${robot.position.x.toFixed(2)}, ${robot.position.y.toFixed(2)}, ${robot.position.z.toFixed(2)}`}
            unit="m"
            icon="📍"
          />
          <TelemetryItem
            label="HEADING"
            value={`${getHeadingDeg(robot.rotation).toFixed(1)}°`}
            unit=""
            icon="🧭"
          />
          <TelemetryItem
            label="SPEED"
            value={`${Math.sqrt(robot.linearVelocity.x ** 2 + robot.linearVelocity.y ** 2).toFixed(2)}`}
            unit="m/s"
            icon="⚡"
          />
          <TelemetryItem
            label="BATTERY"
            value={`${robot.batteryLevel}`}
            unit="%"
            icon="🔋"
            warning={robot.batteryLevel < 20}
            critical={robot.batteryLevel < 10}
          />
          <TelemetryItem
            label="STATUS"
            value={robot.navigationStatus}
            unit=""
            icon="📡"
            statusColor={getStatusColor(robot.navigationStatus)}
          />
          <TelemetryItem
            label="CONN."
            value={connectionStatus}
            unit=""
            icon="🔗"
            statusColor={getConnectionColor(connectionStatus)}
          />
        </div>

        {/* Mini status indicators */}
        <div className="mini-indicators">
          <MiniIndicator label="LOC" value={robot.localizationScoreValue || 95} unit="%" />
          <MiniIndicator label="PATH" value={robot.pathQuality || 88} unit="%" />
          <MiniIndicator label="SENSORS" value={robot.sensorHealth || 100} unit="%" />
          <MiniIndicator label="CPU" value={robot.cpuUsage || 25} unit="%" />
          <MiniIndicator label="MEM" value={robot.memoryUsage || 45} unit="%" />
          <MiniIndicator label="TEMP" value={robot.temperature || 35} unit="°C" />
        </div>
      </div>
    </footer>
  )
}

function getHeadingDeg(rotation: { x: number; y: number; z: number; w: number } | null): number {
  if (!rotation) return 0
  const yaw = Math.atan2(
    2 * (rotation.w * rotation.z + rotation.x * rotation.y),
    1 - 2 * (rotation.y ** 2 + rotation.z ** 2)
  )
  return (yaw * 180 / Math.PI + 360) % 360
}

function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    IDLE: '#64748b',
    NAVIGATING: '#06b6d4',
    ARRIVED: '#10b981',
    BLOCKED: '#f59e0b',
    FAILED: '#ef4444',
    RECOVERING: '#8b5cf6',
  }
  return colors[status] || '#64748b'
}

function getConnectionColor(status: string): string {
  const colors: Record<string, string> = {
    connected: '#10b981',
    connecting: '#f59e0b',
    disconnected: '#ef4444',
    error: '#ef4444',
  }
  return colors[status] || '#64748b'
}

function TelemetryItem({
  label,
  value,
  unit,
  icon,
  warning,
  critical,
  statusColor
}: {
  label: string
  value: string | number
  unit: string
  icon: string
  warning?: boolean
  critical?: boolean
  statusColor?: string
}) {
  const color = critical ? '#ef4444' : warning ? '#f59e0b' : statusColor || 'inherit'

  return (
    <div className={`telemetry-item ${critical ? 'critical' : ''} ${warning ? 'warning' : ''}`}>
      <div className="telemetry-header">
        <span className="telemetry-icon">{icon}</span>
        <span className="telemetry-label">{label}</span>
      </div>
      <div className="telemetry-value-group">
        <span className="telemetry-value" style={{ color }}>{value}</span>
        {unit && <span className="telemetry-unit">{unit}</span>}
      </div>
    </div>
  )
}

function MiniIndicator({ label, value, unit }: { label: string; value: number; unit: string }) {
  const color = value > 80 ? '#10b981' : value > 60 ? '#f59e0b' : '#ef4444'
  if (label === 'CPU' || label === 'MEM' || label === 'TEMP') {
    // Inverted for these
    const invertedColor = value > 80 ? '#ef4444' : value > 60 ? '#f59e0b' : '#10b981'
    return (
      <div className="mini-indicator">
        <span className="mini-label">{label}</span>
        <div className="mini-bar">
          <div className="mini-fill" style={{ width: `${value}%`, backgroundColor: invertedColor }}></div>
        </div>
        <span className="mini-value" style={{ color: invertedColor }}>{value}{unit}</span>
      </div>
    )
  }

  return (
    <div className="mini-indicator">
      <span className="mini-label">{label}</span>
      <div className="mini-bar">
        <div className="mini-fill" style={{ width: `${value}%`, backgroundColor: color }}></div>
      </div>
      <span className="mini-value" style={{ color }}>{value}{unit}</span>
    </div>
  )
}

// Virtual Joystick Component for Manual Control
function Joystick({ onMove, onStop }: { onMove: (x: number, y: number) => void; onStop: () => void }) {
  const stickRef = useRef<HTMLDivElement | null>(null)
  const baseRef = useRef<HTMLDivElement | null>(null)
  const isDragging = useRef(false)
  const center = { x: 75, y: 75 }
  const maxRadius = 60

  const handlePointerDown = (e: React.PointerEvent) => {
    isDragging.current = true
    baseRef.current?.setPointerCapture(e.pointerId)
    handlePointerMove(e)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging.current || !baseRef.current) return

    const rect = baseRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left - center.x
    const y = e.clientY - rect.top - center.y

    const distance = Math.sqrt(x * x + y * y)
    const angle = Math.atan2(y, x)

    let clampedX = x
    let clampedY = y

    if (distance > maxRadius) {
      clampedX = Math.cos(angle) * maxRadius
      clampedY = Math.sin(angle) * maxRadius
    }

    // Update stick position
    if (stickRef.current) {
      stickRef.current.style.transform = `translate(${clampedX}px, ${clampedY}px)`
    }

    // Convert to velocity commands
    // Y forward/back (inverted), X left/right
    const linearVel = -(clampedY / maxRadius) * 0.5 // max 0.5 m/s
    const angularVel = -(clampedX / maxRadius) * 1.0 // max 1.0 rad/s

    onMove(linearVel, angularVel)
  }

  const handlePointerUp = () => {
    isDragging.current = false
    if (stickRef.current) {
      stickRef.current.style.transform = 'translate(0, 0)'
    }
    onStop()
  }

  return (
    <div
      ref={baseRef}
      className="joystick-base"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div className="joystick-zones">
        <div className="zone forward" title="Forward"></div>
        <div className="zone backward" title="Backward"></div>
        <div className="zone left" title="Turn Left"></div>
        <div className="zone right" title="Turn Right"></div>
      </div>
      <div ref={stickRef} className="joystick-stick">
        <div className="stick-indicator"></div>
      </div>
      <div className="joystick-center"></div>
    </div>
  )
}

// Emergency Stop Button (always visible)
export function EmergencyStop({ onStop }: { onStop: () => void }) {
  return (
    <button className="emergency-stop-btn" onClick={onStop} title="EMERGENCY STOP - Immediately halt all motion">
      <span className="emergency-icon">🛑</span>
      <span className="emergency-text">EMERGENCY STOP</span>
    </button>
  )
}

// Keyboard shortcuts hint
export function KeyboardShortcuts() {
  return (
    <div className="keyboard-shortcuts glass-panel">
      <h4>KEYBOARD SHORTCUTS</h4>
      <div className="shortcuts-grid">
        <Shortcut hotkey="Space" desc="Start / Pause / Resume" />
        <Shortcut hotkey="S" desc="Stop Navigation" />
        <Shortcut hotkey="R" desc="Reset Simulation" />
        <Shortcut hotkey="M" desc="Toggle Auto/Manual" />
        <Shortcut hotkey="↑/↓" desc="Speed Up / Down" />
        <Shortcut hotkey="←/→" desc="Manual Turn (Manual mode)" />
        <Shortcut hotkey="W/A/S/D" desc="Manual Drive (Manual mode)" />
        <Shortcut hotkey="Esc" desc="Emergency Stop" />
      </div>
    </div>
  )
}

function Shortcut({ hotkey, desc }: { hotkey: string; desc: string }) {
  return (
    <div className="shortcut">
      <kbd className="shortcut-key">{hotkey}</kbd>
      <span className="shortcut-desc">{desc}</span>
    </div>
  )
}