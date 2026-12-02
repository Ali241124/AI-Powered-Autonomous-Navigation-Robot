#!/usr/bin/env python3
"""
Navigation Controller - Core navigation logic for the AI-powered autonomous robot.

This node provides:
- Room-to-room navigation via Nav2
- Waypoint following
- Navigation status publishing
- Dynamic obstacle recovery handling
"""

import rclpy
from rclpy.node import Node
from rclpy.action import ActionClient
from rclpy.callback_groups import ReentrantCallbackGroup
from rclpy.executors import MultiThreadedExecutor

from nav2_msgs.action import NavigateToPose, FollowWaypoints
from geometry_msgs.msg import PoseStamped, PoseWithCovarianceStamped
from std_msgs.msg import String
from robot_nav_msgs.msg import NavStatus
from robot_nav_msgs.srv import GoToRoom, NavigateToPose as NavigateToPoseSrv

import yaml
import os
from ament_index_python.packages import get_package_share_directory
import time
from threading import Lock


class NavigationController(Node):
    def __init__(self):
        super().__init__('navigation_controller')

        # Load room coordinates from config
        self.rooms = self._load_rooms_config()
        self.current_room = 'unknown'
        self.goal_room = 'unknown'
        self.status = 'IDLE'
        self.progress = 0.0
        self.collisions = 0
        self.path_length = 0.0
        self.task_id = ''
        self._lock = Lock()

        # Nav2 Action Clients
        self.nav_to_pose_client = ActionClient(
            self, NavigateToPose, 'navigate_to_pose', callback_group=ReentrantCallbackGroup())
        self.follow_waypoints_client = ActionClient(
            self, FollowWaypoints, 'follow_waypoints', callback_group=ReentrantCallbackGroup())

        # Service Servers
        self.go_to_room_srv = self.create_service(
            GoToRoom, 'go_to_room', self._go_to_room_callback)
        self.navigate_to_pose_srv = self.create_service(
            NavigateToPoseSrv, 'navigate_to_pose_srv', self._navigate_to_pose_callback)

        # Publishers
        self.nav_status_pub = self.create_publisher(NavStatus, 'nav_status', 10)
        self.initial_pose_pub = self.create_publisher(PoseWithCovarianceStamped, 'initialpose', 10)

        # Subscribers
        self.collision_sub = self.create_subscription(
            String, 'collision_detected', self._collision_callback, 10)

        # Timer for status publishing
        self.status_timer = self.create_timer(1.0, self._publish_status)

        # Initial pose flag
        self.initial_pose_set = False

        self.get_logger().info('Navigation Controller initialized')
        self.get_logger().info(f'Available rooms: {list(self.rooms.keys())}')

    def _load_rooms_config(self):
        """Load room coordinates from config file."""
        config_path = os.path.join(
            get_package_share_directory('robot_navigation'),
            'config',
            'rooms.yaml'
        )
        if os.path.exists(config_path):
            with open(config_path, 'r') as f:
                return yaml.safe_load(f) or {}
        return {}

    def _collision_callback(self, msg):
        """Handle collision detection."""
        with self._lock:
            self.collisions += 1
            self.get_logger().warn(f'Collision detected: {msg.data}')

    def _publish_status(self):
        """Publish navigation status periodically."""
        status_msg = NavStatus()
        status_msg.header.stamp = self.get_clock().now().to_msg()
        status_msg.header.frame_id = 'map'
        status_msg.current_room = self.current_room
        status_msg.goal_room = self.goal_room
        status_msg.status = self.status
        status_msg.progress = self.progress
        status_msg.collisions = self.collisions
        status_msg.path_length = self.path_length
        self.nav_status_pub.publish(status_msg)

    def _go_to_room_callback(self, request, response):
        """Service callback for room navigation."""
        room_name = request.room_name.lower()
        if room_name not in self.rooms:
            response.success = False
            response.message = f'Unknown room: {room_name}. Available: {list(self.rooms.keys())}'
            response.task_id = ''
            return response

        self.task_id = f'task_{int(time.time() * 1000)}'
        self.goal_room = room_name
        self.status = 'NAVIGATING'
        self.progress = 0.0

        # Get target pose
        target = self.rooms[room_name]
        pose = PoseStamped()
        pose.header.frame_id = 'map'
        pose.header.stamp = self.get_clock().now().to_msg()
        pose.pose.position.x = target['x']
        pose.pose.position.y = target['y']
        pose.pose.position.z = 0.0
        pose.pose.orientation.w = target.get('yaw', 1.0)

        # Send goal to Nav2
        future = self._send_navigation_goal(pose)
        future.add_done_callback(self._navigation_result_callback)

        response.success = True
        response.message = f'Navigation to {room_name} started'
        response.task_id = self.task_id
        return response

    def _navigate_to_pose_callback(self, request, response):
        """Service callback for pose navigation."""
        self.task_id = f'task_{int(time.time() * 1000)}'
        self.status = 'NAVIGATING'
        self.progress = 0.0

        future = self._send_navigation_goal(request.target_pose)
        future.add_done_callback(self._navigation_result_callback)

        response.success = True
        response.message = 'Navigation to pose started'
        return response

    def _send_navigation_goal(self, pose):
        """Send a navigation goal to Nav2."""
        goal_msg = NavigateToPose.Goal()
        goal_msg.pose = pose

        self.get_logger().info(f'Sending goal: x={pose.pose.position.x:.2f}, y={pose.pose.position.y:.2f}')

        # Wait for action server
        if not self.nav_to_pose_client.wait_for_server(timeout_sec=5.0):
            self.get_logger().error('Nav2 action server not available!')
            return None

        return self.nav_to_pose_client.send_goal_async(goal_msg)

    def _navigation_result_callback(self, future):
        """Handle navigation result."""
        goal_handle = future.result()
        if not goal_handle.accepted:
            self.get_logger().error('Goal rejected by Nav2')
            self._set_status('FAILED')
            return

        self.get_logger().info('Goal accepted, waiting for result...')
        result_future = goal_handle.get_result_async()
        result_future.add_done_callback(self._navigation_done_callback)

    def _navigation_done_callback(self, future):
        """Handle final navigation result."""
        result = future.result().result
        status = future.result().status

        if status == 4:  # SUCCEEDED
            self.get_logger().info('Navigation succeeded!')
            self.current_room = self.goal_room
            self._set_status('ARRIVED')
            self.progress = 1.0
        else:
            self.get_logger().error(f'Navigation failed with status: {status}')
            self._set_status('FAILED')

    def _set_status(self, status):
        """Thread-safe status update."""
        with self._lock:
            self.status = status

    def set_initial_pose(self, x, y, yaw=0.0):
        """Set the initial pose of the robot in the map."""
        pose = PoseWithCovarianceStamped()
        pose.header.frame_id = 'map'
        pose.header.stamp = self.get_clock().now().to_msg()
        pose.pose.pose.position.x = x
        pose.pose.pose.position.y = y
        pose.pose.pose.orientation.w = 1.0  # Simplified - should use quaternion from yaw
        self.initial_pose_pub.publish(pose)
        self.initial_pose_set = True
        self.get_logger().info(f'Initial pose set: x={x}, y={y}')


def main(args=None):
    rclpy.init(args=args)
    node = NavigationController()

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
