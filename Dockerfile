FROM osrf/ros:humble-desktop-full

# Install essential tools and TurtleBot3 simulation packages
RUN apt-get update && apt-get install -y \
    ros-humble-turtlebot3* \
    ros-humble-navigation2 \
    ros-humble-nav2-bringup \
    ros-humble-slam-toolbox \
    python3-colcon-common-extensions \
    python3-pip \
    python3-flask \
    python3-flask-cors \
    git \
    nano \
    && rm -rf /var/lib/apt/lists/*

# Set environment variables
ENV ROS_DISTRO=humble
ENV TURTLEBOT3_MODEL=waffle

WORKDIR /ros2_ws

# Setup workspace
RUN mkdir -p /ros2_ws/src

# Copy entrypoint
COPY src/entrypoint.sh /ros2_ws/entrypoint.sh
RUN chmod +x /ros2_ws/entrypoint.sh

SHELL ["/bin/bash", "-c"]

ENTRYPOINT ["/ros2_ws/entrypoint.sh"]
CMD ["bash"]
