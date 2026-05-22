from arm_config import make_drive, Gripper
import math


def safety_rating(margin):
    if margin < 20:
        return "too risky"
    elif margin < 50:
        return "acceptable"
    elif margin < 80:
        return "good"
    else:
        return "oversized"


def analyze_joints(joints, load_mass, gripper=None):
    results = []

    for i, joint in enumerate(joints):
        required_torque = 0.0
        x = 0.0  # cumulative horizontal distance from joint i

        for j, segment in enumerate(joints[i:]):
            seg_len = segment["arm_length"] / 100.0
            angle_rad = math.radians(segment["angle"])
            # angle=0 means vertical (pointing up), angle=90 means horizontal.
            # Horizontal reach of this segment = length * sin(angle) because
            # sin(0°)=0 (no reach when vertical) and sin(90°)=1 (full reach when horizontal).
            # We accumulate dx across segments so each mass sees its true horizontal
            # distance from the pivot — not just its own segment's angle.
            dx = seg_len * math.sin(angle_rad)
            x_centroid = x + dx / 2.0  # centroid is midpoint of this segment's horizontal span
            x_end = x + dx             # end of this segment horizontally

            required_torque += segment["arm_mass"] * 9.81 * abs(x_centroid)

            if j + 1 < len(joints[i:]):
                next_joint = joints[i:][j + 1]
                required_torque += (next_joint["motor_mass"] + next_joint["gear_mass"]) * 9.81 * abs(x_end)

            x = x_end

        if gripper is not None:
            required_torque += gripper.servo_mass * 9.81 * abs(x)
            gripper_len = gripper.gripper_length / 100.0
            required_torque += gripper.gripper_mass * 9.81 * abs(x + gripper_len / 2.0)
            required_torque += load_mass * 9.81 * abs(x + gripper_len / 2.0)
        else:
            required_torque += load_mass * 9.81 * abs(x)

        drive = make_drive(joint)
        effective_torque = drive.calculate_output_torque(joint["motor_torque"])

        margin = ((effective_torque - required_torque) / effective_torque) * 100

        results.append({
            "joint": i + 1,
            "required_torque": required_torque,
            "effective_torque": effective_torque,
            "margin": margin,
            "rating": safety_rating(margin),
            "passes": effective_torque >= required_torque,
        })

    return results


def max_payload(joints, load_mass, gripper=None):
    structural = analyze_joints(joints, load_mass, gripper=gripper)
    per_joint = []
    gripper_length = (gripper.gripper_length / 100.0) if gripper is not None else 0.0


    for i, result in enumerate(structural):
        tip_x = sum(j["arm_length"] / 100.0 * math.sin(math.radians(j["angle"])) for j in joints[i:])
        tip_x = abs(tip_x) + gripper_length / 2.0
        if tip_x == 0:
            # Arm is vertical from this joint — payload creates no torque, so capacity is unlimited
            per_joint.append({"joint": i + 1, "max_load": float('inf'), "can_support": True, "overload_torque": 0.0})
            continue
        headroom = result["effective_torque"] - result["required_torque"] + load_mass * 9.81 * tip_x
        max_load = headroom / (9.81 * tip_x)
        per_joint.append({
            "joint": i + 1,
            "max_load": max_load,
            "can_support": headroom > 0,
            "overload_torque": -headroom if headroom <= 0 else 0.0,
        })

    finite = [r for r in per_joint if r["max_load"] != float('inf')]
    limiting = min(finite, key=lambda r: r["max_load"]) if finite else per_joint[0]
    return {"per_joint": per_joint, "limiting_joint": limiting["joint"], "max_load": limiting["max_load"]}


if __name__ == "__main__":
    # --- Build joints from user input ---
    n_joints = int(input("Number of joints: "))
    joints = []

    for i in range(n_joints):
        print(f"\n-- Joint {i + 1} --")
        motor_torque = float(input("  Motor torque (kg·cm): "))
        motor_mass   = float(input("  Motor mass (kg): "))
        arm_length   = float(input("  Arm length (cm): "))
        arm_mass     = float(input("  Arm mass (kg): "))
        gear_mass    = float(input("  Gear mass (kg): "))
        gear_type    = input("  Gear type (cycloidal / planetary / harmonic / direct): ").strip().lower()

        joint = {
            "motor_torque": motor_torque,
            "motor_mass":   motor_mass,
            "arm_length":   arm_length,
            "arm_mass":     arm_mass,
            "gear_mass":    gear_mass,
            "gear_type":    gear_type,
        }

        if gear_type == "cycloidal":
            joint["n_lobes"]   = int(input("  Number of lobes: "))
            joint["n_rollers"] = int(input("  Number of rollers: "))
        elif gear_type == "planetary":
            joint["n_ring"] = int(input("  Number of ring teeth: "))
            joint["n_sun"]  = int(input("  Number of sun teeth: "))
        elif gear_type == "harmonic":
            joint["n_teeth"] = int(input("  Number of teeth: "))

        joint["efficiency"] = float(input("  Efficiency (0.0 - 1.0): "))
        joint["arm_angle"] = float(input("  Arm angle from vertical (degrees): "))
        joints.append(joint)

    # --- Payload ---
    print()
    load_mass = float(input("Payload mass (kg): "))

    # --- Gripper ---
    has_gripper = input("Is there a gripper? (y/n): ").strip().lower() == "y"
    if has_gripper:
        servo_mass     = float(input("  Servo mass (kg): "))
        gripper_mass   = float(input("  Gripper mass (kg): "))
        gripper_length = float(input("  Gripper length (cm): "))
        gripper = Gripper(servo_mass, gripper_mass, gripper_length)
    else:
        gripper = None

    # --- Results ---
    print("\n-- Joint torque analysis --")
    for r in analyze_joints(joints, load_mass, gripper=gripper):
        status = "passes" if r["passes"] else "FAILS"
        print(
            f"Joint {r['joint']} {status}: "
            f"Required {r['required_torque']:.2f} Nm, motor output {r['effective_torque']:.2f} Nm. "
            f"Margin: {r['margin']:.1f}% ({r['rating']})"
        )

    payload = max_payload(joints, load_mass)
    print("\n-- Max payload headroom (extra mass at the tip of the arm) --")
    for r in payload["per_joint"]:
        if r["can_support"]:
            print(f"Joint {r['joint']} can support up to {r['max_load']:.2f} kg of payload.")
        else:
            print(f"Joint {r['joint']} cannot support any payload (overloaded by {r['overload_torque']:.2f} Nm).")
    print(f"Limiting joint: Joint {payload['limiting_joint']} -- max payload {payload['max_load']:.2f} kg.")
