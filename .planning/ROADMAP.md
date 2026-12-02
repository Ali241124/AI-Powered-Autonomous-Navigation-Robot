# Project Roadmap: AI-Powered Autonomous Navigation Robot

## Phase 1: Foundation & Simulation Setup
- [ ] Initialize ROS 2 workspace structure (`src/`, `config/`, `launch/`)
- [ ] Set up Gazebo simulation environment (TurtleBot3 in a house/apartment world)
- [ ] Verify robot spawn, laser scan sensor, and odometry telemetry

## Phase 2: Autonomous Navigation & Mapping (SLAM & Nav2)
- [ ] Configure Cartographer / SLAM Toolbox for real-time map building
- [ ] Configure Nav2 (Navigation2) stack (costmaps, planner server, controller server, recovery server)
- [ ] Implement waypoint navigation (moving between predefined rooms: Living Room, Kitchen, Bedroom)

## Phase 3: Dynamic Obstacle Avoidance & Sensor Integration
- [ ] Integrate LiDAR obstacle detection and local costmap inflation
- [ ] Implement dynamic replanning when obstacles block the active path
- [ ] Add Computer Vision (OpenCV / YOLO) for object recognition in the simulation feed

## Phase 4: Agentic AI Integration & Natural Language Control
- [ ] Build natural language command parser (e.g., "Go to the kitchen")
- [ ] Create Agentic AI decision loop (goal decomposition, tool calling to Nav2, state monitoring)
- [ ] Implement multi-step task execution (e.g., "Inspect the living room, avoid people, and return to start")

## Phase 5: Navigation Dashboard & Research Experimentation
- [ ] Build a web-based Navigation Dashboard (Flask/FastAPI + ROS 2 web bridge / Foxglove / Streamlit)
- [ ] Run comparative benchmarking (Traditional A* vs Nav2 vs Agentic AI-assisted navigation)
- [ ] Generate experimental performance report (success rate, collision count, recovery time)
