#!/usr/bin/env python3
import os
import sys

# Source ROS 2 environment
os.environ['ROS_DISTRO'] = 'humble'
os.environ['AMENT_PREFIX_PATH'] = '/opt/ros/humble:' + os.environ.get('AMENT_PREFIX_PATH', '')
os.environ['CMAKE_PREFIX_PATH'] = '/opt/ros/humble:' + os.environ.get('CMAKE_PREFIX_PATH', '')
os.environ['COLCON_PREFIX_PATH'] = '/opt/ros/humble:' + os.environ.get('COLCON_PREFIX_PATH', '')
os.environ['PATH'] = '/opt/ros/humble/bin:' + os.environ.get('PATH', '')
os.environ['PYTHONPATH'] = '/opt/ros/humble/local/lib/python3.10/dist-packages:/opt/ros/humble/lib/python3.10/site-packages:' + os.environ.get('PYTHONPATH', '')
os.environ['LD_LIBRARY_PATH'] = '/opt/ros/humble/lib:' + os.environ.get('LD_LIBRARY_PATH', '')
os.environ['PKG_CONFIG_PATH'] = '/opt/ros/humble/lib/pkgconfig:' + os.environ.get('PKG_CONFIG_PATH', '')

# Add workspace packages
os.environ['AMENT_PREFIX_PATH'] = '/ros2_ws/install/robot_navigation:/ros2_ws/install/agentic_navigation:/ros2_ws/install/navigation_dashboard:/ros2_ws/install/robot_nav_msgs:' + os.environ.get('AMENT_PREFIX_PATH', '')
os.environ['CMAKE_PREFIX_PATH'] = '/ros2_ws/install/robot_navigation:/ros2_ws/install/agentic_navigation:/ros2_ws/install/navigation_dashboard:/ros2_ws/install/robot_nav_msgs:' + os.environ.get('CMAKE_PREFIX_PATH', '')
os.environ['COLCON_PREFIX_PATH'] = '/ros2_ws/install/robot_navigation:/ros2_ws/install/agentic_navigation:/ros2_ws/install/navigation_dashboard:/ros2_ws/install/robot_nav_msgs:' + os.environ.get('COLCON_PREFIX_PATH', '')
os.environ['PYTHONPATH'] = '/ros2_ws/install/robot_navigation/local/lib/python3.10/dist-packages:/ros2_ws/install/agentic_navigation/local/lib/python3.10/dist-packages:/ros2_ws/install/navigation_dashboard/local/lib/python3.10/dist-packages:/ros2_ws/install/robot_nav_msgs/local/lib/python3.10/dist-packages:' + os.environ.get('PYTHONPATH', '')

sys.path.insert(0, '/ros2_ws/install/robot_navigation/local/lib/python3.10/dist-packages')
sys.path.insert(0, '/opt/ros/humble/local/lib/python3.10/dist-packages')
sys.path.insert(0, '/opt/ros/humble/lib/python3.10/site-packages')

from robot_navigation.navigation_controller import main

if __name__ == '__main__':
    main()