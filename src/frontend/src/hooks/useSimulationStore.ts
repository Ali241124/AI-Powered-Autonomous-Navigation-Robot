import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'
import { findPath, smoothPath, interpolatePath } from '../utils/pathfinding'

// Types
export interface Room {
  id: string
  name: string
  label: string
  x: number
  y: number
  yaw: number
  color: string
  icon: string
}

export interface RobotState {
  position: { x: number; y: number; z: number }
  rotation: { x: number; y: number; z: number; w: number }
  linearVelocity: { x: number; y: number; z: number }
  angularVelocity: { x: number; y: number; z: number }
  currentRoom: string
  targetRoom: string | null
  navigationStatus: 'IDLE' | 'NAVIGATING' | 'ARRIVED' | 'BLOCKED' | 'FAILED' | 'RECOVERING'
  progress: number
  collisions: number
  pathLength: number
  batteryLevel: number
  // Additional telemetry fields
  localizationScoreValue?: number
  pathQuality?: number
  sensorHealth?: number
  cpuUsage?: number
  memoryUsage?: number
  temperature?: number
  slamStatus?: string
}

export interface PathPoint {
  x: number
  y: number
  roomId?: string
}

export interface Obstacle {
  id: string
  type: 'box' | 'chair' | 'table' | 'pedestrian'
  position: { x: number; y: number; z: number }
  rotation: { x: number; y: number; z: number }
  scale: { x: number; y: number; z: number }
  isDynamic: boolean
  velocity?: { x: number; y: number }
}

export interface SensorData {
  lidar: number[] // 360-degree readings
  frontDistance: number
  leftDistance: number
  rightDistance: number
  rearDistance: number
  cameraDetected: boolean
}

export interface NavigationTask {
  id: string
  description: string
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'CANCELLED'
  progress: number
  currentAction: string
  subTasks: string[]
  currentSubTaskIndex: number
  startTime: number
  estimatedTime: number
}

export interface SimulationMode {
  mode: 'AUTONOMOUS' | 'MANUAL'
  speed: number
  isPaused: boolean
}

interface SimulationStore {
  // State
  isInitialized: boolean
  rooms: Room[]
  robot: RobotState
  plannedPath: PathPoint[]
  travelledPath: PathPoint[]
  obstacles: Obstacle[]
  sensorData: SensorData
  currentTask: NavigationTask | null
  taskHistory: NavigationTask[]
  mode: SimulationMode
  connectionStatus: 'connected' | 'connecting' | 'disconnected'
  logs: Array<{ time: string; type: 'info' | 'warn' | 'error' | 'success'; message: string }>
  selectedRoom: string | null
  showPath: boolean
  showLidar: boolean
  showSensors: boolean

  // Actions
  initialize: () => void
  setRobotPosition: (position: { x: number; z?: number; y?: number }, rotation?: number) => void
  setRobotRotation: (rotation: number) => void
  updateRobotState: (state: Partial<RobotState>) => void
  setNavigationStatus: (status: RobotState['navigationStatus']) => void
  setProgress: (progress: number) => void
  setPlannedPath: (path: PathPoint[]) => void
  addTravelledPoint: (point: PathPoint) => void
  clearTravelledPath: () => void
  addObstacle: (obstacle: Obstacle) => void
  removeObstacle: (id: string) => void
  clearObstacles: () => void
  updateSensorData: (data: Partial<SensorData>) => void
  setCurrentTask: (task: NavigationTask | null) => void
  updateTaskProgress: (progress: number, action?: string) => void
  addLog: (type: 'info' | 'warn' | 'error' | 'success', message: string) => void
  setConnectionStatus: (status: 'connected' | 'connecting' | 'disconnected') => void
  setSelectedRoom: (roomId: string | null) => void
  setShowPath: (show: boolean) => void
  setShowLidar: (show: boolean) => void
  setShowSensors: (show: boolean) => void
  setMode: (mode: Partial<SimulationMode>) => void
  startNavigation: (targetRoom: string) => void
  pauseNavigation: () => void
  resumeNavigation: () => void
  stopNavigation: () => void
  resetSimulation: () => void
  setManualVelocity: (linear: number, angular: number) => void
  addRandomObstacle: () => void
  clearDynamicObstacles: () => void
  planPathToRoom: (roomId: string) => void
  simulationTick: (deltaTime: number) => void
}

// Default rooms matching the ROS config
const defaultRooms: Room[] = [
  { id: 'living_room', name: 'living_room', label: 'Living Room', x: 1.0, y: 1.0, yaw: 1.0, color: '#06b6d4', icon: '🛋️' },
  { id: 'kitchen', name: 'kitchen', label: 'Kitchen', x: 4.0, y: 1.0, yaw: 1.0, color: '#f59e0b', icon: '🍳' },
  { id: 'bedroom', name: 'bedroom', label: 'Bedroom', x: 1.0, y: 4.0, yaw: 1.0, color: '#8b5cf6', icon: '🛏️' },
  { id: 'bathroom', name: 'bathroom', label: 'Bathroom', x: 4.0, y: 4.0, yaw: 1.0, color: '#ec4899', icon: '🚿' },
  { id: 'hallway', name: 'hallway', label: 'Hallway', x: 2.5, y: 2.5, yaw: 1.0, color: '#64748b', icon: '🚪' },
  { id: 'start_position', name: 'start_position', label: 'Start Position', x: 0.0, y: 0.0, yaw: 1.0, color: '#10b981', icon: '🏁' },
]

const initialRobotState: RobotState = {
  position: { x: 0, y: 0, z: 0.1 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  linearVelocity: { x: 0, y: 0, z: 0 },
  angularVelocity: { x: 0, y: 0, z: 0 },
  currentRoom: 'start_position',
  targetRoom: null,
  navigationStatus: 'IDLE',
  progress: 0,
  collisions: 0,
  pathLength: 0,
  batteryLevel: 100,
  localizationScoreValue: 95,
  pathQuality: 88,
  sensorHealth: 100,
  cpuUsage: 25,
  memoryUsage: 45,
  temperature: 35,
  slamStatus: 'ACTIVE',
}

const initialSensorData: SensorData = {
  lidar: new Array(360).fill(10),
  frontDistance: 10,
  leftDistance: 10,
  rightDistance: 10,
  rearDistance: 10,
  cameraDetected: false,
}

const initialMode: SimulationMode = {
  mode: 'AUTONOMOUS',
  speed: 1.0,
  isPaused: false,
}

export const useSimulationStore = create<SimulationStore>()(
  subscribeWithSelector((set, get) => ({
    // Initial state
    isInitialized: false,
    rooms: defaultRooms,
    robot: initialRobotState,
    plannedPath: [],
    travelledPath: [],
    obstacles: [],
    sensorData: initialSensorData,
    currentTask: null,
    taskHistory: [],
    mode: initialMode,
    connectionStatus: 'disconnected',
    logs: [],
    selectedRoom: null,
    showPath: true,
    showLidar: false,
    showSensors: true,

    // Actions
    initialize: () => {
      // Guard against double-invocation (React StrictMode runs effects twice).
      if (get().isInitialized) return
      set({ isInitialized: true })
      get().addLog('info', '3D Simulation initialized')
      get().addLog('info', 'Robot spawned at Start Position')

      // Simulate connection to ROS backend
      setTimeout(() => {
        get().setConnectionStatus('connected')
        get().addLog('success', 'Connected to ROS 2 backend')
      }, 1000)
    },

    setRobotPosition: (position, rotation) => {
      set(state => ({
        robot: {
          ...state.robot,
          position: { ...state.robot.position, ...position },
          rotation: rotation !== undefined
            ? { x: 0, y: 0, z: Math.sin(rotation / 2), w: Math.cos(rotation / 2) }
            : state.robot.rotation,
        }
      }))
    },

    setRobotRotation: (rotation) => {
      set(state => ({
        robot: {
          ...state.robot,
          rotation: { x: 0, y: 0, z: Math.sin(rotation / 2), w: Math.cos(rotation / 2) },
        }
      }))
    },

    updateRobotState: (newState) => {
      set(state => ({
        robot: { ...state.robot, ...newState }
      }))
    },

    setNavigationStatus: (status) => {
      set(state => ({
        robot: { ...state.robot, navigationStatus: status }
      }))
    },

    setProgress: (progress) => {
      set(state => ({
        robot: { ...state.robot, progress }
      }))
    },

    setPlannedPath: (path) => {
      set({ plannedPath: path, travelledPath: [] })
    },

    addTravelledPoint: (point) => {
      set(state => ({
        travelledPath: [...state.travelledPath, point]
      }))
    },

    clearTravelledPath: () => {
      set({ travelledPath: [] })
    },

    addObstacle: (obstacle) => {
      set(state => ({
        obstacles: [...state.obstacles, obstacle]
      }))
      get().addLog('warn', `Dynamic obstacle added: ${obstacle.type}`)
    },

    removeObstacle: (id) => {
      set(state => ({
        obstacles: state.obstacles.filter(o => o.id !== id)
      }))
    },

    clearObstacles: () => {
      set({ obstacles: [] })
    },

    updateSensorData: (data) => {
      set(state => ({
        sensorData: { ...state.sensorData, ...data }
      }))
    },

    setCurrentTask: (task) => {
      set(state => {
        if (task) {
          return { currentTask: task, taskHistory: [task, ...state.taskHistory].slice(0, 50) }
        }
        return { currentTask: task }
      })
    },

    updateTaskProgress: (progress, action) => {
      set(state => {
        if (!state.currentTask) return state
        return {
          currentTask: {
            ...state.currentTask,
            progress,
            currentAction: action || state.currentTask.currentAction,
            status: progress >= 100 ? 'COMPLETED' : state.currentTask.status,
          }
        }
      })
    },

    addLog: (type, message) => {
      const time = new Date().toLocaleTimeString()
      set(state => ({
        logs: [{ time, type, message }, ...state.logs].slice(0, 100)
      }))
    },

    setConnectionStatus: (status) => {
      set({ connectionStatus: status })
    },

    setSelectedRoom: (roomId) => {
      set({ selectedRoom: roomId })
    },

    setShowPath: (show) => {
      set({ showPath: show })
    },

    setShowLidar: (show) => {
      set({ showLidar: show })
    },

    setShowSensors: (show) => {
      set({ showSensors: show })
    },

    setMode: (mode) => {
      set(state => ({
        mode: { ...state.mode, ...mode }
      }))
    },

    startNavigation: (targetRoom) => {
      const room = get().rooms.find(r => r.id === targetRoom)
      if (!room) return

      const task: NavigationTask = {
        id: `task_${Date.now()}`,
        description: `Navigate to ${room.label}`,
        status: 'IN_PROGRESS',
        progress: 0,
        currentAction: 'Planning path...',
        subTasks: ['Path planning', 'Navigating', 'Arrived'],
        currentSubTaskIndex: 0,
        startTime: Date.now(),
        estimatedTime: 30000,
      }

      set(state => ({
        robot: { ...state.robot, targetRoom, navigationStatus: 'NAVIGATING', progress: 0 },
        currentTask: task,
      }))

      get().addLog('info', `Navigation started: ${room.label}`)

      // Simulate path planning
      setTimeout(() => {
        get().updateTaskProgress(0.1, 'Path planned, starting navigation...')
        get().addLog('info', 'Path planned successfully')
      }, 1000)
    },

    pauseNavigation: () => {
      set(state => ({
        mode: { ...state.mode, isPaused: true },
        robot: { ...state.robot, navigationStatus: state.robot.navigationStatus === 'NAVIGATING' ? 'BLOCKED' : state.robot.navigationStatus }
      }))
      get().addLog('warn', 'Navigation paused')
    },

    resumeNavigation: () => {
      set(state => ({
        mode: { ...state.mode, isPaused: false },
        robot: { ...state.robot, navigationStatus: state.robot.targetRoom ? 'NAVIGATING' : 'IDLE' }
      }))
      get().addLog('info', 'Navigation resumed')
    },

    stopNavigation: () => {
      set(state => ({
        robot: { ...state.robot, targetRoom: null, navigationStatus: 'IDLE', progress: 0, linearVelocity: { x: 0, y: 0, z: 0 }, angularVelocity: { x: 0, y: 0, z: 0 } },
        currentTask: state.currentTask ? { ...state.currentTask, status: 'CANCELLED' as const } : null,
        plannedPath: [],
      }))
      get().addLog('warn', 'Navigation stopped')
    },

    resetSimulation: () => {
      set({
        robot: initialRobotState,
        plannedPath: [],
        travelledPath: [],
        obstacles: [],
        sensorData: initialSensorData,
        currentTask: null,
        mode: initialMode,
        logs: [],
        selectedRoom: null,
      })
      get().addLog('info', 'Simulation reset')
      get().addLog('info', 'Robot spawned at Start Position')
    },

    // Additional actions needed by components
    addRandomObstacle: () => {
      const types: Array<'box' | 'chair' | 'table' | 'pedestrian'> = ['box', 'chair', 'table', 'pedestrian']
      const type = types[Math.floor(Math.random() * types.length)]
      const obstacle = {
        id: `obs_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type,
        position: {
          x: (Math.random() - 0.5) * 5,
          y: 0,
          z: (Math.random() - 0.5) * 5,
        },
        rotation: { x: 0, y: Math.random() * Math.PI * 2, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
        isDynamic: true,
        velocity: {
          x: (Math.random() - 0.5) * 0.3,
          y: (Math.random() - 0.5) * 0.3,
        },
      }
      get().addObstacle(obstacle)
    },

    clearDynamicObstacles: () => {
      set(state => ({
        obstacles: state.obstacles.filter(o => !o.isDynamic)
      }))
      get().addLog('info', 'Dynamic obstacles cleared')
    },

    setManualVelocity: (linear: number, angular: number) => {
      set(state => ({
        robot: {
          ...state.robot,
          linearVelocity: { ...state.robot.linearVelocity, x: linear },
          angularVelocity: { ...state.robot.angularVelocity, z: angular },
        }
      }))
    },

    // Path planning integration
    planPathToRoom: (roomId: string) => {
      const room = get().rooms.find(r => r.id === roomId)
      if (!room) return

      const start = { x: get().robot.position.x, y: get().robot.position.z }
      const end = { x: room.x, y: room.y }

      // Use A* pathfinding
      const rawPath = findPath(start, end)
      const smoothedPath = smoothPath(rawPath)
      const interpolatedPath = interpolatePath(smoothedPath, 0.1)

      const pathPoints = interpolatedPath.map(p => ({ x: p.x, y: p.y, roomId }))

      set({ plannedPath: pathPoints })
      get().addLog('info', `Path planned to ${room.label} (${pathPoints.length} waypoints)`)
    },

    // Simulation loop tick (called from animation frame)
    simulationTick: (deltaTime: number) => {
      const state = get()
      if (state.mode.isPaused) return

      // Update robot position based on velocity (simple integration)
      const { robot, plannedPath, mode } = state
      if (robot.navigationStatus === 'NAVIGATING' && plannedPath.length > 0) {
        // Follow path logic would go here
        // Record the travelled path, but only when we actually moved (avoid unbounded
        // per-frame growth), and cap the array.
        const currentPos = { x: robot.position.x, y: robot.position.z }
        const last = state.travelledPath[state.travelledPath.length - 1]
        if (!last || Math.hypot(currentPos.x - last.x, currentPos.y - last.y) > 0.05) {
          set(s => ({ travelledPath: [...s.travelledPath, currentPos].slice(-2000) }))
        }

        // Simulate battery drain
        if (Math.random() < 0.01) {
          set(state => ({
            robot: { ...state.robot, batteryLevel: Math.max(0, state.robot.batteryLevel - 0.1) }
          }))
        }

        // Simulate sensor data updates
        get().updateSensorData({
          frontDistance: 5.0 + (Math.random() - 0.5),
          leftDistance: 3.0 + (Math.random() - 0.5),
          rightDistance: 3.0 + (Math.random() - 0.5),
          rearDistance: 4.0 + (Math.random() - 0.5),
        })

        // Update localization score
        set(state => ({
          robot: {
            ...state.robot,
            localizationScoreValue: Math.min(100, (state.robot.localizationScoreValue ?? 95) + (Math.random() - 0.4) * 0.5),
            pathQuality: Math.min(100, (state.robot.pathQuality ?? 88) + (Math.random() - 0.4) * 0.5),
            sensorHealth: Math.min(100, (state.robot.sensorHealth ?? 100) + (Math.random() - 0.4) * 0.5),
            cpuUsage: Math.max(5, Math.min(95, (state.robot.cpuUsage ?? 25) + (Math.random() - 0.5) * 5)),
            memoryUsage: Math.max(10, Math.min(90, (state.robot.memoryUsage ?? 45) + (Math.random() - 0.5) * 3)),
            temperature: Math.max(30, Math.min(70, (state.robot.temperature ?? 35) + (Math.random() - 0.5) * 1)),
          }
        }))
      }
    },
  }))
)

// Selectors for performance
export const useRobot = () => useSimulationStore(state => state.robot)
export const useRooms = () => useSimulationStore(state => state.rooms)
export const usePlannedPath = () => useSimulationStore(state => state.plannedPath)
export const useTravelledPath = () => useSimulationStore(state => state.travelledPath)
export const useObstacles = () => useSimulationStore(state => state.obstacles)
export const useSensorData = () => useSimulationStore(state => state.sensorData)
export const useCurrentTask = () => useSimulationStore(state => state.currentTask)
export const useMode = () => useSimulationStore(state => state.mode)
export const useConnectionStatus = () => useSimulationStore(state => state.connectionStatus)
export const useLogs = () => useSimulationStore(state => state.logs)
export const useSelectedRoom = () => useSimulationStore(state => state.selectedRoom)
export const useShowPath = () => useSimulationStore(state => state.showPath)
export const useShowLidar = () => useSimulationStore(state => state.showLidar)
export const useShowSensors = () => useSimulationStore(state => state.showSensors)
export const useIsInitialized = () => useSimulationStore(state => state.isInitialized)