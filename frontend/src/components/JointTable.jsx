import { useRef } from 'react'

const NUM = { type: 'number', style: { width: '100%' } }

function NumInput({ value, onChange, step = 0.1, min, max }) {
  return (
    <input
      type="number"
      value={value}
      step={step}
      min={min}
      max={max}
      onChange={e => onChange(parseFloat(e.target.value) || 0)}
      style={{ width: '100%', minWidth: 0 }}
    />
  )
}

function GearParams({ joint, onChange }) {
  if (joint.gear_type === 'cycloidal') return (
    <div style={{ display: 'flex', gap: 4 }}>
      <input type="number" placeholder="Lobes" value={joint.n_lobes ?? ''} step={1} min={1}
        onChange={e => onChange('n_lobes', parseInt(e.target.value) || null)}
        style={{ flex: 1, minWidth: 0 }} />
      <input type="number" placeholder="Rollers" value={joint.n_rollers ?? ''} step={1} min={1}
        onChange={e => onChange('n_rollers', parseInt(e.target.value) || null)}
        style={{ flex: 1, minWidth: 0 }} />
    </div>
  )
  if (joint.gear_type === 'planetary') return (
    <div style={{ display: 'flex', gap: 4 }}>
      <input type="number" placeholder="Ring" value={joint.n_ring ?? ''} step={1} min={1}
        onChange={e => onChange('n_ring', parseInt(e.target.value) || null)}
        style={{ flex: 1, minWidth: 0 }} />
      <input type="number" placeholder="Sun" value={joint.n_sun ?? ''} step={1} min={1}
        onChange={e => onChange('n_sun', parseInt(e.target.value) || null)}
        style={{ flex: 1, minWidth: 0 }} />
    </div>
  )
  return <span style={{ color: '#555', fontSize: 11 }}>—</span>
}

const TH = ({ children }) => (
  <th style={{ padding: '4px 6px', color: '#888', fontSize: 11, fontWeight: 500,
    textAlign: 'left', whiteSpace: 'nowrap', borderBottom: '1px solid #3a3a3a' }}>
    {children}
  </th>
)

const TD = ({ children, style }) => (
  <td style={{ padding: '5px 4px', verticalAlign: 'middle', ...style }}>
    {children}
  </td>
)

function Slider({ label, value, min, max, step, onChange, tooltip }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span style={{ color: '#aaa', fontSize: 13, whiteSpace: 'nowrap', minWidth: 160 }}
        title={tooltip}>{label} <span style={{ color: '#555', fontSize: 11 }}>ⓘ</span></span>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        style={{ flex: 1 }} />
      <span style={{ color: '#ccc', fontSize: 13, fontFamily: 'monospace', minWidth: 34, textAlign: 'right' }}>{value.toFixed(1)}</span>
    </div>
  )
}

export default function JointTable({
  joints, loadMass, gripperEnabled, gripper,
  dynamicFactor, derateFactor, onDynamicFactorChange, onDerateFactorChange,
  onNumJointsChange, onUpdateJoint, onLoadMassChange,
  onGripperToggle, onGripperChange,
  onSaveToStorage, onSaveToFile, onLoadFromFile, onReset,
}) {
  const fileInputRef = useRef()

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="panel-title">Joint Configuration</div>

      {/* Number of joints */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ color: '#aaa', fontSize: 13, whiteSpace: 'nowrap' }}>Number of joints</span>
        <input
          type="number" min={1} max={3} step={1}
          value={joints.length}
          onChange={e => onNumJointsChange(Math.max(1, Math.min(3, parseInt(e.target.value) || 1)))}
          style={{ width: 60 }}
        />
      </div>

      {/* Joint table */}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 12, tableLayout: 'fixed' }}>
          <colgroup>
            <col style={{ width: '4%' }} />   {/* # */}
            <col style={{ width: '9%' }} />   {/* Torque */}
            <col style={{ width: '9%' }} />   {/* M.Mass */}
            <col style={{ width: '9%' }} />   {/* Length */}
            <col style={{ width: '9%' }} />   {/* A.Mass */}
            <col style={{ width: '9%' }} />   {/* G.Mass */}
            <col style={{ width: '11%' }} />  {/* Type */}
            <col style={{ width: '20%' }} />  {/* Params */}
            <col style={{ width: '10%' }} />  {/* Eff */}
            <col style={{ width: '10%' }} />  {/* Angle */}
          </colgroup>
          <thead>
            <tr>
              <TH>#</TH>
              <TH>Torque<br /><span style={{ color: '#555' }}>kg·cm</span></TH>
              <TH>M.Mass<br /><span style={{ color: '#555' }}>kg</span></TH>
              <TH>Length<br /><span style={{ color: '#555' }}>cm</span></TH>
              <TH>A.Mass<br /><span style={{ color: '#555' }}>kg</span></TH>
              <TH>G.Mass<br /><span style={{ color: '#555' }}>kg</span></TH>
              <TH>Type</TH>
              <TH>Params</TH>
              <TH>Eff.</TH>
              <TH>Angle<br /><span style={{ color: '#555' }}>deg</span></TH>
            </tr>
          </thead>
          <tbody>
            {joints.map((joint, i) => (
              <tr key={i} style={{ borderBottom: '1px solid #2e2e2e' }}>
                <TD>
                  <span style={{ color: '#888', fontFamily: 'monospace', fontSize: 12 }}>J{i + 1}</span>
                </TD>
                <TD><NumInput value={joint.motor_torque} step={1} min={0}
                  onChange={v => onUpdateJoint(i, 'motor_torque', v)} /></TD>
                <TD><NumInput value={joint.motor_mass} step={0.1} min={0}
                  onChange={v => onUpdateJoint(i, 'motor_mass', v)} /></TD>
                <TD><NumInput value={joint.arm_length} step={1} min={1}
                  onChange={v => onUpdateJoint(i, 'arm_length', v)} /></TD>
                <TD><NumInput value={joint.arm_mass} step={0.05} min={0}
                  onChange={v => onUpdateJoint(i, 'arm_mass', v)} /></TD>
                <TD><NumInput value={joint.gear_mass} step={0.05} min={0}
                  onChange={v => onUpdateJoint(i, 'gear_mass', v)} /></TD>
                <TD>
                  <select value={joint.gear_type}
                    onChange={e => onUpdateJoint(i, 'gear_type', e.target.value)}>
                    <option value="cycloidal">Cycloidal</option>
                    <option value="planetary">Planetary</option>
                    <option value="direct">Direct</option>
                  </select>
                </TD>
                <TD style={{ minWidth: 110 }}>
                  <GearParams joint={joint} onChange={(f, v) => onUpdateJoint(i, f, v)} />
                </TD>
                <TD><NumInput value={joint.efficiency} step={0.01} min={0} max={1}
                  onChange={v => onUpdateJoint(i, 'efficiency', v)} /></TD>
                <TD><NumInput value={Math.round(joint.angle * 10) / 10} step={1} min={0} max={180}
                  onChange={v => onUpdateJoint(i, 'angle', v)} /></TD>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Payload */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ color: '#aaa', fontSize: 13, whiteSpace: 'nowrap' }}>Payload mass (kg)</span>
        <input type="number" value={loadMass} step={0.1} min={0}
          onChange={e => onLoadMassChange(parseFloat(e.target.value) || 0)}
          style={{ width: 80 }} />
      </div>

      {/* Real-world factors */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Slider
          label="Dynamic load factor"
          value={dynamicFactor}
          min={1.0} max={3.0} step={0.1}
          onChange={onDynamicFactorChange}
          tooltip="Multiplies required torque to account for inertial and acceleration loads during motion. 1.5 = 50% extra load." />
        <Slider
          label="Motor derate factor"
          value={derateFactor}
          min={0.4} max={1.0} step={0.1}
          onChange={onDerateFactorChange}
          tooltip="Reduces effective torque to account for motor heating and voltage sag under continuous load. 0.6 = 40% reduction." />
      </div>

      {/* Gripper toggle */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', userSelect: 'none' }}>
          <input type="checkbox" checked={gripperEnabled}
            onChange={e => onGripperToggle(e.target.checked)}
            style={{ width: 'auto', cursor: 'pointer' }} />
          <span style={{ color: '#aaa', fontSize: 13 }}>Gripper attached</span>
        </label>
        {gripperEnabled && (
          <div style={{ display: 'flex', gap: 8, paddingLeft: 22 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1 }}>
              <span style={{ fontSize: 11, color: '#888' }}>Servo mass (kg)</span>
              <input type="number" value={gripper.servo_mass} step={0.05} min={0}
                onChange={e => onGripperChange('servo_mass', parseFloat(e.target.value) || 0)} />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1 }}>
              <span style={{ fontSize: 11, color: '#888' }}>Gripper mass (kg)</span>
              <input type="number" value={gripper.gripper_mass} step={0.05} min={0}
                onChange={e => onGripperChange('gripper_mass', parseFloat(e.target.value) || 0)} />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1 }}>
              <span style={{ fontSize: 11, color: '#888' }}>Length (cm)</span>
              <input type="number" value={gripper.gripper_length} step={0.5} min={0}
                onChange={e => onGripperChange('gripper_length', parseFloat(e.target.value) || 0)} />
            </label>
          </div>
        )}
      </div>

      {/* Buttons */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="primary" onClick={onSaveToStorage}>Save to Browser</button>
        <button onClick={onSaveToFile}>Save to File</button>
        <button onClick={() => fileInputRef.current.click()}>Load from File</button>
        <button onClick={onReset}>Reset to Default</button>
        <input ref={fileInputRef} type="file" accept=".json" style={{ display: 'none' }}
          onChange={onLoadFromFile} />
      </div>
    </div>
  )
}
