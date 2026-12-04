import { Canvas } from '@react-three/fiber'
import { SimulationScene } from './SimulationScene'
import { useSimulationStore } from '../hooks/useSimulationStore'

export function SimulationViewport() {
  const isInitialized = useSimulationStore(state => state.isInitialized)

  return (
    <div className="simulation-viewport" style={{ width: '100%', height: '100%' }}>
      <Canvas
        camera={{ position: [3, 8, 3], fov: 45, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        shadows
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <SimulationScene />
      </Canvas>
      {!isInitialized && (
        <div className="viewport-loading">
          <div className="loading-spinner"></div>
          <p>Loading 3D Environment...</p>
        </div>
      )}
    </div>
  )
}