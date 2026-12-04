export function HouseEnvironment() {
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 10, 5]} intensity={1.0} castShadow />

      {/* House environment group */}
      <group name="house-environment">
        {/* Floor */}
        <mesh name="floor" receiveShadow>
          <planeGeometry args={[6, 6]} />
          <meshStandardMaterial color="#1a1f2e" roughness={0.9} metalness={0.1} />
        </mesh>

        {/* Walls with doors */}
        {/* Bottom wall (with door to living room at x=1.15-1.35) */}
        <mesh name="wall-bottom-left" position={[0.575, 1, 0.1]} rotation={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 2, 0.2]} />
          <meshStandardMaterial color="#2d3748" roughness={0.7} metalness={0.2} />
        </mesh>
        <mesh name="wall-bottom-right" position={[1.875, 1, 0.1]} rotation={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.25, 2, 0.2]} />
          <meshStandardMaterial color="#2d3748" roughness={0.7} metalness={0.2} />
        </mesh>

        {/* Top wall (with door to bedroom at x=1.15-1.35, bathroom at x=3.85-5.8) */}
        <mesh name="wall-top-left" position={[0.575, 1, 5.9]} rotation={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 2, 0.2]} />
          <meshStandardMaterial color="#2d3748" roughness={0.7} metalness={0.2} />
        </mesh>
        <mesh name="wall-top-middle" position={[1.875, 1, 5.9]} rotation={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.0, 2, 0.2]} />
          <meshStandardMaterial color="#2d3748" roughness={0.7} metalness={0.2} />
        </mesh>
        <mesh name="wall-top-right" position={[4.85, 1, 5.9]} rotation={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 2, 0.2]} />
          <meshStandardMaterial color="#2d3748" roughness={0.7} metalness={0.2} />
        </mesh>

        {/* Left wall (with door to living room at y=1.15-1.35) */}
        <mesh name="wall-left-bottom" position={[0.1, 1, 0.575]} rotation={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.2, 2, 1.15]} />
          <meshStandardMaterial color="#2d3748" roughness={0.7} metalness={0.2} />
        </mesh>
        <mesh name="wall-left-top" position={[0.1, 1, 1.875]} rotation={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.2, 2, 4.15]} />
          <meshStandardMaterial color="#2d3748" roughness={0.7} metalness={0.2} />
        </mesh>

        {/* Right wall (with door to kitchen at y=1.15-1.35, bathroom at y=3.85-5.8) */}
        <mesh name="wall-right-bottom" position={[5.9, 1, 0.575]} rotation={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.2, 2, 1.15]} />
          <meshStandardMaterial color="#2d3748" roughness={0.7} metalness={0.2} />
        </mesh>
        <mesh name="wall-right-middle" position={[5.9, 1, 1.875]} rotation={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.2, 2, 2.0]} />
          <meshStandardMaterial color="#2d3748" roughness={0.7} metalness={0.2} />
        </mesh>

        {/* Room floors (different colors per room) */}
        <group name="room-floors">
          {/* Living Room floor (bottom-left) */}
          <mesh name="living-room-floor" position={[1.5, 0.01, 1.5]} rotation={[ -Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[2.8, 2.8]} />
            <meshStandardMaterial color="#1e3a5f" roughness={0.8} metalness={0.1} opacity={0.3} transparent />
          </mesh>

          {/* Kitchen floor (bottom-right) */}
          <mesh name="kitchen-floor" position={[4.5, 0.01, 1.5]} rotation={[ -Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[2.8, 2.8]} />
            <meshStandardMaterial color="#3d2e1a" roughness={0.8} metalness={0.1} opacity={0.3} transparent />
          </mesh>

          {/* Bedroom floor (top-left) */}
          <mesh name="bedroom-floor" position={[1.5, 0.01, 4.5]} rotation={[ -Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[2.8, 2.8]} />
            <meshStandardMaterial color="#2d1b4e" roughness={0.8} metalness={0.1} opacity={0.3} transparent />
          </mesh>

          {/* Bathroom floor (top-right) */}
          <mesh name="bathroom-floor" position={[4.5, 0.01, 4.5]} rotation={[ -Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[2.8, 2.8]} />
            <meshStandardMaterial color="#1a3d3d" roughness={0.8} metalness={0.1} opacity={0.3} transparent />
          </mesh>

          {/* Hallway floor (center) */}
          <mesh name="hallway-floor" position={[2.5, 0.01, 2.5]} rotation={[ -Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[1.5, 1.5]} />
            <meshStandardMaterial color="#2a2a3e" roughness={0.8} metalness={0.1} opacity={0.4} transparent />
          </mesh>
        </group>

        {/* Furniture - Living Room */}
        <group name="living-room-furniture" position={[1.5, 0.5, 1.5]} rotation={[0, 0, 0]}>
          {/* Sofa */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.5, 0.8, 0.8]} />
            <meshStandardMaterial color="#7f8c8d" roughness={0.5} metalness={0.3} />
          </mesh>

          {/* Coffee table */}
          <mesh position={[0, 0, 1.2]} castShadow receiveShadow>
            <boxGeometry args={[1.2, 0.5, 1.2]} />
            <meshStandardMaterial color="#95a5a6" roughness={0.5} metalness={0.3} />
          </mesh>
        </group>

        {/* Furniture - Kitchen */}
        <group name="kitchen-furniture" position={[4.5, 0.5, 1.5]} rotation={[0, 0, 0]}>
          {/* Kitchen island */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.0, 0.8, 2.0]} />
            <meshStandardMaterial color="#8b5a2b" roughness={0.5} metalness={0.3} />
          </mesh>

          {/* Stove */}
          <mesh position={[1.5, 0, -1.2]} castShadow receiveShadow>
            <boxGeometry args={[1.0, 0.8, 0.6]} />
            <meshStandardMaterial color="#8b5a2b" roughness={0.5} metalness={0.3} />
          </mesh>
        </group>

        {/* Furniture - Bedroom */}
        <group name="bedroom-furniture" position={[1.5, 0.5, 4.5]} rotation={[0, 0, 0]}>
          {/* Bed */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.0, 0.8, 1.8]} />
            <meshStandardMaterial color="#7b68ee" roughness={0.5} metalness={0.3} />
          </mesh>

          {/* Nightstand */}
          <mesh position={[-1.2, 0, 1.2]} castShadow receiveShadow>
            <boxGeometry args={[0.6, 0.6, 0.6]} />
            <meshStandardMaterial color="#8a2be2" roughness={0.5} metalness={0.3} />
          </mesh>
        </group>

        {/* Furniture - Bathroom */}
        <group name="bathroom-furniture" position={[4.5, 0.5, 4.5]} rotation={[0, 0, 0]}>
          {/* Toilet */}
          <mesh position={[-1.2, 0, 1.2]} castShadow receiveShadow>
            <boxGeometry args={[0.8, 0.5, 0.5]} />
            <meshStandardMaterial color="#6c5b7b" roughness={0.5} metalness={0.3} />
          </mesh>

          {/* Sink */}
          <mesh position={[1.2, 0, 1.2]} castShadow receiveShadow>
            <boxGeometry args={[0.8, 0.3, 0.5]} />
            <meshStandardMaterial color="#6c5b7b" roughness={0.5} metalness={0.3} />
          </mesh>
        </group>

        {/* Furniture - Hallway */}
        <group name="hallway-furniture" position={[2.5, 0.5, 2.5]} rotation={[0, 0, 0]}>
          {/* Coat rack */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.3, 1.5, 0.3]} />
            <meshStandardMaterial color="#4a5568" roughness={0.5} metalness={0.3} />
          </mesh>
        </group>
      </group>
    </>
  )
}