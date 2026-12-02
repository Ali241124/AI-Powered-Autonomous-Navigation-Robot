#!/usr/bin/env python3
"""
Agentic Navigator - AI-powered navigation decision making.

This node:
1. Interprets natural language commands
2. Breaks complex tasks into navigation sub-tasks
3. Monitors navigation progress via NavStatus
4. Handles failures and replanning
5. Publishes high-level task state
"""

import rclpy
from rclpy.node import Node
from rclpy.callback_groups import ReentrantCallbackGroup
from rclpy.executors import MultiThreadedExecutor

from robot_nav_msgs.msg import NavStatus, TaskState
from robot_nav_msgs.srv import GoToRoom
from std_msgs.msg import String
import json
import re
import time
from threading import Lock
from enum import Enum
from typing import List, Dict, Optional


class TaskStatus(Enum):
    PENDING = "PENDING"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"


class NavigationState(Enum):
    IDLE = "IDLE"
    NAVIGATING = "NAVIGATING"
    ARRIVED = "ARRIVED"
    BLOCKED = "BLOCKED"
    RECOVERING = "RECOVERING"
    FAILED = "FAILED"


class AgenticNavigator(Node):
    def __init__(self):
        super().__init__('agentic_navigator')

        self._lock = Lock()
        self.current_task_id = ''
        self.current_task_description = ''
        self.task_status = TaskStatus.PENDING
        self.task_progress = 0.0
        self.current_action = ''
        self.sub_tasks: List[str] = []
        self.current_sub_task_idx = 0

        # Navigation state tracking
        self.nav_status = None
        self.nav_state = NavigationState.IDLE

        # Service client for navigation controller
        self.go_to_room_client = self.create_client(
            GoToRoom, 'go_to_room', callback_group=ReentrantCallbackGroup())

        # Wait for service
        self.go_to_room_client.wait_for_service(timeout_sec=10.0)

        # Publishers
        self.task_state_pub = self.create_publisher(TaskState, 'task_state', 10)
        self.voice_command_pub = self.create_publisher(String, 'voice_commands', 10)

        # Subscribers
        self.nav_status_sub = self.create_subscription(
            NavStatus, 'nav_status', self._nav_status_callback, 10)
        self.natural_language_sub = self.create_subscription(
            String, 'natural_language_command', self._natural_language_callback, 10)

        # Timer for task state publishing and monitoring
        self.task_timer = self.create_timer(1.0, self._task_monitor_callback)

        self.get_logger().info('Agentic Navigator initialized')

    def _nav_status_callback(self, msg: NavStatus):
        """Track navigation status from NavigationController."""
        with self._lock:
            self.nav_status = msg
            self.nav_state = NavigationState(msg.status)

    def _natural_language_callback(self, msg: String):
        """Process natural language commands."""
        command = msg.data.strip()
        self.get_logger().info(f'Received natural language command: {command}')
        self._process_command(command)

    def _process_command(self, command: str):
        """Parse and execute natural language command."""
        command_lower = command.lower()

        # Simple room navigation
        if 'go to' in command_lower or 'navigate to' in command_lower or 'move to' in command_lower:
            room = self._extract_room(command_lower)
            if room:
                self._execute_navigation_task(f"Navigate to {room}", [room])
                return

        # Multi-room tasks
        if 'and then' in command_lower or 'then' in command_lower:
            rooms = self._extract_multiple_rooms(command_lower)
            if rooms:
                desc = f"Navigate through: {' -> '.join(rooms)}"
                self._execute_navigation_task(desc, rooms)
                return

        # Return to start
        if 'return' in command_lower or 'go back' in command_lower or 'start' in command_lower:
            self._execute_navigation_task("Return to start position", ['start_position'])
            return

        # Complex task with constraints
        if 'avoid' in command_lower or 'inspect' in command_lower:
            self._execute_complex_task(command_lower)
            return

        # Unknown command
        self.get_logger().warn(f'Could not parse command: {command}')

    def _extract_room(self, command: str) -> Optional[str]:
        """Extract room name from command."""
        rooms = ['living room', 'kitchen', 'bedroom', 'bathroom', 'hallway', 'start position']
        for room in rooms:
            if room in command:
                return room.replace(' ', '_')
        return None

    def _extract_multiple_rooms(self, command: str) -> List[str]:
        """Extract multiple room names from command."""
        rooms = ['living room', 'kitchen', 'bedroom', 'bathroom', 'hallway', 'start position']
        found_rooms = []
        for room in rooms:
            if room in command:
                found_rooms.append(room.replace(' ', '_'))
        return found_rooms

    def _execute_navigation_task(self, description: str, rooms: List[str]):
        """Execute a navigation task with multiple waypoints."""
        with self._lock:
            self.current_task_id = f'task_{int(time.time() * 1000)}'
            self.current_task_description = description
            self.task_status = TaskStatus.IN_PROGRESS
            self.task_progress = 0.0
            self.sub_tasks = rooms
            self.current_sub_task_idx = 0
            self.current_action = f"Navigate to {rooms[0]}"

        # Start first navigation
        self._navigate_to_next_room()

    def _execute_complex_task(self, command: str):
        """Execute complex tasks with constraints (avoid, inspect, etc.)."""
        # For now, parse basic constraints
        avoid_rooms = []
        if 'avoid' in command:
            # Extract rooms to avoid
            rooms = ['living room', 'kitchen', 'bedroom', 'bathroom', 'hallway']
            for room in rooms:
                if f'avoid {room}' in command or f'avoid the {room}' in command:
                    avoid_rooms.append(room.replace(' ', '_'))

        # Default to simple navigation if no clear pattern
        room = self._extract_room(command)
        if room and room not in avoid_rooms:
            self._execute_navigation_task(f"Navigate to {room} (avoiding {avoid_rooms})", [room])
        else:
            self.get_logger().warn(f'Complex task not fully supported yet: {command}')

    def _navigate_to_next_room(self):
        """Send goal to navigation controller for next room."""
        if self.current_sub_task_idx >= len(self.sub_tasks):
            self._complete_task()
            return

        room = self.sub_tasks[self.current_sub_task_idx]
        with self._lock:
            self.current_action = f"Navigate to {room}"

        request = GoToRoom.Request()
        request.room_name = room

        future = self.go_to_room_client.call_async(request)
        future.add_done_callback(self._navigation_response_callback)

    def _navigation_response_callback(self, future):
        """Handle response from navigation controller."""
        try:
            response = future.result()
            if not response.success:
                self.get_logger().error(f'Navigation to {self.sub_tasks[self.current_sub_task_idx]} failed: {response.message}')
                self._handle_navigation_failure(response.message)
            else:
                self.get_logger().info(f'Navigation to {self.sub_tasks[self.current_sub_task_idx]} started')
        except Exception as e:
            self.get_logger().error(f'Navigation service call failed: {e}')
            self._handle_navigation_failure(str(e))

    def _handle_navigation_failure(self, error_msg: str):
        """Handle navigation failure - attempt recovery or mark task failed."""
        with self._lock:
            if self.nav_state == NavigationState.BLOCKED:
                self.current_action = "Recovering from obstacle..."
                # Recovery is handled by Nav2 behaviors
                return
            self.task_status = TaskStatus.FAILED
            self.current_action = f"Failed: {error_msg}"

    def _complete_task(self):
        """Mark current task as completed."""
        with self._lock:
            self.task_status = TaskStatus.COMPLETED
            self.task_progress = 1.0
            self.current_action = "Task completed"
            self.get_logger().info(f'Task {self.current_task_id} completed successfully')

    def _task_monitor_callback(self):
        """Monitor task progress and publish state."""
        with self._lock:
            # Update progress based on navigation status
            if self.nav_status and self.task_status == TaskStatus.IN_PROGRESS:
                if self.nav_state == NavigationState.NAVIGATING:
                    self.task_progress = self.nav_status.progress * (1.0 / len(self.sub_tasks)) + \
                        (self.current_sub_task_idx / len(self.sub_tasks))
                elif self.nav_state == NavigationState.ARRIVED:
                    self.current_sub_task_idx += 1
                    if self.current_sub_task_idx < len(self.sub_tasks):
                        self._navigate_to_next_room()
                    else:
                        self._complete_task()
                elif self.nav_state == NavigationState.FAILED:
                    self._handle_navigation_failure("Navigation failed")

            # Publish task state
            self._publish_task_state()

    def _publish_task_state(self):
        """Publish current task state."""
        msg = TaskState()
        msg.header.stamp = self.get_clock().now().to_msg()
        msg.header.frame_id = 'map'
        msg.task_id = self.current_task_id
        msg.description = self.current_task_description
        msg.state = self.task_status.value
        msg.current_action = self.current_action
        msg.progress = self.task_progress
        msg.sub_tasks = self.sub_tasks
        self.task_state_pub.publish(msg)


def main(args=None):
    rclpy.init(args=args)
    node = AgenticNavigator()

    try:
        executor = MultiThreadedExecutor()
        executor.add_node(node)
        executor.spin()
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()


if __name__ == '__main__':
    main()
