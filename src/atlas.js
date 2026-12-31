import { route } from './streets.js'
// Draw the street plan once. The HUD then pans the paper under a north-up
// compass, using the same metre grid as the pavement and the four exits.
function plan() {
  const paper = document.createElement('canvas')
  paper.width = paper.height = 1152
  const c = paper.getContext('2d')
  c.setTransform(6, 0, 0, 6, 576, 576)
  c.fillStyle = '#576266'
  c.fillRect(-96, -96, 192, 192)
  const line = (x, z, x2, z2, weight, ink) => {
    c.lineWidth = weight
    c.strokeStyle = ink
    c.beginPath()
    c.moveTo(x, z)
    c.lineTo(x2, z2)
    c.stroke()
  }
  const blocks = [-96, -32, 32, 96]
  for (const x of blocks)
    for (const z of blocks) {
      c.save()
      c.translate(x, z)
      for (const [r, color] of [
        [26, '#737b77'],
        [25.4, '#303f44'],
        [22.8, '#161f26'],
        [21.9, '#202c33'],
      ]) {
        c.fillStyle = color
        c.beginPath()
        c.roundRect(-r, -r, r * 2, r * 2, r >= 25 ? 3 : 0.8)
        c.fill()
      }
      for (let i = 0; i < 4; i++) {
        // Four shop bays per block and a shaded central courtyard.
        for (let j = 0; j < 4; j++) {
          const u = -21.25 + j * 10.75,
            d = 8 + ((x + z + 220 + i * 7 + j * 5) % 4)
          c.fillStyle = ['#29383e', '#324148', '#304047'][(i * 4 + j) % 3]
          c.fillRect(u, -21.2, 10.09, d)
          line(u, -21.2, u + 10, -21.2, 0.25, '#485056')
          if (!j || j === 3) {
            c.fillStyle = '#637666'
            c.beginPath()
            c.arc(u + 4.8, -24.35, 1.17, 0, 2 * Math.PI)
            c.fill()
          }
        }
        c.rotate(Math.PI / 2)
      }
      c.fillStyle = '#263934'
      c.fillRect(-9, -9, 18, 18)
      c.restore()
    }
  for (let axis = 0; axis < 2; axis++) {
    for (const z of [-64, 0, 64]) {
      for (let x = -96; x < 96; x += 4)
        if (Math.abs(x - 64 * Math.round(x / 64)) > 10) line(x - 1.2, z, x + 1.2, z, 0.26, '#bbc2b9ac')
      for (const x of [-64, 0, 64])
        for (const k of [-8, 8])
          for (let j = -4.5; j < 5; j += 1.5)
            line(x + k - 0.95, z + j, x + k + 0.95, z + j, 0.64, '#a9b1a8')
    }
    c.rotate(Math.PI / 2)
  }
  return paper
}
export function streetMap(canvas) {
  const c = canvas.getContext('2d')
  const paper = plan()
  const marker = (x, z) => {
    c.save()
    c.translate(x, z)
  }
  const dot = (r, color) => {
    c.beginPath()
    c.arc(0, 0, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  let frame
  return function draw(p, stage, goal, job, car, state) {
    if (
      !state.driving &&
      !state.scout &&
      !frame?.scouting &&
      frame &&
      frame.x === p.x &&
      frame.z === p.z &&
      frame.yaw === p.yaw &&
      frame.goal === goal &&
      frame.job === job
    )
      return
    const driving = state.driving,
      scale = driving ? 1.82 : 4.75
    const x = driving ? 0 : p.x,
      z = driving ? 0 : p.z
    const X = (a) => (a.x - x) * scale,
      Z = (a) => (a.z - z) * scale
    c.setTransform(1, 0, 0, 1, 180, 180)
    c.fillStyle = '#10191f'
    c.fillRect(-180, -180, 360, 360)
    c.drawImage(paper, (-96 - x) * scale, (-96 - z) * scale, 192 * scale, 192 * scale)
    if (driving) {
      c.save()
      c.beginPath()
      c.moveTo(X(p), Z(p))
      const path = state.path || []
      for (const pt of path) c.lineTo(X(pt), Z(pt))
      if (state.waypoint && stage === 3)
        for (const pt of route(state.waypoint, job.exit, job.block)) c.lineTo(X(pt), Z(pt))
      c.strokeStyle = '#121515'
      c.lineWidth = 9
      c.stroke()
      c.strokeStyle = '#ffc054'
      c.lineWidth = 5
      c.stroke()
      c.restore()
      if (state.waypoint && stage === 3) {
        marker(X(job.exit), Z(job.exit))
        dot(9, '#ffe8a6')
        c.restore()
      }
      for (const [group, color] of [
        [state.pursuit.cars, '#ff524c'],
        [state.pursuit.decoys, '#71edff'],
      ]) {
        for (const actor of group) {
          marker(X(actor), Z(actor))
          dot(13, '#0d101caa')
          dot(9, color)
          dot(4, 'white')
          c.restore()
        }
      }
      const a = job.block
      marker(X(a), Z(a))
      if (a.x) c.rotate(Math.PI / 2)
      c.fillStyle = '#32171d'
      c.fillRect(-23, -7, 46, 14)
      c.fillStyle = '#ff6853'
      c.fillRect(-21, -5, 42, 10)
      for (let i = -17; i < 17; i += 9) {
        c.strokeStyle = '#ffd0a0'
        c.lineWidth = 3
        c.beginPath()
        c.moveTo(i, -5)
        c.lineTo(i + 5, 5)
        c.stroke()
      }
      c.restore()
    } else if (stage < 2) {
      marker(X(car), Z(car))
      c.rotate(car.yaw)
      c.strokeStyle = '#172724'
      c.lineWidth = 3
      c.fillStyle = '#aff5cf'
      c.beginPath()
      c.roundRect(-7, -12, 14, 24, 3)
      c.fill()
      c.stroke()
      c.fillStyle = '#26504d'
      c.fillRect(-5, -7, 10, 5)
      c.fillRect(-5, 4, 10, 5)
      c.restore()
    }
    if (state.scout) {
      marker(X(state.scout), Z(state.scout))
      dot(13, '#091e26')
      dot(9, '#89faff')
      c.restore()
    }
    const bound = Math.max(1, Math.abs(X(goal)) / 155, Math.abs(Z(goal)) / 155)
    marker(X(goal) / bound, Z(goal) / bound)
    dot(25, '#ffc24f29')
    c.rotate(Math.PI / 4)
    c.strokeStyle = '#2c2418'
    c.lineWidth = 5
    c.strokeRect(-11, -11, 22, 22)
    c.fillStyle = '#ffcf6e'
    c.fillRect(-11, -11, 22, 22)
    c.fillStyle = '#503816'
    c.fillRect(-5, -5, 10, 10)
    c.restore()
    marker(X(p), Z(p))
    c.rotate(p.yaw)
    const beam = c.createLinearGradient(0, 0, 0, -72)
    beam.addColorStop(0, '#fff6ce87')
    beam.addColorStop(1, '#ffedc500')
    c.fillStyle = beam
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(-56, -72)
    c.lineTo(56, -72)
    c.fill()
    c.beginPath()
    c.moveTo(0, -19)
    c.lineTo(-12, 14)
    c.lineTo(0, 9)
    c.lineTo(12, 14)
    c.closePath()
    c.lineJoin = 'round'
    c.lineWidth = 6
    c.strokeStyle = '#111c22'
    c.stroke()
    c.fillStyle = '#fffdf6'
    c.fill()
    c.restore()
    marker(-151, -151)
    dot(19, '#0e151bdd')
    c.fillStyle = '#e4e7dc'
    c.font = 'bold 21px sans-serif'
    c.textAlign = 'center'
    c.fillText('N', 0, 7)
    c.restore()
    frame = { scouting: !!state.scout, x: p.x, z: p.z, yaw: p.yaw, goal, job }
  }
}
