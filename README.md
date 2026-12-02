# AI-Powered Autonomous Navigation Robot

An intelligent autonomous mobile robot system operating in indoor simulated environments. Combines classical ROS 2 navigation stacks (Nav2, SLAM Toolbox) with Computer Vision and Agentic AI decision-making for natural-language driven multi-room navigation, dynamic obstacle avoidance, and adaptive replanning.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Gazebo Simulation                            │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  TurtleBot3 Waffle in Multi-Room House World            │   │
│  │  • LiDAR (/scan)    • Odometry (/odom)   • Camera       │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    ROS 2 Humble (Docker)                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ Nav2 Stack   │  │ SLAM Toolbox │  │ Robot Navigation     │  │
│  │ • Planner    │  │ • Mapping    │  │ • Waypoint Follow    │  │
│  │ • Controller │  │ • Localization│ │ • Status Monitor    │  │
│  │ • Recovery   │  │              │  │ • Collision Detect  │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
│                              │                                  │
│                    ┌─────────┴─────────┐                       │
│                    ▼                   ▼                       │
│         ┌──────────────────┐  ┌──────────────────┐            │
│         │ Agentic Navigator│  │ Dashboard Server │            │
│         │ • NLP Parser     │  │ • Web UI (Flask) │            │
│         │ • Task Planner   │  │ • SSE Streaming  │            │
│         │ • Progress Mon.  │  │ • Command Input  │            │
│         └──────────────────┘  └──────────────────┘            │
└─────────────────────────────────────────────────────────────────┘
```

## 📦 Packages

| Package | Description |
|---------|-------------|
| `robot_nav_msgs` | Custom messages & services (NavStatus, TaskState, GoToRoom, NavigateToPose) |
| `robot_navigation` | Core navigation controller (Nav2 integration, waypoint following, status publishing) |
| `agentic_navigation` | AI layer for natural language commands & multi-step task planning |
| `navigation_dashboard` | Web-based monitoring dashboard (Flask + SSE) |

## 🚀 Quick Start

### Prerequisites
- Docker Desktop
- WSL2 with Ubuntu (for ROS 2 development)
- X11 server (VcXsrv or similar) for Gazebo GUI on Windows

### 1. Build the Docker Image

```bash
docker build -t ai-navigation-robot:humble .
```

### 2. Start the Container

```bash
# With GUI support (Windows with VcXsrv)
docker-compose up -d

# Or run directly with X11 forwarding
docker run -it --rm \
  -e DISPLAY=host.docker.internal:0 \
  -v /tmp/.X11-unix:/tmp/.X11-unix:ro \
  --network host --ipc host --privileged \
  ai-navigation-robot:humble
```

### 3. Launch the Full Stack (Inside Container)

```bash
# Source ROS 2
source /opt/ros/humble/setup.bash
source /ros2_ws/install/setup.bash

# Launch everything
ros2 launch robot_navigation full_stack_launch.py
```

### 4. Access the Dashboard

Open http://localhost:8080 in your browser to see the navigation dashboard.

## 🎮 Usage

### Send Navigation Commands

From the dashboard web UI or via ROS 2 topic:

```bash
# Via ROS 2 topic
ros2 topic pub /natural_language_command std_msgs/msg/String "data: 'Go to the kitchen'"

# Multi-room navigation
ros2 topic pub /natural_language_command std_msgs/msg/String "data: 'Go to the living room and then kitchen'"

# Return to start
ros2 topic pub /natural_language_command std_msgs/msg/String "data: 'Return to start position'"
```

### Monitor Status

```bash
# Navigation status
ros2 topic echo /nav_status

# Task state
ros2 topic echo /task_state
```

### Test Scripts

```bash
# Test basic navigation
ros2 run robot_navigation test_navigation.py

# Test agentic navigation
ros2 run agentic_navigation test_agentic.py
```

## 🧪 Testing

Run the test suite:

```bash
cd /ros2_ws
colcon test --packages-select robot_navigation agentic_navigation navigation_dashboard
colcon test-result --verbose
```

## 📁 Project Structure

```
AI-Powered Autonomous Navigation Robot/
├── Dockerfile                    # ROS 2 Humble + Gazebo + TurtleBot3
├── docker-compose.yml            # Container orchestration
├── README.md                     # This file
├── .planning/                    # Project planning documents
│   ├── ROADMAP.md               # High-level roadmap
│   ├── PROJECT.md               # Project overview
│   └── PHASE-1-PLAN.md          # Phase 1 detailed plan
├── src/                          # ROS 2 packages
│   ├── robot_nav_msgs/           # Custom messages & services
│   ├── robot_navigation/         # Core navigation controller
│   │   ├── robot_navigation/
│   │   │   ├── navigation_controller.py
│   │   │   └── __init__.py
│   │   ├── config/
│   │   │   ├── rooms.yaml        # Room coordinates
│   │   │   ├── nav2_params.yaml  # Nav2 parameters
│   │   │   ├── slam_params.yaml  # SLAM parameters
│   │   │   └── map.yaml          # Map configuration
│   │   ├── launch/
│   │   │   ├── navigation_launch.py
│   │   │   └── full_stack_launch.py
│   │   ├── package.xml
│   │   └── CMakeLists.txt
│   ├── agentic_navigation/       # Agentic AI layer
│   │   ├── agentic_navigation/
│   │   │   ├── agentic_navigator.py
│   │   │   └── __init__.py
│   │   ├── launch/
│   │   │   └── agentic_navigation_launch.py
│   │   ├── package.xml
│   │   └── CMakeLists.txt
│   ├── navigation_dashboard/     # Web dashboard
│   │   ├── navigation_dashboard/
│   │   │   ├── dashboard_server.py
│   │   │   └── __init__.py
│   │   ├── launch/
│   │   │   └── dashboard_launch.py
│   │   ├── package.xml
│   │   └── CMakeLists.txt
│   └── entrypoint.sh             # Container entrypoint
├── scripts/                      # Test scripts
│   ├── test_navigation.py
│   └── test_agentic.py
└── config/                       # Additional configs
```

## 🎯 Roadmap

### Phase 1: Foundation & Simulation Setup ✅
- [x] Docker environment with ROS 2 Humble + Gazebo
- [x] ROS 2 workspace structure
- [x] TurtleBot3 simulation setup

### Phase 2: Autonomous Navigation & Mapping
- [ ] SLAM Toolbox integration for real-time mapping
- [ ] Nav2 stack configuration (costmaps, planner, controller, recovery)
- [ ] Waypoint navigation between rooms

### Phase 3: Dynamic Obstacle Avoidance
- [ ] LiDAR obstacle detection & local costmap inflation
- [ ] Dynamic replanning on path blockage
- [ ] Computer Vision (OpenCV/YOLO) for object recognition

### Phase 4: Agentic AI Integration
- [ ] Natural language command parser
- [ ] Agentic AI decision loop (goal decomposition, tool calling)
- [ ] Multi-step task execution

### Phase 5: Dashboard & Benchmarking
- [ ] Web-based Navigation Dashboard
- [ ] Comparative benchmarking (A* vs Nav2 vs Agentic)
- [ ] Experimental performance report

## 🔧 Configuration

### Room Coordinates (`src/robot_navigation/config/rooms.yaml`)

```yaml
living_room:
  x: 1.0
  y: 1.0
  yaw: 1.0

kitchen:
  x: 4.0
  y: 1.0
  yaw: 1.0
# ... more rooms
```

### Nav2 Parameters (`src/robot_navigation/config/nav2_params.yaml`)

Full Nav2 configuration for TurtleBot3 Waffle including:
- Global/Local costmaps
- Planner server (Navfn/A*)
- Controller server (Regulated Pure Pursuit)
- Behavior server (recovery behaviors)
- BT Navigator
- Velocity smoother

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests: `colcon test`
5. Submit a PR

## 📄 License

MIT License - see LICENSE file for details.

## 🙏 Acknowledgments

- [ROS 2 Navigation (Nav2)](https://navigation.ros.org/)
- [TurtleBot3](https://emanual.robotis.com/docs/en/platform/turtlebot3/overview/)
- [SLAM Toolbox](https://github.com/SteveMacenski/slam_toolbox)
- [Gazebo](https://gazebosim.org/)