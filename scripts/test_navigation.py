#!/usr/bin/env python3
"""
Test script for the navigation system.
Can be run inside the Docker container to verify navigation functionality.
"""

import rclpy
from rclpy.node import Node
from rclpy.executors import SingleThreadedExecutor
from robot_nav_msgs.srv import GoToRoom
from robot_nav_msgs.msg import NavStatus
import time
import sys


class NavigationTester(Node):
    def __init__(self):
        super().__init__('navigation_tester')
        self.client = self.create_client(GoToRoom, 'go_to_room')
        self.status_sub = self.create_subscription(
            NavStatus, 'nav_status', self._status_callback, 10)
        self.nav_status = None

        # Wait for service
        self.get_logger().info('Waiting for go_to_room service...')
        while not self.client.wait_for_service(timeout_sec=2.0):
            self.get_logger().info('Service not available, waiting...')

    def _status_callback(self, msg):
        self.nav_status = msg

    def test_navigation(self, room_name):
        """Test navigation to a room."""
        self.get_logger().info(f'Testing navigation to {room_name}')
        request = GoToRoom.Request()
        request.room_name = room_name

        future = self.client.call_async(request)
        rclpy.spin_until_future_complete(self, future)

        response = future.result()
        if response.success:
            self.get_logger().info(f'Navigation started: {response.message}')
            self.get_logger().info(f'Task ID: {response.task_id}')
            return response.task_id
        else:
            self.get_logger().error(f'Navigation failed: {response.message}')
            return None

    def wait_for_completion(self, timeout=60.0):
        """Wait for navigation to complete."""
        start_time = time.time()
        while time.time() - start_time < timeout:
            rclpy.spin_once(self, timeout_sec=1.0)
            if self.nav_status and self.nav_status.status in ['ARRIVED', 'FAILED']:
                self.get_logger().info(f'Navigation {self.nav_status.status}')
                return self.nav_status.status == 'ARRIVED'
        self.get_logger().error('Navigation timeout')
        return False


def main(args=None):
    rclpy.init(args=args)
    tester = NavigationTester()

    try:
        # Test rooms
        rooms = ['living_room', 'kitchen', 'bedroom']
        for room in rooms:
            tester.get_logger().info(f'\n=== Testing navigation to {room} ===')
            task_id = tester.test_navigation(room)
            if task_id:
                success = tester.wait_for_completion()
                if success:
                    tester.get_logger().info(f'SUCCESS: Reached {room}')
                else:
                    tester.get_logger().error(f'FAILED: Could not reach {room}')
            time.sleep(2)

    except KeyboardInterrupt:
        pass
    finally:
        tester.destroy_node()
        rclpy.shutdown()


if __name__ == '__main__':
    main()
