import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useSimulationStore } from '../hooks/useSimulationStore'
import { isInCollision } from '../utils/pathfinding'

/**
 * SimulationLoop - Drives the simulation on each animation frame
 * Handles:
 * - Robot path following along planned path
 * - Collision detection with dynamic obstacles
 * - Dynamic replanning when path is blocked
 * - Task progress updates
 *
 * State that must persist across per-frame re-renders lives in refs; the
 * latest store snapshot is read via getState() inside the frame callback so
 * closures never go stale.
 */
export function SimulationLoop() {
  const pathIndex = useRef(0)
  const replanCooldown = useRef(0)
  const lastProgressUpdate = useRef(0)
  const lastPlanLog = useRef(0)

  const reachedWaypointThreshold = 0.15 // meters

  useFrame((_state, delta) => {
    // Read the freshest snapshot every frame so we never act on stale data.
    const store = useSimulationStore.getState() as any
    const { robot, plannedPath, obstacles, mode } = store

    // Run the base simulation tick (updates sensors, battery, etc.).
    store.simulationTick(delta)

    // Only run path following in AUTONOMOUS mode when navigating.
    if (mode.mode !== 'AUTONOMOUS' || robot.navigationStatus !== 'NAVIGATING' || mode.isPaused) {
      return
    }

    const targetRoom = robot.targetRoom

    // No path to follow yet - plan one.
    if (!plannedPath || plannedPath.length === 0) {
      if (targetRoom && Date.now() - lastPlanLog.current > 1000) {
        store.addLog('warn', 'No path planned, planning...')
        lastPlanLog.current = Date.now()
        store.planPathToRoom(targetRoom)
      }
      return
    }

    // Reset index when a new path was just planned.
    if (pathIndex.current >= plannedPath.length) {
      pathIndex.current = 0
    }

    // 2D world coordinates: x is world-x, "y" here is world-z.
    const currentPos = { x: robot.position.x, y: robot.position.z }
    const targetWaypoint = plannedPath[pathIndex.current]

    // Check if we've reached the current waypoint.
    if (targetWaypoint) {
      const dx = targetWaypoint.x - currentPos.x
      const dy = targetWaypoint.y - currentPos.y
      const distanceToWaypoint = Math.sqrt(dx * dx + dy * dy)

      // Reached waypoint - move to next.
      if (distanceToWaypoint < reachedWaypointThreshold) {
        pathIndex.current = Math.min(pathIndex.current + 1, plannedPath.length - 1)
        store.addTravelledPoint(currentPos)

        // Check if we've reached the final destination.
        if (pathIndex.current >= plannedPath.length - 1) {
          store.setNavigationStatus('ARRIVED')
          store.setProgress(100)
          store.updateTaskProgress(100, 'Arrived at destination')
          store.addLog('success', `Arrived at ${targetRoom}`)
          store.updateRobotState({
            linearVelocity: { x: 0, y: 0, z: 0 },
            angularVelocity: { x: 0, y: 0, z: 0 },
          })
          pathIndex.current = 0
          replanCooldown.current = 0
          return
        }
      }
    }

    // Get the next target waypoint to move towards.
    const nextWaypoint = plannedPath[Math.min(pathIndex.current + 1, plannedPath.length - 1)]
    if (!nextWaypoint) return

    // Calculate direction to next waypoint.
    const dirX = nextWaypoint.x - currentPos.x
    const dirY = nextWaypoint.y - currentPos.y
    const distanceToNext = Math.sqrt(dirX * dirX + dirY * dirY)

    if (distanceToNext < 0.01) return

    const targetAngle = Math.atan2(dirY, dirX)

    // Get current robot yaw.
    let currentYaw = 0
    if (robot.rotation) {
      currentYaw = Math.atan2(
        2 * (robot.rotation.w * robot.rotation.z + robot.rotation.x * robot.rotation.y),
        1 - 2 * (robot.rotation.y ** 2 + robot.rotation.z ** 2)
      )
    }

    // Normalize angles.
    let angleDiff = targetAngle - currentYaw
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2

    // Path following parameters.
    const maxLinearSpeed = 0.5 * mode.speed // m/s
    const maxAngularSpeed = 1.5 * mode.speed // rad/s

    // Calculate angular velocity (turn towards target).
    let angularVel = angleDiff * 3.0 // Proportional control
    angularVel = Math.max(-maxAngularSpeed, Math.min(maxAngularSpeed, angularVel))

    // Calculate linear velocity (slow down when turning sharply).
    const turnFactor = Math.max(0.1, 1 - Math.abs(angleDiff) / Math.PI)
    let linearVel = maxLinearSpeed * turnFactor

    // Check for collisions ahead using LiDAR-style ray casting.
    const collisionCheckDistance = 0.6
    const checkX = currentPos.x + Math.cos(currentYaw) * collisionCheckDistance
    const checkY = currentPos.y + Math.sin(currentYaw) * collisionCheckDistance

    let isBlocked = false
    let blockingObstacle: any = null

    // Check static obstacles (walls, furniture).
    if (isInCollision({ x: checkX, y: checkY })) {
      isBlocked = true
    }

    // Check dynamic obstacles.
    for (const obs of obstacles) {
      if (!obs.isDynamic) continue
      const obsX = obs.position.x
      const obsY = obs.position.z
      const obsRadius = Math.max(obs.scale.x, obs.scale.z) * 0.5 + 0.3 // robot radius + margin
      const ddx = obsX - checkX
      const ddy = obsY - checkY
      const dist = Math.sqrt(ddx * ddx + ddy * ddy)
      if (dist < obsRadius) {
        isBlocked = true
        blockingObstacle = obs
        break
      }
    }

    if (isBlocked) {
      // Reduce speed significantly when blocked.
      linearVel *= 0.1
      angularVel *= 0.5

      // Try to steer around obstacle.
      if (blockingObstacle) {
        const avoidAngle = Math.atan2(
          currentPos.y - blockingObstacle.position.z,
          currentPos.x - blockingObstacle.position.x
        )
        const avoidDiff = avoidAngle - currentYaw
        angularVel += avoidDiff * 2.0
      }

      // Trigger replanning if blocked for too long.
      replanCooldown.current += delta
      if (replanCooldown.current > 3.0) {
        store.addLog('warn', 'Path blocked, replanning...')
        store.setNavigationStatus('BLOCKED')
        replanCooldown.current = 0
        if (targetRoom) {
          store.planPathToRoom(targetRoom)
          pathIndex.current = 0
        }
      }
    } else {
      replanCooldown.current = 0
      const currentStatus = robot.navigationStatus as string
      if (currentStatus === 'BLOCKED') {
        store.setNavigationStatus('NAVIGATING')
      }
    }

    // Update robot position and rotation.
    const newX = currentPos.x + Math.cos(currentYaw) * linearVel * delta
    const newZ = currentPos.y + Math.sin(currentYaw) * linearVel * delta
    const newYaw = currentYaw + angularVel * delta

    // Check if new position is valid (not in collision).
    if (!isInCollision({ x: newX, y: newZ })) {
      // "y" in the 2D plane is world-z; pass it as z so vertical y is preserved.
      store.setRobotPosition({ x: newX, z: newZ }, newYaw)

      // Update robot velocities for visualization.
      store.updateRobotState({
        linearVelocity: { x: linearVel, y: 0, z: 0 },
        angularVelocity: { x: 0, y: 0, z: angularVel },
      })
    } else {
      store.addLog('warn', 'Collision detected, adjusting')
    }

    // Update progress.
    const totalPathLength = calculatePathLength(plannedPath)
    const travelledLength = calculatePathLength(store.travelledPath)
    const progress = totalPathLength > 0 ? Math.min(100, (travelledLength / totalPathLength) * 100) : 0
    store.setProgress(progress)

    // Throttle task progress updates.
    if (Date.now() - lastProgressUpdate.current > 500) {
      store.updateTaskProgress(progress, `Navigating... ${progress.toFixed(0)}%`)
      lastProgressUpdate.current = Date.now()
    }
  })

  return null // This component doesn't render anything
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
