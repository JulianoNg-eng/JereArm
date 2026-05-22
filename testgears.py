from gears import CycloidalDrive, PlanetaryDrive, HarmonicDrive, DirectDrive

# Test Cycloidal
cycloidal = CycloidalDrive(n_lobes=21, n_rollers=22, efficiency=0.90)
print(f"Cycloidal gear ratio: {cycloidal.gear_ratio:.2f}")
print(f"Cycloidal output torque: {cycloidal.calculate_output_torque(25):.2f} Nm")

# Test Planetary
planetary = PlanetaryDrive(n_ring=72, n_sun=24, efficiency=0.97)
print(f"Planetary gear ratio: {planetary.gear_ratio:.2f}")
print(f"Planetary output torque: {planetary.calculate_output_torque(25):.2f} Nm")

# Test Harmonic
harmonic = HarmonicDrive(n_teeth=100, efficiency=0.85)
print(f"Harmonic gear ratio: {harmonic.gear_ratio:.2f}")
print(f"Harmonic output torque: {harmonic.calculate_output_torque(25):.2f} Nm")

# Test Direct Drive
direct = DirectDrive()
print(f"Direct drive gear ratio: {direct.gear_ratio:.2f}")
print(f"Direct drive output torque: {direct.calculate_output_torque(25):.2f} Nm")