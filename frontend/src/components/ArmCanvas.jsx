import { useEffect, useRef, useCallback } from 'react'

function computeScale(joints, H) {
  const total = joints.reduce((s, j) => s + j.arm_length, 0) || 60
  const baseY = Math.round(H * 0.68)
  return Math.min(5, Math.max(0.5, (baseY - 20) * 0.95 / total))
}

function computePositions(joints, scale, W, H) {
  const baseX = 40
  const baseY = Math.round(H * 0.68)
  const pts = [{ x: baseX, y: baseY }]
  let x = baseX, y = baseY
  for (const j of joints) {
    const rad = j.angle * Math.PI / 180
    x += j.arm_length * scale * Math.sin(rad)
    y -= j.arm_length * scale * Math.cos(rad)
    pts.push({ x, y })
  }
  return pts
}

function getJointColor(results, index) {
  if (!results?.joints?.[index]) return '#666'
  const r = results.joints[index]
  if (!r.passes || r.margin < 20) return '#f44336'
  if (r.margin < 50) return '#ff9800'
  if (r.margin < 80) return '#4caf50'
  return '#2196f3'
}

function drawSegment(ctx, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1
  const len = Math.hypot(dx, dy)
  if (len < 1) return
  const angle = Math.atan2(dy, dx)
  const w = 20
  ctx.save()
  ctx.translate(x1, y1)
  ctx.rotate(angle)
  const grad = ctx.createLinearGradient(0, -w / 2, 0, w / 2)
  grad.addColorStop(0, '#7a7a7a')
  grad.addColorStop(0.25, '#5a5a5a')
  grad.addColorStop(1, '#333')
  ctx.fillStyle = grad
  ctx.beginPath()
  if (ctx.roundRect) ctx.roundRect(1, -w / 2, len - 2, w, 4)
  else ctx.rect(1, -w / 2, len - 2, w)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(4, -w / 2 + 2)
  ctx.lineTo(len - 5, -w / 2 + 2)
  ctx.stroke()
  ctx.restore()
}

function drawJointCircle(ctx, x, y, color) {
  ctx.beginPath()
  ctx.arc(x, y, 7, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'
  ctx.lineWidth = 1.5
  ctx.stroke()
}

function drawBase(ctx, x, y) {
  ctx.fillStyle = '#444'
  ctx.beginPath()
  if (ctx.roundRect) ctx.roundRect(x - 22, y, 44, 12, 3)
  else ctx.rect(x - 22, y, 44, 12)
  ctx.fill()
  ctx.fillStyle = '#555'
  ctx.beginPath()
  if (ctx.roundRect) ctx.roundRect(x - 14, y - 4, 28, 6, 2)
  else ctx.rect(x - 14, y - 4, 28, 6)
  ctx.fill()
}

function drawTip(ctx, x, y, angleDeg, gripperEnabled) {
  const rad = angleDeg * Math.PI / 180
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rad)
  if (gripperEnabled) {
    ctx.fillStyle = '#7a7a7a'
    ctx.beginPath()
    if (ctx.roundRect) { ctx.roundRect(-11, -3, 4, 14, 2); ctx.fill(); ctx.beginPath(); ctx.roundRect(7, -3, 4, 14, 2) }
    else { ctx.rect(-11, -3, 4, 14); ctx.fill(); ctx.beginPath(); ctx.rect(7, -3, 4, 14) }
    ctx.fill()
  } else {
    ctx.fillStyle = '#666'
    ctx.beginPath()
    ctx.arc(0, 0, 5, -Math.PI, 0)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

export default function ArmCanvas({ joints, results, gripperEnabled, onJointsChange }) {
  const canvasRef = useRef()
  const containerRef = useRef()
  const positionsRef = useRef([])
  const dragRef = useRef(null)
  const resultsRef = useRef(results)
  const gripperRef = useRef(gripperEnabled)
  const jointsRef = useRef(joints)

  useEffect(() => { resultsRef.current = results }, [results])
  useEffect(() => { gripperRef.current = gripperEnabled }, [gripperEnabled])
  useEffect(() => { jointsRef.current = joints }, [joints])

  const draw = useCallback((jointsData) => {
    const canvas = canvasRef.current
    if (!canvas || jointsData.length === 0) return
    const W = canvas.width
    const H = canvas.height
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, W, H)

    const scale = computeScale(jointsData, H)
    const positions = computePositions(jointsData, scale, W, H)
    positionsRef.current = positions

    jointsData.forEach((_, i) =>
      drawSegment(ctx, positions[i].x, positions[i].y, positions[i + 1].x, positions[i + 1].y)
    )
    const tip = positions[positions.length - 1]
    drawTip(ctx, tip.x, tip.y, jointsData[jointsData.length - 1].angle, gripperRef.current)
    drawBase(ctx, positions[0].x, positions[0].y)
    jointsData.forEach((_, i) =>
      drawJointCircle(ctx, positions[i].x, positions[i].y, getJointColor(resultsRef.current, i))
    )
  }, [])

  // ResizeObserver: resize canvas buffer to match container, then redraw
  useEffect(() => {
    const obs = new ResizeObserver(() => {
      const canvas = canvasRef.current
      const container = containerRef.current
      if (!canvas || !container) return
      canvas.width = container.clientWidth
      canvas.height = container.clientHeight
      draw(jointsRef.current)
    })
    if (containerRef.current) obs.observe(containerRef.current)
    return () => obs.disconnect()
  }, [draw])

  // Redraw when joints/results/gripper change
  useEffect(() => {
    draw(joints)
  }, [joints, results, gripperEnabled, draw])

  const handleMouseDown = (e) => {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const mx = (e.clientX - rect.left) * (canvas.width / rect.width)
    const my = (e.clientY - rect.top) * (canvas.height / rect.height)

    for (let i = 0; i < positionsRef.current.length - 1; i++) {
      const p = positionsRef.current[i]
      if (Math.hypot(mx - p.x, my - p.y) < 14) {
        dragRef.current = {
          jointIndex: i,
          pivotX: p.x,
          pivotY: p.y,
          startAngles: joints.map(j => j.angle),
          latestJoints: joints,
        }
        break
      }
    }
  }

  const handleMouseMove = (e) => {
    if (!dragRef.current) return
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const mx = (e.clientX - rect.left) * (canvas.width / rect.width)
    const my = (e.clientY - rect.top) * (canvas.height / rect.height)

    const { jointIndex, pivotX, pivotY, startAngles, latestJoints } = dragRef.current
    let newAngle = Math.atan2(mx - pivotX, -(my - pivotY)) * 180 / Math.PI
    const maxAngle = jointIndex === 0 ? 90 : 180
    newAngle = Math.max(0, Math.min(maxAngle, newAngle))
    const delta = newAngle - startAngles[jointIndex]

    const updated = latestJoints.map((j, k) => {
      if (k < jointIndex) return j
      const max = k === 0 ? 90 : 180
      return { ...j, angle: Math.max(0, Math.min(max, startAngles[k] + delta)) }
    })

    draw(updated)
    onJointsChange(updated)
  }

  const handleMouseUp = () => { dragRef.current = null }

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%', boxSizing: 'border-box' }}>
      <div className="panel-title">2D Arm Visualization</div>
      <div style={{ color: '#555', fontSize: 11, marginTop: -6 }}>Drag joint circles to rotate</div>
      <div style={{ flex: 1, minHeight: 0, borderRadius: 6, overflow: 'hidden', background: '#1a1a1a', padding: 24, boxSizing: 'border-box', display: 'flex' }}>
        <div ref={containerRef} style={{ flex: 1 }}>
          <canvas
            ref={canvasRef}
            style={{ display: 'block', width: '100%', height: '100%', cursor: 'crosshair' }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          />
        </div>
      </div>
    </div>
  )
}
