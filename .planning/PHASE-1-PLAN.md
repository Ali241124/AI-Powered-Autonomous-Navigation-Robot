# Phase 1 Plan: Foundation & Simulation Setup

## Goal
Set up the core project workspace, containerized ROS 2 Humble environment, Gazebo simulation, and TurtleBot3 model in a multi-room house world.

## Tasks
1. **Create Docker Environment**:
   - Write `Dockerfile` and `docker-compose.yml` for ROS 2 Humble + Gazebo + Desktop GUI support (via X11 / VNC or direct host display).
2. **Setup ROS 2 Workspace Structure**:
   - Initialize colcon workspace structure under `src/`.
3. **Configure Simulation World**:
   - Set up custom Gazebo world or use standard TurtleBot3 house world (`turtlebot3_gazebo`).
4. **Verification**:
   - Verify robot spawns successfully, laser scan (`/scan`) publishes, and teleoperation works.
