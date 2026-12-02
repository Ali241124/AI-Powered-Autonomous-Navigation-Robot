# Navigation status of the robot
std_msgs/Header header
string current_room
string goal_room
string status          # IDLE | NAVIGATING | ARRIVED | BLOCKED | RECOVERING | FAILED
float32 progress       # 0.0 to 1.0
int32 collisions
float32 path_length
