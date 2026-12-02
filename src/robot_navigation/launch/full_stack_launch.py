#!/usr/bin/env python3
"""
Master launch file - brings up the complete navigation stack:
- Gazebo simulation with TurtleBot3 in house world
- Nav2 navigation stack
- SLAM Toolbox for mapping
- Navigation Controller
- Agentic Navigator
"""

from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, IncludeLaunchDescription, OpaqueFunction
from launch.conditions import IfCondition
from launch.launch_description_sources import PythonLaunchDescriptionSource
from launch.substitutions import LaunchConfiguration, PathJoinSubstitution
from launch_ros.actions import Node
from launch_ros.substitutions import FindPackageShare
import os


def generate_launch_description():
    # Package paths
    robot_navigation_pkg = FindPackageShare('robot_navigation')
    nav2_bringup_pkg = FindPackageShare('nav2_bringup')
    turtlebot3_gazebo_pkg = FindPackageShare('turtlebot3_gazebo')
    slam_toolbox_pkg = FindPackageShare('slam_toolbox')

    # Launch arguments
    use_sim_time = LaunchConfiguration('use_sim_time')
    world_file = LaunchConfiguration('world')
    map_file = LaunchConfiguration('map')
    params_file = LaunchConfiguration('params_file')
    autostart = LaunchConfiguration('autostart')
    use_slam = LaunchConfiguration('use_slam')
    headless = LaunchConfiguration('headless')

    return LaunchDescription([
        DeclareLaunchArgument(
            'use_sim_time',
            default_value='true',
            description='Use simulation (Gazebo) clock if true'
        ),
        DeclareLaunchArgument(
            'world',
            default_value=PathJoinSubstitution([
                turtlebot3_gazebo_pkg, 'worlds', 'turtlebot3_house.world'
            ]),
            description='Gazebo world file'
        ),
        DeclareLaunchArgument(
            'map',
            default_value=PathJoinSubstitution([
                robot_navigation_pkg, 'config', 'map.yaml'
            ]),
            description='Full path to map file to load'
        ),
        DeclareLaunchArgument(
            'params_file',
            default_value=PathJoinSubstitution([
                robot_navigation_pkg, 'config', 'nav2_params.yaml'
            ]),
            description='Full path to the ROS2 parameters file to use'
        ),
        DeclareLaunchArgument(
            'autostart',
            default_value='true',
            description='Automatically startup the nav2 stack'
        ),
        DeclareLaunchArgument(
            'use_slam',
            default_value='true',
            description='Whether to run SLAM instead of using a pre-built map'
        ),
        DeclareLaunchArgument(
            'headless',
            default_value='false',
            description='Run Gazebo in headless mode'
        ),

        # Gazebo Simulation
        IncludeLaunchDescription(
            PythonLaunchDescriptionSource([
                PathJoinSubstitution([turtlebot3_gazebo_pkg, 'launch', 'turtlebot3_house.launch.py'])
            ]),
            launch_arguments={
                'world': world_file,
                'headless': headless,
            }.items()
        ),

        # SLAM Toolbox (if use_slam is true)
        IncludeLaunchDescription(
            PythonLaunchDescriptionSource([
                PathJoinSubstitution([slam_toolbox_pkg, 'launch', 'online_async_launch.py'])
            ]),
            launch_arguments={
                'use_sim_time': use_sim_time,
                'slam_params_file': PathJoinSubstitution([
                    robot_navigation_pkg, 'config', 'slam_params.yaml'
                ]),
            }.items(),
            condition=IfCondition(use_slam)
        ),

        # Nav2 Bringup
        IncludeLaunchDescription(
            PythonLaunchDescriptionSource([
                PathJoinSubstitution([nav2_bringup_pkg, 'launch', 'bringup_launch.py'])
            ]),
            launch_arguments={
                'map': map_file,
                'use_sim_time': use_sim_time,
                'params_file': params_file,
                'autostart': autostart,
            }.items(),
        ),

        # Navigation Controller
        Node(
            package='robot_navigation',
            executable='navigation_controller',
            name='navigation_controller',
            output='screen',
            parameters=[{'use_sim_time': use_sim_time}],
        ),

        # Agentic Navigator
        Node(
            package='agentic_navigation',
            executable='agentic_navigator',
            name='agentic_navigator',
            output='screen',
            parameters=[{'use_sim_time': use_sim_time}],
        ),
    ])

