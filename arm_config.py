from gears import CycloidalDrive, PlanetaryDrive, HarmonicDrive, DirectDrive

joints = [
    {
        "motor_torque": 25,
        "motor_mass": 2.0,
        "arm_length": 30,
        "arm_mass": 0.3,
        "gear_type": "cycloidal",
        # Gear + casing
        "gear_mass": 0.3,
        "n_lobes": 21,
        "n_rollers": 22,
        "efficiency": 0.90,
    },
    {
        "motor_torque": 25,
        "motor_mass": 2.0,
        "arm_length": 30,
        "arm_mass": 0.3,
        "gear_type": "cycloidal",
        # Gear + casing
        "gear_mass": 0.3,
        "n_lobes": 21,
        "n_rollers": 22,
        "efficiency": 0.90,
    },
    {
        "motor_torque": 25,
        "motor_mass": 1.0,
        "arm_length": 20,
        "arm_mass": 0.2,
        "gear_type": "cycloidal",
        # Gear + casing
        "gear_mass": 0.25,
        "n_lobes": 11,
        "n_rollers": 12,
        "efficiency": 0.90,
    },
    {
        "motor_torque": 25,
        "motor_mass": 0.5,
        "arm_length": 15,
        "arm_mass": 0.1,
        "gear_type": "cycloidal",
        # Gear + casing
        "gear_mass": 0.25,
        "n_lobes": 11,
        "n_rollers": 12,
        "efficiency": 1.0,
    },
]

load_mass = 1.0  # kg


class Gripper:
    def __init__(self, servo_mass, gripper_mass, gripper_length):
        self.servo_mass = servo_mass          # kg
        self.gripper_mass = gripper_mass      # kg
        self.gripper_length = gripper_length  # cm


# Set to None if no gripper is attached
gripper = Gripper(servo_mass=0.2, gripper_mass=0.15, gripper_length=8)


def make_drive(joint):
    gt = joint.get("gear_type", "direct")
    if gt == "cycloidal":
        return CycloidalDrive(joint["n_lobes"], joint["n_rollers"], joint["efficiency"])
    elif gt == "planetary":
        return PlanetaryDrive(joint["n_ring"], joint["n_sun"], joint["efficiency"])
    elif gt == "harmonic":
        return HarmonicDrive(joint["n_teeth"], joint["efficiency"])
    else:
        return DirectDrive(joint.get("efficiency", 1.0))
