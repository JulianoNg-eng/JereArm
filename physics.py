def analyze_joints(joints, load_mass):
    results = []

    for i, joint in enumerate(joints):
        total_torque = 0.0
        distance = 0.0

        for j, segment in enumerate(joints[i:]):
            centroid_distance = distance + segment["arm_length"] / 200.0 # convert to meters
            full_distance = distance + segment["arm_length"] / 100.0 # convert to meters

            total_torque += segment["arm_mass"] * 9.81 * centroid_distance

            if j + 1 < len(joints[i:]):
                next_motor = joints[i:][j + 1]
                total_torque += next_motor["motor_mass"] * 9.81 * full_distance

            distance = full_distance
        
        total_torque += load_mass * 9.81 * distance

        motor_torque = joint["motor_torque"] * 9.81 / 100.0 # convert to Nm
        if motor_torque < total_torque:
            results.append(f"Joint {i + 1} fails: Required torque {total_torque:.2f} Nm exceeds motor torque {motor_torque:.2f} Nm.")
        else:
            results.append(f"Joint {i + 1} passes: Required torque {total_torque:.2f} Nm is within motor torque {motor_torque:.2f} Nm.")
        
    return results

            
joints = [
    {"motor_torque": 25, "motor_mass": 2.0, "arm_length": 30, "arm_mass": 0.3},
    {"motor_torque": 25, "motor_mass": 1.0, "arm_length": 20, "arm_mass": 0.2},
    {"motor_torque": 25, "motor_mass": 0.5, "arm_length": 15, "arm_mass": 0.1},
]

load_mass = 1.0 # kg

results = analyze_joints(joints, load_mass)
for result in results:
    print(result)