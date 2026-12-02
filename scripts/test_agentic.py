#!/usr/bin/env python3
"""
Test script for the agentic navigation system.
Tests natural language command processing.
"""

import rclpy
from rclpy.node import Node
from rclpy.executors import SingleThreadedExecutor
from std_msgs.msg import String
from robot_nav_msgs.msg import TaskState
import time


class AgenticTester(Node):
    def __init__(self):
        super().__init__('agentic_tester')
        self.cmd_pub = self.create_publisher(String, 'natural_language_command', 10)
        self.task_sub = self.create_subscription(
            TaskState, 'task_state', self._task_callback, 10)
        self.current_task = None

    def _task_callback(self, msg):
        self.current_task = msg
        self.get_logger().info(f'Task: {msg.description} | State: {msg.state} | Progress: {msg.progress:.1%} | Action: {msg.current_action}')

    def send_command(self, command: str):
        """Send a natural language command."""
        msg = String()
        msg.data = command
        self.cmd_pub.publish(msg)
        self.get_logger().info(f'Sent command: {command}')

    def wait_for_task_completion(self, timeout=120.0):
        """Wait for current task to complete."""
        start_time = time.time()
        while time.time() - start_time < timeout:
            rclpy.spin_once(self, timeout_sec=1.0)
            if self.current_task and self.current_task.state in ['COMPLETED', 'FAILED', 'CANCELLED']:
                self.get_logger().info(f'Task finished with state: {self.current_task.state}')
                return self.current_task.state == 'COMPLETED'
        self.get_logger().error('Task timeout')
        return False


def main(args=None):
    rclpy.init(args=args)
    tester = AgenticTester()

    try:
        # Give system time to start
        time.sleep(3)

        # Test commands
        commands = [
            "Go to the living room",
            "Navigate to the kitchen",
            "Go to the bedroom and then return to start",
            "Go to the bathroom",
        ]

        for cmd in commands:
            tester.get_logger().info(f'\n=== Testing command: "{cmd}" ===')
            tester.send_command(cmd)
            success = tester.wait_for_task_completion()
            if success:
                tester.get_logger().info('SUCCESS')
            else:
                tester.get_logger().error('FAILED')
            time.sleep(2)

    except KeyboardInterrupt:
        pass
    finally:
        tester.destroy_node()
        rclpy.shutdown()


if __name__ == '__main__':
    main()
