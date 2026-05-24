// --- Gear drives ---

function gearOutputTorque(joint) {
  const { gear_type, motor_torque, efficiency } = joint
  let ratio

  if (gear_type === 'cycloidal') {
    const n_lobes = joint.n_lobes ?? 21
    const n_rollers = joint.n_rollers ?? 22
    ratio = n_lobes / (n_rollers - n_lobes)
  } else if (gear_type === 'planetary') {
    const n_ring = joint.n_ring ?? 72
    const n_sun = joint.n_sun ?? 24
    ratio = 1 + n_ring / n_sun
  } else {
    ratio = 1.0 // direct drive
  }

  return (motor_torque * ratio * efficiency) * 9.81 / 100.0 // kg·cm → Nm
}

// --- Safety rating ---

function safetyRating(margin) {
  if (margin < 20) return 'too risky'
  if (margin < 50) return 'acceptable'
  if (margin < 80) return 'good'
  return 'oversized'
}

// --- Torque analysis ---
// angle=0 means arm pointing straight up (vertical), angle=90 means horizontal.
// Torque = force × horizontal distance from pivot.
// Each segment contributes dx = length * sin(angle) to horizontal displacement.
// We accumulate dx across segments so each mass sees its true horizontal
// distance from the pivot — not just its own segment's angle.

export function analyzeJoints(joints, loadMass, gripper = null) {
  return joints.map((joint, i) => {
    let requiredTorque = 0.0
    let x = 0.0 // cumulative horizontal distance from joint i

    const chain = joints.slice(i)
    chain.forEach((segment, j) => {
      const segLen = segment.arm_length / 100.0
      const angleRad = segment.angle * Math.PI / 180
      const dx = segLen * Math.sin(angleRad)
      const xCentroid = x + dx / 2.0
      const xEnd = x + dx

      requiredTorque += segment.arm_mass * 9.81 * Math.abs(xCentroid)

      if (j + 1 < chain.length) {
        const next = chain[j + 1]
        requiredTorque += (next.motor_mass + next.gear_mass) * 9.81 * Math.abs(xEnd)
      }

      x = xEnd
    })

    if (gripper !== null) {
      const gripperLen = gripper.gripper_length / 100.0
      requiredTorque += gripper.servo_mass * 9.81 * Math.abs(x)
      requiredTorque += gripper.gripper_mass * 9.81 * Math.abs(x + gripperLen / 2.0)
      requiredTorque += loadMass * 9.81 * Math.abs(x + gripperLen / 2.0)
    } else {
      requiredTorque += loadMass * 9.81 * Math.abs(x)
    }

    const effectiveTorque = gearOutputTorque(joint)
    const margin = ((effectiveTorque - requiredTorque) / effectiveTorque) * 100

    return {
      joint: i + 1,
      required_torque: requiredTorque,
      effective_torque: effectiveTorque,
      margin,
      rating: safetyRating(margin),
      passes: effectiveTorque >= requiredTorque,
    }
  })
}

// --- Real-world adjustment factors ---
// dynamicFactor: accounts for inertial/acceleration loads (e.g. 1.5 = 50% extra load during motion)
// derateFactor: accounts for motor thermal limits and voltage sag (e.g. 0.6 = 40% torque reduction)

export function applyRealWorldFactors(results, dynamicFactor = 1.5, derateFactor = 0.6) {
  return results.map(r => {
    const adjustedRequired = r.required_torque * dynamicFactor
    const adjustedEffective = r.effective_torque * derateFactor
    const margin = ((adjustedEffective - adjustedRequired) / adjustedEffective) * 100
    return {
      ...r,
      required_torque: adjustedRequired,
      effective_torque: adjustedEffective,
      margin,
      rating: safetyRating(margin),
      passes: adjustedEffective >= adjustedRequired,
    }
  })
}

// --- Max payload ---

export function maxPayload(adjustedResults, joints, loadMass, gripper = null) {
  const gripperLen = gripper ? gripper.gripper_length / 100.0 : 0.0

  const perJoint = adjustedResults.map((result, i) => {
    const chain = joints.slice(i)
    let tipX = chain.reduce((sum, j) => sum + (j.arm_length / 100.0) * Math.sin(j.angle * Math.PI / 180), 0)
    tipX = Math.abs(tipX) + gripperLen / 2.0

    if (tipX === 0) {
      // Vertical arm — payload creates no torque, capacity is unlimited
      return { joint: i + 1, max_load: null, can_support: true, overload_torque: 0.0 }
    }

    const headroom = result.effective_torque - result.required_torque + loadMass * 9.81 * tipX
    const maxLoad = headroom / (9.81 * tipX)

    return {
      joint: i + 1,
      max_load: maxLoad,
      can_support: headroom > 0,
      overload_torque: headroom <= 0 ? -headroom : 0.0,
    }
  })

  const finite = perJoint.filter(r => r.max_load !== null)
  const limiting = finite.length > 0
    ? finite.reduce((a, b) => a.max_load < b.max_load ? a : b)
    : perJoint[0]

  return { per_joint: perJoint, limiting_joint: limiting.joint, max_load: limiting.max_load }
}
