#!/usr/bin/env python3
"""
Navigation Dashboard - Web-based monitoring interface for the robot.

This runs a Flask server with Server-Sent Events (SSE) for real-time updates.
Can be extended with rosbridge for full ROS 2 web integration.
"""

import rclpy
from rclpy.node import Node
from rclpy.executors import MultiThreadedExecutor
from rclpy.callback_groups import ReentrantCallbackGroup

from robot_nav_msgs.msg import NavStatus, TaskState
from std_msgs.msg import String
from geometry_msgs.msg import PoseStamped

from flask import Flask, render_template_string, jsonify, Response, request
import json
import threading
import time
from threading import Lock


class DashboardNode(Node):
    def __init__(self, flask_app):
        super().__init__('navigation_dashboard')
        self.flask_app = flask_app
        self._lock = Lock()

        # Latest data
        self.nav_status = None
        self.task_state = None
        self.robot_pose = None

        # Subscribers
        self.nav_status_sub = self.create_subscription(
            NavStatus, 'nav_status', self._nav_status_callback, 10,
            callback_group=ReentrantCallbackGroup())
        self.task_state_sub = self.create_subscription(
            TaskState, 'task_state', self._task_state_callback, 10,
            callback_group=ReentrantCallbackGroup())
        self.pose_sub = self.create_subscription(
            PoseStamped, 'amcl_pose', self._pose_callback, 10,
            callback_group=ReentrantCallbackGroup())

        # Publisher for sending commands from web UI
        self.cmd_pub = self.create_publisher(String, 'natural_language_command', 10,
                                             callback_group=ReentrantCallbackGroup())

        self.get_logger().info('Dashboard node initialized')

    def _nav_status_callback(self, msg):
        with self._lock:
            self.nav_status = {
                'current_room': msg.current_room,
                'goal_room': msg.goal_room,
                'status': msg.status,
                'progress': msg.progress,
                'collisions': msg.collisions,
                'path_length': msg.path_length,
                'timestamp': msg.header.stamp.sec + msg.header.stamp.nanosec * 1e-9
            }

    def _task_state_callback(self, msg):
        with self._lock:
            self.task_state = {
                'task_id': msg.task_id,
                'description': msg.description,
                'state': msg.state,
                'current_action': msg.current_action,
                'progress': msg.progress,
                'sub_tasks': list(msg.sub_tasks),
                'timestamp': msg.header.stamp.sec + msg.header.stamp.nanosec * 1e-9
            }

    def _pose_callback(self, msg):
        with self._lock:
            self.robot_pose = {
                'x': msg.pose.position.x,
                'y': msg.pose.position.y,
                'z': msg.pose.position.z,
                'orientation': {
                    'x': msg.pose.orientation.x,
                    'y': msg.pose.orientation.y,
                    'z': msg.pose.orientation.z,
                    'w': msg.pose.orientation.w
                }
            }

    def get_latest_data(self):
        with self._lock:
            return {
                'nav_status': self.nav_status,
                'task_state': self.task_state,
                'robot_pose': self.robot_pose
            }

    def send_command(self, command: str):
        msg = String()
        msg.data = command
        self.cmd_pub.publish(msg)
        self.get_logger().info(f'Dashboard sent command: {command}')


def create_dashboard_app():
    """Create Flask application with dashboard routes."""
    app = Flask(__name__)
    ros_node = None

    # HTML Template
    DASHBOARD_HTML = '''
    <!DOCTYPE html>
    <html>
    <head>
        <title>AI Navigation Robot Dashboard</title>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; background: #f5f5f5; }
            .header { background: #2c3e50; color: white; padding: 1rem 2rem; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
            .header h1 { margin: 0; font-size: 1.5rem; }
            .container { max-width: 1200px; margin: 0 auto; padding: 1rem; }
            .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1rem; }
            .card { background: white; border-radius: 8px; padding: 1.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
            .card h2 { margin: 0 0 1rem 0; font-size: 1.1rem; color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 0.5rem; }
            .status { display: inline-block; padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.85rem; font-weight: 600; }
            .status-idle { background: #ecf0f1; color: #7f8c8d; }
            .status-navigating { background: #e8f4fd; color: #3498db; }
            .status-arrived { background: #e8f8f5; color: #27ae60; }
            .status-blocked { background: #fef5e7; color: #f39c12; }
            .status-recovering { background: #fadbd8; color: #e74c3c; }
            .status-failed { background: #fadbd8; color: #e74c3c; }
            .metric { display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid #ecf0f1; }
            .metric:last-child { border-bottom: none; }
            .metric-label { color: #7f8c8d; }
            .metric-value { font-weight: 600; color: #2c3e50; }
            .progress-bar { height: 8px; background: #ecf0f1; border-radius: 4px; overflow: hidden; margin: 0.5rem 0; }
            .progress-fill { height: 100%; background: #3498db; border-radius: 4px; transition: width 0.3s; }
            .command-input { display: flex; gap: 0.5rem; margin-top: 1rem; }
            .command-input input { flex: 1; padding: 0.75rem; border: 1px solid #ddd; border-radius: 4px; font-size: 1rem; }
            .command-input button { padding: 0.75rem 1.5rem; background: #3498db; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600; }
            .command-input button:hover { background: #2980b9; }
            .command-input button:disabled { background: #bdc3c7; cursor: not-allowed; }
            .log { background: #1e1e1e; color: #d4d4d4; padding: 1rem; border-radius: 4px; font-family: monospace; font-size: 0.85rem; max-height: 200px; overflow-y: auto; }
            .log-entry { margin: 0.25rem 0; }
            .log-time { color: #9cdcfe; }
            .log-info { color: #4ec9b0; }
            .log-warn { color: #dcdcaa; }
            .log-error { color: #f44747; }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>🤖 AI Navigation Robot Dashboard</h1>
        </div>
        <div class="container">
            <div class="grid">
                <div class="card">
                    <h2>Navigation Status</h2>
                    <div id="nav-status">Loading...</div>
                </div>
                <div class="card">
                    <h2>Current Task</h2>
                    <div id="task-status">Loading...</div>
                </div>
                <div class="card">
                    <h2>Robot Pose</h2>
                    <div id="robot-pose">Loading...</div>
                </div>
                <div class="card">
                    <h2>Send Command</h2>
                    <div class="command-input">
                        <input type="text" id="command-input" placeholder="e.g., Go to the kitchen" onkeypress="if(event.key==='Enter') sendCommand()">
                        <button onclick="sendCommand()" id="send-btn">Send</button>
                    </div>
                    <div style="margin-top: 1rem; font-size: 0.85rem; color: #7f8c8d;">
                        Examples: "Go to the living room", "Navigate to kitchen and then bedroom", "Return to start"
                    </div>
                </div>
            </div>
            <div class="card" style="margin-top: 1rem;">
                <h2>System Log</h2>
                <div id="log" class="log"></div>
            </div>
        </div>
        <script>
            let eventSource = null;
            const logEl = document.getElementById('log');

            function addLog(message, type = 'info') {
                const time = new Date().toLocaleTimeString();
                const entry = document.createElement('div');
                entry.className = 'log-entry';
                entry.innerHTML = `<span class="log-time">[${time}]</span> <span class="log-${type}">${message}</span>`;
                logEl.insertBefore(entry, logEl.firstChild);
                while (logEl.children.length > 100) logEl.removeChild(logEl.lastChild);
            }

            function updateUI(data) {
                // Navigation Status
                const ns = data.nav_status;
                if (ns) {
                    document.getElementById('nav-status').innerHTML = `
                        <div class="metric"><span class="metric-label">Current Room</span><span class="metric-value">${ns.current_room}</span></div>
                        <div class="metric"><span class="metric-label">Goal Room</span><span class="metric-value">${ns.goal_room}</span></div>
                        <div class="metric"><span class="metric-label">Status</span><span class="metric-value"><span class="status status-${ns.status.toLowerCase()}">${ns.status}</span></span></div>
                        <div class="metric"><span class="metric-label">Progress</span><span class="metric-value">${(ns.progress * 100).toFixed(1)}%</span></div>
                        <div class="progress-bar"><div class="progress-fill" style="width: ${(ns.progress * 100).toFixed(1)}%"></div></div>
                        <div class="metric"><span class="metric-label">Collisions</span><span class="metric-value">${ns.collisions}</span></div>
                        <div class="metric"><span class="metric-label">Path Length</span><span class="metric-value">${ns.path_length.toFixed(2)} m</span></div>
                    `;
                }

                // Task Status
                const ts = data.task_state;
                if (ts) {
                    document.getElementById('task-status').innerHTML = `
                        <div class="metric"><span class="metric-label">Task ID</span><span class="metric-value">${ts.task_id || 'N/A'}</span></div>
                        <div class="metric"><span class="metric-label">Description</span><span class="metric-value">${ts.description || 'N/A'}</span></div>
                        <div class="metric"><span class="metric-label">State</span><span class="metric-value"><span class="status status-${ts.state.toLowerCase()}">${ts.state}</span></span></div>
                        <div class="metric"><span class="metric-label">Current Action</span><span class="metric-value">${ts.current_action || 'N/A'}</span></div>
                        <div class="metric"><span class="metric-label">Progress</span><span class="metric-value">${(ts.progress * 100).toFixed(1)}%</span></div>
                        <div class="progress-bar"><div class="progress-fill" style="width: ${(ts.progress * 100).toFixed(1)}%"></div></div>
                        <div class="metric"><span class="metric-label">Sub-tasks</span><span class="metric-value">${ts.sub_tasks?.join(', ') || 'N/A'}</span></div>
                    `;
                }

                // Robot Pose
                const pose = data.robot_pose;
                if (pose) {
                    document.getElementById('robot-pose').innerHTML = `
                        <div class="metric"><span class="metric-label">X</span><span class="metric-value">${pose.x.toFixed(3)} m</span></div>
                        <div class="metric"><span class="metric-label">Y</span><span class="metric-value">${pose.y.toFixed(3)} m</span></div>
                        <div class="metric"><span class="metric-label">Z</span><span class="metric-value">${pose.z.toFixed(3)} m</span></div>
                        <div class="metric"><span class="metric-label">Orientation (w)</span><span class="metric-value">${pose.orientation.w.toFixed(3)}</span></div>
                    `;
                }
            }

            function connectSSE() {
                if (eventSource) eventSource.close();
                eventSource = new EventSource('/events');
                eventSource.onmessage = function(e) {
                    const data = JSON.parse(e.data);
                    updateUI(data);
                };
                eventSource.onerror = function() {
                    addLog('Connection lost, reconnecting...', 'warn');
                    setTimeout(connectSSE, 3000);
                };
                addLog('Connected to dashboard stream', 'info');
            }

            function sendCommand() {
                const input = document.getElementById('command-input');
                const btn = document.getElementById('send-btn');
                const command = input.value.trim();
                if (!command) return;

                btn.disabled = true;
                btn.textContent = 'Sending...';

                fetch('/command', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({command: command})
                })
                .then(res => res.json())
                .then(data => {
                    if (data.success) {
                        addLog(`Command sent: "${command}"`, 'info');
                        input.value = '';
                    } else {
                        addLog(`Failed: ${data.error}`, 'error');
                    }
                })
                .catch(err => {
                    addLog(`Error: ${err}`, 'error');
                })
                .finally(() => {
                    btn.disabled = false;
                    btn.textContent = 'Send';
                });
            }

            // Initialize
            connectSSE();
        </script>
    </body>
    </html>
    '''

    @app.route('/')
    def index():
        return render_template_string(DASHBOARD_HTML)

    @app.route('/api/status')
    def api_status():
        if ros_node:
            return jsonify(ros_node.get_latest_data())
        return jsonify({'error': 'ROS node not ready'})

    @app.route('/events')
    def events():
        def generate():
            while True:
                if ros_node:
                    data = ros_node.get_latest_data()
                    yield f"data: {json.dumps(data)}\n\n"
                time.sleep(0.5)
        return Response(generate(), mimetype='text/event-stream')

    @app.route('/command', methods=['POST'])
    def command():
        data = request.get_json()
        if not data or 'command' not in data:
            return jsonify({'success': False, 'error': 'No command provided'}), 400

        if ros_node:
            ros_node.send_command(data['command'])
            return jsonify({'success': True})
        return jsonify({'success': False, 'error': 'ROS node not ready'}), 503

    return app, ros_node


def main(args=None):
    rclpy.init(args=args)

    # Create Flask app
    app, _ = create_dashboard_app()

    # Create ROS node
    ros_node = DashboardNode(app)

    # Replace the placeholder
    import src.dashboard.navigation_dashboard.dashboard_server as ds
    ds.ros_node = ros_node

    # Run Flask in separate thread
    def run_flask():
        app.run(host='0.0.0.0', port=8080, debug=False, use_reloader=False)

    flask_thread = threading.Thread(target=run_flask, daemon=True)
    flask_thread.start()

    # Spin ROS node
    executor = MultiThreadedExecutor()
    executor.add_node(ros_node)

    try:
        executor.spin()
    except KeyboardInterrupt:
        pass
    finally:
        ros_node.destroy_node()
        rclpy.shutdown()


if __name__ == '__main__':
    main()
