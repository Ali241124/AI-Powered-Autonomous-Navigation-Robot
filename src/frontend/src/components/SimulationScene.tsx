import { useFrame, useThree } from '@react-three/fiber'
import { useSimulationStore } from '../hooks/useSimulationStore'
import { HouseEnvironment } from './HouseEnvironment'
import { Robot } from './Robot'
import { PathVisualization } from './PathVisualization'
import { Obstacles } from './Obstacles'
import { LidarVisualization } from './LidarVisualization'
import { RoomLabels } from './RoomLabels'
import { SimulationLoop } from './SimulationLoop'

export function SimulationScene() {
  const { robot, plannedPath, showPath, showLidar, showSensors } = useSimulationStore()

  // Sync camera to follow robot optionally
  const { camera } = useThree()

  return (
    <>
      <HouseEnvironment />
      <RoomLabels />
      {showPath && plannedPath.length > 0 && <PathVisualization path={plannedPath} />}
      <Robot />
      <Obstacles />
      {showLidar && <LidarVisualization />}
      <SimulationLoop />
    </>
  )
}