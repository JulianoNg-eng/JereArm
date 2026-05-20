

def can_motor_handle(motor_torque, motor_weight, arm_length, arm_weight, load_mass):
    # Convert the values into Newtons
    load_weight = load_mass * 9.81  # Convert mass to weight (N)
    arm_weight_force = arm_weight * 9.81  # Convert arm weight to force (N)

    torque_from_load = load_weight * (arm_length / 100)  # Torque due to the load
    torque_from_arm = arm_weight_force * (arm_length / 200)  # Torque due to the arm's own weight
    total_torque = torque_from_load + torque_from_arm  # Total torque the motor needs to handle

    # Motor Torque in Nm
    motor_torque_nm = motor_torque * (9.81 / 100)  # Convert kg/cm to Nm

    # Check if the motor can handle the total torque
    print(f"Torque from load: {torque_from_load:.2f} Nm"
          f"\nTorque from arm: {torque_from_arm:.2f} Nm"
          f"\nTotal torque required: {total_torque:.2f} Nm"
          f"\nMotor torque: {motor_torque_nm:.2f} Nm")
    if motor_torque_nm >= total_torque:
        return True
    else:
        return False
    

motor_torque = 25      # kg/cm
motor_weight = 2.0     # kg
arm_length = 30        # cm
arm_weight = 0.3       # kg
load_mass = 1.0        # kg

result = can_motor_handle(motor_torque, motor_weight, arm_length, arm_weight, load_mass)
print(result)