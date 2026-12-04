// A* Pathfinding Algorithm for Grid-based Navigation
// Compatible with the house environment layout

export interface GridNode {
  x: number
  y: number
  walkable: boolean
  g: number // Cost from start
  h: number // Heuristic to end
  f: number // Total cost
  parent: GridNode | null
}

export interface Point {
  x: number
  y: number
}

export interface PathfindingConfig {
  gridSize: number // meters per cell
  worldWidth: number // meters
  worldHeight: number // meters
  obstacles: Array<{ x: number; y: number; width: number; height: number }>
  inflationRadius: number // meters for robot clearance
}

const DEFAULT_CONFIG: PathfindingConfig = {
  gridSize: 0.1, // 10cm resolution
  worldWidth: 6.0, // 6m x 6m house
  worldHeight: 6.0,
  obstacles: [
    // Walls (outer boundary)
    { x: 0, y: 0, width: 6, height: 0.2 }, // bottom
    { x: 0, y: 5.8, width: 6, height: 0.2 }, // top
    { x: 0, y: 0, width: 0.2, height: 6 }, // left
    { x: 5.8, y: 0, width: 0.2, height: 6 }, // right

    // Internal walls - room divisions
    { x: 0, y: 2.5, width: 2.3, height: 0.2 }, // left horizontal corridor wall
    { x: 2.5, y: 2.5, width: 0.2, height: 3.5 }, // vertical corridor wall
    { x: 2.7, y: 2.5, width: 3.1, height: 0.2 }, // right horizontal corridor wall

    // Room walls with doors (1m openings)
    // Living room (bottom-left)
    { x: 0, y: 0.2, width: 0.2, height: 1.15 }, // left wall bottom
    { x: 0, y: 1.35, width: 0.2, height: 1.15 }, // left wall top (door at 1.15-1.35)
    { x: 0.2, y: 0, width: 1.15, height: 0.2 }, // bottom wall left
    { x: 1.35, y: 0, width: 1.15, height: 0.2 }, // bottom wall right (door at 1.15-1.35)

    // Kitchen (bottom-right)
    { x: 2.7, y: 0, width: 1.15, height: 0.2 }, // bottom wall left
    { x: 3.85, y: 0, width: 2.15, height: 0.2 }, // bottom wall right
    { x: 5.8, y: 0.2, width: 0.2, height: 1.15 }, // right wall bottom
    { x: 5.8, y: 1.35, width: 0.2, height: 1.15 }, // right wall top

    // Bedroom (top-left)
    { x: 0, y: 3.85, width: 1.15, height: 2.15 }, // left wall
    { x: 0, y: 0, width: 0.2, height: 6 }, // already covered
    { x: 0.2, y: 5.8, width: 1.15, height: 0.2 }, // top wall left
    { x: 1.35, y: 5.8, width: 1.15, height: 0.2 }, // top wall right

    // Bathroom (top-right)
    { x: 3.85, y: 5.8, width: 2.15, height: 0.2 }, // top wall
    { x: 5.8, y: 3.85, width: 0.2, height: 2.15 }, // right wall

    // Furniture obstacles
    // Living room furniture
    { x: 0.5, y: 0.5, width: 1.0, height: 0.6 }, // sofa
    { x: 0.5, y: 1.5, width: 0.6, height: 0.6 }, // coffee table
    { x: 1.5, y: 0.5, width: 0.5, height: 0.5 }, // chair
    { x: 1.5, y: 1.5, width: 0.5, height: 0.5 }, // chair

    // Kitchen furniture
    { x: 3.0, y: 0.5, width: 0.6, height: 1.2 }, // refrigerator
    { x: 4.0, y: 0.5, width: 1.2, height: 0.6 }, // counter
    { x: 3.0, y: 2.0, width: 1.0, height: 0.8 }, // table
    { x: 4.2, y: 1.8, width: 0.4, height: 0.4 }, // chair
    { x: 3.5, y: 1.8, width: 0.4, height: 0.4 }, // chair

    // Bedroom furniture
    { x: 0.5, y: 4.0, width: 1.2, height: 1.5 }, // bed
    { x: 2.0, y: 4.0, width: 0.8, height: 1.2 }, // wardrobe
    { x: 0.5, y: 3.5, width: 0.4, height: 0.4 }, // nightstand
    { x: 1.7, y: 3.5, width: 0.4, height: 0.4 }, // nightstand

    // Bathroom furniture
    { x: 4.0, y: 4.0, width: 0.6, height: 0.8 }, // washbasin
    { x: 5.0, y: 4.0, width: 0.6, height: 0.8 }, // toilet
    { x: 4.0, y: 5.0, width: 1.0, height: 1.0 }, // shower
  ],
  inflationRadius: 0.25, // 25cm robot radius + clearance
}

function createGrid(config: PathfindingConfig): GridNode[][] {
  const cols = Math.ceil(config.worldWidth / config.gridSize)
  const rows = Math.ceil(config.worldHeight / config.gridSize)
  const grid: GridNode[][] = []

  for (let y = 0; y < rows; y++) {
    grid[y] = []
    for (let x = 0; x < cols; x++) {
      const worldX = x * config.gridSize
      const worldY = y * config.gridSize

      // Check if position is walkable (not in obstacle)
      let walkable = true
      for (const obs of config.obstacles) {
        // Check with inflation radius
        const inflatedObs = {
          x: obs.x - config.inflationRadius,
          y: obs.y - config.inflationRadius,
          width: obs.width + 2 * config.inflationRadius,
          height: obs.height + 2 * config.inflationRadius,
        }

        if (
          worldX >= inflatedObs.x &&
          worldX < inflatedObs.x + inflatedObs.width &&
          worldY >= inflatedObs.y &&
          worldY < inflatedObs.y + inflatedObs.height
        ) {
          walkable = false
          break
        }
      }

      grid[y][x] = {
        x,
        y,
        walkable,
        g: 0,
        h: 0,
        f: 0,
        parent: null,
      }
    }
  }

  return grid
}

function worldToGrid(point: Point, gridSize: number): Point {
  return {
    x: Math.floor(point.x / gridSize),
    y: Math.floor(point.y / gridSize),
  }
}

function gridToWorld(point: Point, gridSize: number): Point {
  return {
    x: point.x * gridSize + gridSize / 2,
    y: point.y * gridSize + gridSize / 2,
  }
}

function heuristic(a: Point, b: Point): number {
  // Euclidean distance
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2)
}

function getNeighbors(node: GridNode, grid: GridNode[][]): GridNode[] {
  const neighbors: GridNode[] = []
  const directions = [
    { x: 0, y: -1 }, // up
    { x: 1, y: 0 },  // right
    { x: 0, y: 1 },  // down
    { x: -1, y: 0 }, // left
    // Diagonals
    { x: 1, y: -1 },
    { x: 1, y: 1 },
    { x: -1, y: 1 },
    { x: -1, y: -1 },
  ]

  for (const dir of directions) {
    const nx = node.x + dir.x
    const ny = node.y + dir.y

    if (ny >= 0 && ny < grid.length && nx >= 0 && nx < grid[0].length) {
      const neighbor = grid[ny][nx]
      if (neighbor.walkable) {
        // For diagonals, check if adjacent orthogonal cells are walkable (prevent corner cutting)
        if (dir.x !== 0 && dir.y !== 0) {
          const orth1 = grid[node.y][node.x + dir.x]
          const orth2 = grid[node.y + dir.y][node.x]
          if (!orth1.walkable || !orth2.walkable) continue
        }
        neighbors.push(neighbor)
      }
    }
  }

  return neighbors
}

export function findPath(
  start: Point,
  end: Point,
  config: Partial<PathfindingConfig> = {}
): Point[] {
  const fullConfig = { ...DEFAULT_CONFIG, ...config }
  const grid = createGrid(fullConfig)

  const startGrid = worldToGrid(start, fullConfig.gridSize)
  const endGrid = worldToGrid(end, fullConfig.gridSize)

  // Clamp to grid bounds
  const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val))
  startGrid.x = clamp(startGrid.x, 0, grid[0].length - 1)
  startGrid.y = clamp(startGrid.y, 0, grid.length - 1)
  endGrid.x = clamp(endGrid.x, 0, grid[0].length - 1)
  endGrid.y = clamp(endGrid.y, 0, grid.length - 1)

  const startNode = grid[startGrid.y][startGrid.x]
  const endNode = grid[endGrid.y][endGrid.x]

  // If start or end is not walkable, find nearest walkable
  if (!startNode.walkable || !endNode.walkable) {
    // Find nearest walkable for start
    if (!startNode.walkable) {
      let found = false
      for (let radius = 1; radius < 20 && !found; radius++) {
        for (let dx = -radius; dx <= radius && !found; dx++) {
          for (let dy = -radius; dy <= radius && !found; dy++) {
            if (Math.abs(dx) === radius || Math.abs(dy) === radius) {
              const nx = startGrid.x + dx
              const ny = startGrid.y + dy
              if (ny >= 0 && ny < grid.length && nx >= 0 && nx < grid[0].length && grid[ny][nx].walkable) {
                startGrid.x = nx
                startGrid.y = ny
                found = true
              }
            }
          }
        }
      }
    }

    // Find nearest walkable for end
    if (!endNode.walkable) {
      let found = false
      for (let radius = 1; radius < 20 && !found; radius++) {
        for (let dx = -radius; dx <= radius && !found; dx++) {
          for (let dy = -radius; dy <= radius && !found; dy++) {
            if (Math.abs(dx) === radius || Math.abs(dy) === radius) {
              const nx = endGrid.x + dx
              const ny = endGrid.y + dy
              if (ny >= 0 && ny < grid.length && nx >= 0 && nx < grid[0].length && grid[ny][nx].walkable) {
                endGrid.x = nx
                endGrid.y = ny
                found = true
              }
            }
          }
        }
      }
    }
  }

  const openSet: GridNode[] = [grid[startGrid.y][startGrid.x]]
  const closedSet = new Set<string>()

  // Reset node values
  for (const row of grid) {
    for (const node of row) {
      node.g = 0
      node.h = 0
      node.f = 0
      node.parent = null
    }
  }

  const startNodeRef = grid[startGrid.y][startGrid.x]
  startNodeRef.g = 0
  startNodeRef.h = heuristic(startGrid, endGrid)
  startNodeRef.f = startNodeRef.h

  const key = (node: GridNode) => `${node.x},${node.y}`

  while (openSet.length > 0) {
    // Find node with lowest f
    let currentIndex = 0
    for (let i = 1; i < openSet.length; i++) {
      if (openSet[i].f < openSet[currentIndex].f) {
        currentIndex = i
      }
    }

    const current = openSet[currentIndex]

    if (current.x === endGrid.x && current.y === endGrid.y) {
      // Reconstruct path
      const path: Point[] = []
      let node: GridNode | null = current
      while (node) {
        path.unshift(gridToWorld({ x: node.x, y: node.y }, fullConfig.gridSize))
        node = node.parent
      }
      return path
    }

    openSet.splice(currentIndex, 1)
    closedSet.add(key(current))

    const neighbors = getNeighbors(current, grid)

    for (const neighbor of neighbors) {
      if (closedSet.has(key(neighbor))) continue

      const isDiagonal = neighbor.x !== current.x && neighbor.y !== current.y
      const moveCost = isDiagonal ? 1.414 : 1.0
      const tentativeG = current.g + moveCost

      const inOpenSet = openSet.some(n => n.x === neighbor.x && n.y === neighbor.y)

      if (!inOpenSet || tentativeG < neighbor.g) {
        neighbor.parent = current
        neighbor.g = tentativeG
        neighbor.h = heuristic({ x: neighbor.x, y: neighbor.y }, endGrid)
        neighbor.f = neighbor.g + neighbor.h

        if (!inOpenSet) {
          openSet.push(neighbor)
        }
      }
    }
  }

  // No path found
  return []
}

export function smoothPath(path: Point[]): Point[] {
  if (path.length <= 2) return path

  const smoothed: Point[] = [path[0]]

  for (let i = 1; i < path.length - 1; i++) {
    const prev = smoothed[smoothed.length - 1]
    const curr = path[i]
    const next = path[i + 1]

    // Check if three points are collinear (or nearly so)
    const angle1 = Math.atan2(curr.y - prev.y, curr.x - prev.x)
    const angle2 = Math.atan2(next.y - curr.y, next.x - curr.x)
    const angleDiff = Math.abs(angle1 - angle2)

    // If angle change is small, skip the middle point
    if (angleDiff > 0.1) { // ~5.7 degrees threshold
      smoothed.push(curr)
    }
  }

  smoothed.push(path[path.length - 1])
  return smoothed
}

export function interpolatePath(path: Point[], stepSize: number = 0.1): Point[] {
  if (path.length < 2) return path

  const interpolated: Point[] = [path[0]]

  for (let i = 1; i < path.length; i++) {
    const start = path[i - 1]
    const end = path[i]
    const distance = Math.sqrt((end.x - start.x) ** 2 + (end.y - start.y) ** 2)
    const steps = Math.max(1, Math.ceil(distance / stepSize))

    for (let s = 1; s <= steps; s++) {
      const t = s / steps
      interpolated.push({
        x: start.x + (end.x - start.x) * t,
        y: start.y + (end.y - start.y) * t,
      })
    }
  }

  return interpolated
}

// Check if a point is in collision with obstacles
export function isInCollision(point: Point, config: Partial<PathfindingConfig> = {}): boolean {
  const fullConfig = { ...DEFAULT_CONFIG, ...config }

  for (const obs of fullConfig.obstacles) {
    const inflatedObs = {
      x: obs.x - fullConfig.inflationRadius,
      y: obs.y - fullConfig.inflationRadius,
      width: obs.width + 2 * fullConfig.inflationRadius,
      height: obs.height + 2 * fullConfig.inflationRadius,
    }

    if (
      point.x >= inflatedObs.x &&
      point.x < inflatedObs.x + inflatedObs.width &&
      point.y >= inflatedObs.y &&
      point.y < inflatedObs.y + inflatedObs.height
    ) {
      return true
    }
  }

  return false
}

// Get room center positions
export const ROOM_POSITIONS: Record<string, Point> = {
  living_room: { x: 1.0, y: 1.0 },
  kitchen: { x: 4.0, y: 1.0 },
  bedroom: { x: 1.0, y: 4.0 },
  bathroom: { x: 4.0, y: 4.0 },
  hallway: { x: 2.5, y: 2.5 },
  start_position: { x: 0.5, y: 0.5 },
}

export function getRoomPosition(roomId: string): Point | null {
  return ROOM_POSITIONS[roomId] || null
}

export const defaultConfig = DEFAULT_CONFIG