import { useEffect } from 'react'
import { SimulationViewport } from './components/SimulationViewport'
import { LeftSidebar } from './components/LeftSidebar'
import { RightSidebar } from './components/RightSidebar'
import { BottomPanel } from './components/BottomPanel'
import { useSimulationStore } from './hooks/useSimulationStore'

function App() {
  const { isInitialized } = useSimulationStore()
  const initialize = useSimulationStore((state) => state.initialize)

  useEffect(() => {
    initialize()
  }, [initialize])

  return (
    <div className="app">
      <div className="layout">
        <LeftSidebar />
        <main className="main-content">
          <SimulationViewport />
        </main>
        <RightSidebar />
        <BottomPanel />
      </div>
      {!isInitialized && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
          <p>Initializing 3D Simulation...</p>
        </div>
      )}
    </div>
  )
}

export default App