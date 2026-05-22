class gearDrive:
    # Base class for all gears
    def __init__(self, gear_ratio, efficiency):
        self.gear_ratio = gear_ratio
        self.efficiency = efficiency

    def calculate_output_torque(self, motor_torque):
        return (motor_torque * self.gear_ratio * self.efficiency) * 9.81 / 100.0 # convert to Nm
        

class CycloidalDrive(gearDrive):
    def __init__(self, n_lobes, n_rollers, efficiency):
        # Calculates the gear ratio output
        gear_ratio = n_lobes / (n_rollers - n_lobes)
        super().__init__(gear_ratio, efficiency)
        self.n_lobes = n_lobes
        self.n_rollers = n_rollers

class PlanetaryDrive(gearDrive):
    def __init__(self, n_ring, n_sun, efficiency):
        gear_ratio = 1 + n_ring / n_sun
        super().__init__(gear_ratio, efficiency)
        self.n_ring = n_ring
        self.n_sun = n_sun

class HarmonicDrive(gearDrive):
    def __init__(self, n_teeth, efficiency):
        gear_ratio = n_teeth / (n_teeth - 2)
        super().__init__(gear_ratio, efficiency)
        self.n_teeth = n_teeth

class DirectDrive(gearDrive):
    def __init__(self, efficiency=1.0):
        super().__init__(1.0, efficiency)

