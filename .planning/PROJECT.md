# PROJECT.md - AI-Powered Autonomous Navigation Robot

## Overview
An intelligent autonomous mobile robot system operating in indoor simulated environments. Combines classical ROS 2 navigation stacks (Nav2, SLAM Toolbox) with Computer Vision and Agentic AI decision-making for natural-language driven multi-room navigation, dynamic obstacle avoidance, and adaptive replanning.

## Core Objectives
1. **Simulation & Teleoperation**: Run TurtleBot3 inside Gazebo multi-room house simulation.
2. **Autonomous Navigation (Nav2)**: Implement robust SLAM mapping and point-to-point waypoint navigation across rooms.
3. **Dynamic Replanning**: Handle unexpected obstacles and replan paths autonomously.
4. **Agentic AI Control**: Translate natural language commands into structured multi-step robotics actions with progress monitoring.
5. **Dashboard & Benchmarking**: Visualize robot telemetry and evaluate navigation performance metrics.

## Tech Stack
- **OS / Middleware**: Ubuntu 22.04 LTS (via Docker / WSL2), ROS 2 Humble
- **Simulation**: Gazebo Classic, TurtleBot3 Simulation Package
- **Navigation & Mapping**: Nav2, SLAM Toolbox
- **AI & Vision**: Python 3.10+, OpenCV, YOLO / Object Detection models, LLM / Agentic frameworks
- **UI / Dashboard**: Streamlit / Flask / Foxglove Studio
