class Gripper:
    def __init__ (self, gripper_mass, gripper_length, servo_mass):
        self.gripper_mass = gripper_mass
        self.gripper_length = gripper_length
        self.servo_mass = servo_mass
        self.total_mass = gripper_mass + servo_mass
