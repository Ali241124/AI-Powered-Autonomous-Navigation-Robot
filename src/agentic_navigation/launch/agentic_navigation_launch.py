#!/usr/bin/env python3
"""
Launch file for the agentic navigation stack.
"""

from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument
from launch.substitutions import LaunchConfiguration
from launch_ros.actions import Node


def generate_launch_description():
    use_sim_time = LaunchConfiguration('use_sim_time')

    return LaunchDescription([
        DeclareLaunchArgument(
            'use_sim_time',
            default_value='true',
            description='Use simulation (Gazebo) clock if true'
        ),

        # Agentic Navigator Node
        Node(
            package='agentic_navigation',
            executable='agentic_navigator',
            name='agentic_navigator',
            output='screen',
            parameters=[{'use_sim_time': use_sim_time}],
        ),
    ])

