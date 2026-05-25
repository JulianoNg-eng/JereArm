import { useState, useEffect, useRef, useCallback } from 'react'
import './App.css'
import JointTable from './components/JointTable'
import ArmCanvas from './components/ArmCanvas'
import Results from './components/Results'
import { analyzeJoints, applyRealWorldFactors, maxPayload } from './physics'

const DEFAULT_JOINT = {
  motor_torque: 25,
  motor_mass: 2.0,
  arm_length: 30,
  arm_mass: 0.3,
  gear_mass: 0.3,
  gear_type: 'cycloidal',
  n_lobes: 21,
  n_rollers: 22,
  n_ring: null,
  n_sun: null,
  n_teeth: null,
  efficiency: 0.90,
  angle: 0,
}

function makeJoint() {
  return { ...DEFAULT_JOINT }
}

export default function App() {
  const [joints, setJoints] = useState([makeJoint(), makeJoint()])
  const [loadMass, setLoadMass] = useState(1.0)
  const [dynamicFactor, setDynamicFactor] = useState(1.5)
  const [derateFactor, setDerateFactor] = useState(0.6)
  const [gripperEnabled, setGripperEnabled] = useState(false)
  const [gripper, setGripper] = useState({ servo_mass: 0.2, gripper_mass: 0.15, gripper_length: 8 })
  const [results, setResults] = useState(null)

  const stateRef = useRef()
  stateRef.current = { joints, loadMass, dynamicFactor, derateFactor, gripperEnabled, gripper }

  // Auto-calculate on any input change
  useEffect(() => {
    const { joints, loadMass, dynamicFactor, derateFactor, gripperEnabled, gripper } = stateRef.current
    const g = gripperEnabled ? gripper : null
    const rawResults = analyzeJoints(joints, loadMass, g)
    const adjustedResults = applyRealWorldFactors(rawResults, dynamicFactor, derateFactor)
    const payloadResults = maxPayload(adjustedResults, joints, loadMass, g)
    setResults({ joints: adjustedResults, payload: payloadResults })
  }, [joints, loadMass, dynamicFactor, derateFactor, gripperEnabled, gripper])

  const updateJoint = useCallback((index, field, value) => {
    setJoints(prev => prev.map((j, i) => i === index ? { ...j, [field]: value } : j))
  }, [])

  const handleJointsChange = useCallback((newJoints) => {
    setJoints(newJoints)
  }, [])

  const handleNumJointsChange = (n) => {
    setJoints(prev => {
      if (n > prev.length) {
        return [...prev, ...Array(n - prev.length).fill(null).map(makeJoint)]
      }
      return prev.slice(0, n)
    })
  }

  const resetAll = () => {
    setJoints([makeJoint(), makeJoint()])
    setLoadMass(1.0)
    setDynamicFactor(1.5)
    setDerateFactor(0.6)
    setGripperEnabled(false)
    setGripper({ servo_mass: 0.2, gripper_mass: 0.15, gripper_length: 8 })
  }

  const saveToStorage = () => {
    localStorage.setItem('robotics_sim', JSON.stringify({ joints, loadMass, dynamicFactor, derateFactor, gripperEnabled, gripper }))
  }

  const saveToFile = () => {
    const blob = new Blob(
      [JSON.stringify({ joints, loadMass, dynamicFactor, derateFactor, gripperEnabled, gripper }, null, 2)],
      { type: 'application/json' }
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'arm_config.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const loadFromFile = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result)
        setJoints(data.joints)
        setLoadMass(data.loadMass)
        if (data.dynamicFactor != null) setDynamicFactor(data.dynamicFactor)
        if (data.derateFactor != null) setDerateFactor(data.derateFactor)
        setGripperEnabled(data.gripperEnabled)
        setGripper(data.gripper)
      } catch (_) {}
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div style={{ padding: 16, display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, minHeight: '100vh', alignItems: 'stretch' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <JointTable
          joints={joints}
          loadMass={loadMass}
          gripperEnabled={gripperEnabled}
          gripper={gripper}
          onNumJointsChange={handleNumJointsChange}
          onUpdateJoint={updateJoint}
          onLoadMassChange={setLoadMass}
          dynamicFactor={dynamicFactor}
          derateFactor={derateFactor}
          onDynamicFactorChange={setDynamicFactor}
          onDerateFactorChange={setDerateFactor}
          onGripperToggle={setGripperEnabled}
          onGripperChange={(field, val) => setGripper(g => ({ ...g, [field]: val }))}
          onSaveToStorage={saveToStorage}
          onSaveToFile={saveToFile}
          onLoadFromFile={loadFromFile}
          onReset={resetAll}
        />
        <Results results={results} />
      </div>
      <ArmCanvas
        joints={joints}
        results={results}
        gripperEnabled={gripperEnabled}
        onJointsChange={handleJointsChange}
      />
    </div>
  )
}
