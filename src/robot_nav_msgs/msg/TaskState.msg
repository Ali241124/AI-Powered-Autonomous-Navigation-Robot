# State of a high-level navigation task
std_msgs/Header header
string task_id
string description
string state           # PENDING | IN_PROGRESS | COMPLETED | FAILED | CANCELLED
string current_action
float32 progress       # 0.0 to 1.0
string[] sub_tasks
