#!/usr/bin/env python3
"""
Dashboard Server - Web-based monitoring and control interface for the navigation robot.

This Flask + SSE server provides:
- Real-time robot status updates via Server-Sent Events
- REST API for sending navigation commands
- Web UI for monitoring and controlling the robot
"""

import rclpy
from rclpy.node import Node
from rclpy.executors import MultiThreadedExecutor
from robot_nav_msgs.msg import NavStatus, TaskState
from robot_nav_msgs.srv import GoToRoom
from std_msgs.msg import String
import json
import threading
import time
from flask import Flask, render_template_string, request, jsonify, Response
from flask_cors import CORS

# Flask app
app = Flask(__name__)
CORS(app)

# Global state
robot_status = {
    'current_room': 'unknown',
    'goal_room': 'unknown',
    'status': 'IDLE',
    'progress': 0.0,
    'collisions': 0,
    'path_length': 0.0,
    'task_id': '',
    'task_description': '',
    'task_state': 'PENDING',
    'current_action': '',
    'task_progress': 0.0,
    'sub_tasks': [],
    'last_update': time.time()
}

sse_clients = []

# ROS 2 Node for dashboard
class DashboardNode(Node):
    def __init__(self):
        super().__init__('dashboard_server')

        # Subscribers
        self.nav_status_sub = self.create_subscription(
            NavStatus, 'nav_status', self.nav_status_callback, 10)
        self.task_state_sub = self.create_subscription(
            TaskState, 'task_state', self.task_state_callback, 10)

        # Service client
        self.go_to_room_client = self.create_client(GoToRoom, 'go_to_room')

        # Publisher for natural language commands
        self.nl_command_pub = self.create_publisher(String, 'natural_language_command', 10)

        self.get_logger().info('Dashboard Server node initialized')

    def nav_status_callback(self, msg: NavStatus):
        global robot_status
        robot_status['current_room'] = msg.current_room
        robot_status['goal_room'] = msg.goal_room
        robot_status['status'] = msg.status
        robot_status['progress'] = msg.progress
        robot_status['collisions'] = msg.collisions
        robot_status['path_length'] = msg.path_length
        robot_status['last_update'] = time.time()
        self._broadcast_update()

    def task_state_callback(self, msg: TaskState):
        global robot_status
        robot_status['task_id'] = msg.task_id
        robot_status['task_description'] = msg.description
        robot_status['task_state'] = msg.state
        robot_status['current_action'] = msg.current_action
        robot_status['task_progress'] = msg.progress
        robot_status['sub_tasks'] = list(msg.sub_tasks)
        robot_status['last_update'] = time.time()
        self._broadcast_update()

    def _broadcast_update(self):
        """Broadcast status update to all SSE clients."""
        data = json.dumps(robot_status)
        for client_queue in sse_clients[:]:
            try:
                client_queue.put(data)
            except:
                sse_clients.remove(client_queue)

    def send_navigation_command(self, room_name: str):
        """Send a navigation command to the robot."""
        if not self.go_to_room_client.wait_for_service(timeout_sec=5.0):
            return False, "Navigation service not available"

        request = GoToRoom.Request()
        request.room_name = room_name
        future = self.go_to_room_client.call_async(request)
        rclpy.spin_until_future_complete(self, future, timeout_sec=2.0)

        if future.done():
            response = future.result()
            return response.success, response.message
        return False, "Service call timeout"

    def send_natural_language_command(self, command: str):
        """Send a natural language command to the agentic navigator."""
        msg = String()
        msg.data = command
        self.nl_command_pub.publish(msg)
        return True, "Command sent"


# Web UI Template
DASHBOARD_HTML = """
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Robot Navigation Dashboard</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #f5f5f5; min-height: 100vh; }
        .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
        header { background: #2c3e50; color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
        header h1 { font-size: 1.8rem; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; }
        .card { background: white; border-radius: 8px; padding: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .card h2 { color: #2c3e50; margin-bottom: 15px; font-size: 1.2rem; border-bottom: 2px solid #3498db; padding-bottom: 10px; }
        .status-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 15px; }
        .status-item { background: #ecf0f1; padding: 15px; border-radius: 6px; }
        .status-label { font-size: 0.8rem; color: #7f8c8d; text-transform: uppercase; }
        .status-value { font-size: 1.3rem; font-weight: bold; color: #2c3e50; }
        .status-value.navigating { color: #e67e22; }
        .status-value.arrived { color: #27ae60; }
        .status-value.failed { color: #e74c3c; }
        .status-value.idle { color: #3498db; }
        .progress-bar { height: 8px; background: #ecf0f1; border-radius: 4px; overflow: hidden; margin-top: 10px; }
        .progress-fill { height: 100%; background: linear-gradient(90deg, #3498db, #2980b9); transition: width 0.3s; }
        .btn { padding: 10px 20px; border: none; border-radius: 4px; cursor: pointer; font-size: 0.9rem; font-weight: 600; transition: all 0.2s; margin: 5px; }
        .btn-primary { background: #3498db; color: white; }
        .btn-primary:hover { background: #2980b9; }
        .btn-success { background: #27ae60; color: white; }
        .btn-success:hover { background: #229954; }
        .btn-danger { background: #e74c3c; color: white; }
        .btn-danger:hover { background: #c0392b; }
        .btn-secondary { background: #95a5a6; color: white; }
        .btn-secondary:hover { background: #7f8c8d; }
        .room-buttons { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
        .command-input { display: flex; gap: 10px; margin-top: 15px; }
        .command-input input { flex: 1; padding: 10px; border: 1px solid #ddd; border-radius: 4px; font-size: 1rem; }
        .command-input button { padding: 10px 20px; }
        .log-area { background: #1e1e1e; color: #d4d4d4; padding: 15px; border-radius: 6px; font-family: monospace; font-size: 0.85rem; max-height: 200px; overflow-y: auto; }
        .log-entry { padding: 3px 0; border-bottom: 1px solid #333; }
        .log-entry.info { color: #4ec9b0; }
        .log-entry.warn { color: #dcdcaa; }
        .log-entry.error { color: #f44747; }
        .connected { color: #27ae60; }
        .disconnected { color: #e74c3c; }
        .sub-task { padding: 8px 12px; background: #ecf0f1; margin: 5px 0; border-radius: 4px; display: flex; justify-content: space-between; }
        .sub-task.active { background: #3498db; color: white; }
        .sub-task.completed { background: #27ae60; color: white; }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <h1>🤖 Robot Navigation Dashboard</h1>
            <div>Real-time monitoring and control for AI-powered autonomous navigation</div>
        </header>

        <div class="grid">
            <!-- Navigation Status -->
            <div class="card">
                <h2>🧭 Navigation Status</h2>
                <div class="status-grid">
                    <div class="status-item">
                        <div class="status-label">Current Room</div>
                        <div class="status-value" id="current-room">Unknown</div>
                    </div>
                    <div class="status-item">
                        <div class="status-label">Goal Room</div>
                        <div class="status-value" id="goal-room">Unknown</div>
                    </div>
                    <div class="status-item">
                        <div class="status-label">Status</div>
                        <div class="status-value idle" id="nav-status">IDLE</div>
                    </div>
                    <div class="status-item">
                        <div class="status-label">Progress</div>
                        <div class="status-value" id="nav-progress">0%</div>
                    </div>
                    <div class="status-item">
                        <div class="status-label">Collisions</div>
                        <div class="status-value" id="collisions">0</div>
                    </div>
                    <div class="status-item">
                        <div class="status-label">Path Length</div>
                        <div class="status-value" id="path-length">0.0 m</div>
                    </div>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" id="progress-bar" style="width: 0%"></div>
                </div>
            </div>

            <!-- Task Status -->
            <div class="card">
                <h2>📋 Task Status</h2>
                <div class="status-grid">
                    <div class="status-item" style="grid-column: 1 / -1;">
                        <div class="status-label">Task ID</div>
                        <div class="status-value" id="task-id">None</div>
                    </div>
                    <div class="status-item" style="grid-column: 1 / -1;">
                        <div class="status-label">Description</div>
                        <div class="status-value" id="task-desc">No active task</div>
                    </div>
                    <div class="status-item">
                        <div class="status-label">State</div>
                        <div class="status-value" id="task-state">PENDING</div>
                    </div>
                    <div class="status-item">
                        <div class="status-label">Progress</div>
                        <div class="status-value" id="task-progress">0%</div>
                    </div>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" id="task-progress-bar" style="width: 0%"></div>
                </div>
                <div style="margin-top: 15px;">
                    <div class="status-label">Current Action</div>
                    <div class="status-value" id="current-action" style="font-size: 1rem;">Idle</div>
                </div>
                <div style="margin-top: 15px;">
                    <div class="status-label">Sub-tasks</div>
                    <div id="sub-tasks">No sub-tasks</div>
                </div>
            </div>

            <!-- Control Panel -->
            <div class="card">
                <h2>🎮 Control Panel</h2>
                <div style="margin-bottom: 15px;">
                    <div class="status-label">Quick Navigation</div>
                    <div class="room-buttons" id="room-buttons"></div>
                </div>
                <div class="command-input">
                    <input type="text" id="nl-command" placeholder="Enter natural language command (e.g., 'go to kitchen then bedroom')" />
                    <button class="btn btn-primary" onclick="sendNLCommand()">Send</button>
                </div>
                <div style="margin-top: 15px;">
                    <button class="btn btn-secondary" onclick="sendNLCommand('return to start position')">Return to Start</button>
                    <button class="btn btn-danger" onclick="sendNLCommand('cancel')">Cancel Task</button>
                </div>
            </div>

            <!-- Connection Status & Logs -->
            <div class="card">
                <h2>📡 Connection & Logs</h2>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                    <div class="status-label">SSE Connection</div>
                    <div id="connection-status" class="disconnected">Disconnected</div>
                </div>
                <div class="log-area" id="log-area"></div>
            </div>
        </div>
    </div>

    <script>
        // Room definitions
        const rooms = [
            { name: 'living_room', label: 'Living Room' },
            { name: 'kitchen', label: 'Kitchen' },
            { name: 'bedroom', label: 'Bedroom' },
            { name: 'bathroom', label: 'Bathroom' },
            { name: 'hallway', label: 'Hallway' },
            { name: 'start_position', label: 'Start Position' }
        ];

        // Initialize room buttons
        const roomButtons = document.getElementById('room-buttons');
        rooms.forEach(room => {
            const btn = document.createElement('button');
            btn.className = 'btn btn-primary';
            btn.textContent = room.label;
            btn.onclick = () => sendNavigationCommand(room.name);
            roomButtons.appendChild(btn);
        });

        // SSE Connection
        let eventSource = null;
        function connectSSE() {
            eventSource = new EventSource('/events');
            eventSource.onopen = () => {
                document.getElementById('connection-status').textContent = 'Connected';
                document.getElementById('connection-status').className = 'connected';
            };
            eventSource.onmessage = (event) => {
                const data = JSON.parse(event.data);
                updateUI(data);
            };
            eventSource.onerror = () => {
                document.getElementById('connection-status').textContent = 'Disconnected';
                document.getElementById('connection-status').className = 'disconnected';
                setTimeout(connectSSE, 5000);
            };
        }

        function updateUI(data) {
            // Navigation status
            document.getElementById('current-room').textContent = data.current_room.replace('_', ' ');
            document.getElementById('goal-room').textContent = data.goal_room.replace('_', ' ');
            const navStatusEl = document.getElementById('nav-status');
            navStatusEl.textContent = data.status;
            navStatusEl.className = 'status-value ' + data.status.toLowerCase();
            document.getElementById('nav-progress').textContent = Math.round(data.progress * 100) + '%';
            document.getElementById('progress-bar').style.width = (data.progress * 100) + '%';
            document.getElementById('collisions').textContent = data.collisions;
            document.getElementById('path-length').textContent = data.path_length.toFixed(1) + ' m';

            // Task status
            document.getElementById('task-id').textContent = data.task_id || 'None';
            document.getElementById('task-desc').textContent = data.task_description || 'No active task';
            document.getElementById('task-state').textContent = data.task_state;
            document.getElementById('task-progress').textContent = Math.round(data.task_progress * 100) + '%';
            document.getElementById('task-progress-bar').style.width = (data.task_progress * 100) + '%';
            document.getElementById('current-action').textContent = data.current_action || 'Idle';

            // Sub-tasks
            const subTasksEl = document.getElementById('sub-tasks');
            if (data.sub_tasks && data.sub_tasks.length > 0) {
                subTasksEl.innerHTML = '';
                data.sub_tasks.forEach((task, idx) => {
                    const div = document.createElement('div');
                    div.className = 'sub-task';
                    if (idx < Math.floor(data.task_progress * data.sub_tasks.length)) {
                        div.classList.add('completed');
                    } else if (idx === Math.floor(data.task_progress * data.sub_tasks.length)) {
                        div.classList.add('active');
                    }
                    div.innerHTML = `<span>${task.replace('_', ' ')}</span>`;
                    subTasksEl.appendChild(div);
                });
            } else {
                subTasksEl.innerHTML = 'No sub-tasks';
            }
        }

        function sendNavigationCommand(room) {
            fetch('/api/navigate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ room: room })
            })
            .then(r => r.json())
            .then(data => {
                log(data.success ? 'info' : 'error', data.message);
            })
            .catch(e => log('error', 'Error: ' + e.message));
        }

        function sendNLCommand(command) {
            const input = document.getElementById('nl-command');
            const cmd = command || input.value.trim();
            if (!cmd) return;
            if (!command) input.value = '';

            fetch('/api/command', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ command: cmd })
            })
            .then(r => r.json())
            .then(data => {
                log(data.success ? 'info' : 'error', data.message);
            })
            .catch(e => log('error', 'Error: ' + e.message));
        }

        function log(type, message) {
            const logArea = document.getElementById('log-area');
            const entry = document.createElement('div');
            entry.className = 'log-entry ' + type;
            const time = new Date().toLocaleTimeString();
            entry.textContent = `[${time}] ${message}`;
            logArea.insertBefore(entry, logArea.firstChild);
            if (logArea.children.length > 50) logArea.lastChild.remove();
        }

        // Initialize
        connectSSE();
        log('info', 'Dashboard initialized. Connecting to robot...');
    </script>
</body>
</html>
"""


# Flask routes
@app.route('/')
def index():
    return render_template_string(DASHBOARD_HTML)


@app.route('/events')
def events():
    """SSE endpoint for real-time updates."""
    def generate():
        import queue
        q = queue.Queue()
        sse_clients.append(q)
        try:
            # Send initial state
            yield f"data: {json.dumps(robot_status)}\n\n"
            while True:
                data = q.get()
                yield f"data: {data}\n\n"
        except GeneratorExit:
            pass
        finally:
            if q in sse_clients:
                sse_clients.remove(q)
    return Response(generate(), mimetype='text/event-stream')


@app.route('/api/status')
def api_status():
    return jsonify(robot_status)


@app.route('/api/navigate', methods=['POST'])
def api_navigate():
    data = request.get_json()
    room = data.get('room', '')
    if not room:
        return jsonify({'success': False, 'message': 'Room name required'}), 400

    success, msg = ros_node.send_navigation_command(room)
    return jsonify({'success': success, 'message': msg})


@app.route('/api/command', methods=['POST'])
def api_command():
    data = request.get_json()
    command = data.get('command', '')
    if not command:
        return jsonify({'success': False, 'message': 'Command required'}), 400

    success, msg = ros_node.send_natural_language_command(command)
    return jsonify({'success': success, 'message': msg})


@app.route('/api/rooms')
def api_rooms():
    return jsonify({'rooms': list(rooms.keys())})


# Global ROS node reference
ros_node = None


def run_flask():
    """Run Flask app in a separate thread."""
    app.run(host='0.0.0.0', port=8080, debug=False, use_reloader=False)


def main(args=None):
    global ros_node

    rclpy.init(args=args)
    ros_node = DashboardNode()

    # Start Flask in background thread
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