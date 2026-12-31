import { distance, exits } from './rules.js'
const { sin, cos, abs, round, sign, max, min, hypot, atan2, exp } = Math
const clamp = (x, a, b) => max(a, min(b, x))
const axis = (n) => clamp(round(n / 64) * 64, -64, 64)
const junctions = []
for (const x of [-64, 0, 64]) for (const z of [-64, 0, 64]) junctions.push({ x, z })
const between = (a, b, c) => Math.min(a, b) <= c && c <= Math.max(a, b)
const feet = (p) =>
  abs(p.x - axis(p.x)) <= abs(p.z - axis(p.z)) ? { x: axis(p.x), z: p.z } : { x: p.x, z: axis(p.z) }
// Shortest walk along the open boulevards, including partial blocks.
export function route(from, to, block) {
  const a = feet(from),
    b = feet(to),
    points = [a, ...junctions, b]
  const paths = points.map(() => ({ cost: Infinity, prev: -1, done: false }))
  paths[0].cost = 0
  for (let i = 0; i < points.length; i++) {
    let n = -1
    for (let j = 0; j < points.length; j++)
      if (!paths[j].done && (n < 0 || paths[j].cost < paths[n].cost)) n = j
    if (n < 0 || !Number.isFinite(paths[n].cost)) break
    paths[n].done = true
    const u = points[n]
    for (let j = 1; j < points.length; j++) {
      if (paths[j].done) continue
      const v = points[j]
      if (!(u.x === v.x && u.x === axis(u.x)) && !(u.z === v.z && u.z === axis(u.z))) continue
      if (block && between(u.x, v.x, block.x) && between(u.z, v.z, block.z)) continue
      const cost = paths[n].cost + distance(u, v)
      if (cost < paths[j].cost) Object.assign(paths[j], { cost, prev: n })
    }
  }
  let last = points.length - 1
  if (!Number.isFinite(paths[last].cost)) return []
  const path = []
  while (last >= 0) {
    path.unshift(points[last])
    last = paths[last].prev
  }
  const start = path[0],
    next = path.find((p) => distance(p, start) > 1)
  if (next && distance(start, from) < 6.5) path.shift()
  return path.filter((p, i, arr) => i === 0 || distance(p, arr[i - 1]) > 0.5)
}
export function pathLength(from, path) {
  let t = 0
  for (const p of path) {
    t += distance(from, p)
    from = p
  }
  return t
}
export function relay(job) {
  const x = job.exit.x,
    z = job.exit.z
  return {
    x: x ? 64 * sign(x) : job.out === 0 ? -64 : 64,
    z: z ? 64 * sign(z) : job.out === 1 ? 64 : -64,
    name: 'Courier checkpoint',
  }
}
export function nearCar(p, car, margin = 0.22) {
  const x = p.x - car.x,
    z = p.z - car.z,
    a = car.yaw
  return abs(x * cos(a) + z * sin(a)) < 0.98 + margin && abs(x * sin(a) - z * cos(a)) < 2.18 + margin
}
export function parkingSpot(car, posts) {
  for (const [side, forward] of [
    [-1, 0],
    [1, 0],
    [-1, -1],
    [1, -1],
    [0, -2.92],
    [0, 2.92],
  ]) {
    const x = car.x + side * 1.63 * cos(car.yaw) + forward * sin(car.yaw),
      z = car.z + side * 1.63 * sin(car.yaw) - forward * cos(car.yaw)
    if (abs(x) > 88 || abs(z) > 88 || min(abs(x - axis(x)), abs(z - axis(z))) > 9.28) continue
    if (x < -7.5 && x > -9.4 && z > 11.4 && z < 19.55) continue
    if (!posts.some((b) => distance(b, { x, z }) < 0.55)) return { x, z, yaw: car.yaw, pitch: -0.123 }
  }
}
// Resolve the ends of the chassis separately. A glancing contact preserves
// the tangential part of momentum. Small steps prevent tunnelling on slow frames.
export function drive(s, dt, gas, turn, brake, city, c, impact) {
  const car = s.auto,
    race = c.car === 'ivory',
    sport = c.car === 'rosso',
    grip = c.owned.includes('brakes')
  const count = max(1, Math.ceil(dt * 80)),
    h = dt / count
  const vmax = race ? 33.36 : sport ? 29 : 24
  s.brake = !!brake || gas * s.speed < -0.25
  for (let n = 0; n < count; n++) {
    s.steer += (turn - s.steer) * (1 - exp(-11 * h))
    const prev = s.speed
    if (brake) {
      s.speed = sign(prev) * max(0, abs(prev) - h * (grip ? 32 : 21))
    } else if (gas) {
      const power = gas * prev < 0 ? 23 : sport ? 15 : race ? 16.5 : 11.5
      s.speed = clamp(prev + h * (power * gas - 0.006 * prev * abs(prev)), -10.2, vmax)
    } else s.speed = sign(prev) * max(0, abs(prev) - (1.8 + 0.37 * abs(prev)) * h)
    s.accel += (clamp((s.speed - prev) / (h || 1) / 16, -1, 1) - s.accel) * (1 - exp(-8 * h))
    const yaw =
      s.steer *
      sign(s.speed) *
      min(2.14, abs(s.speed) * 0.328) *
      (1 - (0.29 * abs(s.speed)) / vmax) *
      (brake ? 1.31 : 1)
    car.yaw += yaw * h
    s.slide -= yaw * s.speed * h
    s.slide *= exp(-h * ((brake ? 3.8 : 8.6) + (grip ? 3 : 0) + (race ? 1.9 : 0)))
    const dx = sin(car.yaw),
      dz = -cos(car.yaw)
    let vx = dx * s.speed - dz * s.slide,
      vz = dz * s.speed + dx * s.slide
    car.x += vx * h
    car.z += vz * h
    const push = (nx, nz, space) => {
      car.x += space * nx
      car.z += space * nz
      const into = vx * nx + vz * nz
      if (into < -4.7) impact()
      if (into < 0) {
        vx -= 1.21 * into * nx
        vz -= 1.21 * into * nz
      }
    }
    for (const pole of [-1.19, 0, 1.19]) {
      const x = car.x + pole * dx,
        z = car.z + pole * dz
      const u = x - axis(x),
        v = z - axis(z)
      const curb = 8.88
      if (abs(u) > curb && abs(v) > curb) {
        if (abs(u) < abs(v)) push(-sign(u), 0, abs(u) - curb)
        else push(0, -sign(v), abs(v) - curb)
      }
      if (abs(x) > 89) push(-sign(x), 0, abs(x) - 89)
      if (abs(z) > 89) push(0, -sign(z), abs(z) - 89)
      function contact(px, pz, r) {
        const a = x - px,
          b = z - pz
        if (abs(a) >= r || abs(b) >= r) return
        const d = hypot(a, b) || 0.01
        if (d < r) push(a / d, b / d, r - d)
      }
      for (const post of city.streetFurniture) contact(post.x, post.z, 0.92 + (post.radius ?? 0.21))
      if (x < -6.65 && x > -10.1 && z > 10.8 && z < 20.1) contact(-8.42, clamp(z, 12.15, 18.83), 1.69)
      for (const r of city.traffic)
        for (const q of [-1.1, 1.1]) contact(r.position.x + q, r.position.z, 1.87)
      for (const patrol of s.pursuit.cars) {
        if (abs(x - patrol.x) > 3.2 || abs(z - patrol.z) > 3.2) continue
        for (const q of [-1.08, 1.08]) {
          const rx = patrol.x + sin(patrol.yaw) * q,
            rz = patrol.z - cos(patrol.yaw) * q
          if (hypot(x - rx, z - rz) < 1.84) {
            contact(rx, rz, 1.84)
            patrol.stun = 0.87
            patrol.speed = 0
          }
        }
      }
      for (const b of city.props) {
        if (!b.active || abs(x - b.x) > 2.3 || abs(z - b.z) > 2.3) continue
        const near = {
          x: b.x + (!b.yaw ? clamp(x - b.x, -1, 1) : 0),
          z: b.z + (b.yaw ? clamp(z - b.z, -1, 1) : 0),
        }
        if (b.solid) contact(near.x, near.z, 1.14)
        else if (hypot(x - near.x, z - near.z) < 1.07) {
          if (abs(s.speed) > 3) impact()
          vx *= 0.85
          vz *= 0.85
          b.active = false
          b.flying = true
          b.velocity = city.impulse(vx * 0.53, 2.8 + abs(s.speed) * 0.079, vz * 0.53)
        }
      }
    }
    s.speed = clamp(vx * dx + vz * dz, -11, vmax)
    s.slide = clamp(-vx * dz + vz * dx, -9, 9)
  }
}

export function pursuit() {
  const cars = [],
    decoys = []
  let clock = 0,
    active = 0
  const clear = () => {
    cars.length = 0
    decoys.length = 0
    clock = active = 0
  }
  function start(job, alarm, origin) {
    if (cars.length) return
    const base = feet(origin)
    // Prefer a trailing unit. At high alert a second car cuts across the
    // escape route. Both start on connected roads with a clear approach.
    const posts = []
    for (const k of ['x', 'z']) {
      const cross = k === 'z' ? 'x' : 'z'
      if (base[cross] !== axis(base[cross])) continue
      for (const dir of [-1, 1]) {
        const pos = { ...base }
        pos[k] = clamp(pos[k] + dir * (25 - 1.6 * alarm), -84, 84)
        const block = job.block
        if (pos[cross] === block[cross] && between(base[k], pos[k], block[k])) pos[k] = block[k] - dir * 5
        if (distance(origin, pos) < 11) continue
        const behind = dir * (k === 'x' ? -sin(origin.yaw) : cos(origin.yaw))
        pos[cross] -= 2 * dir
        posts.push({ ...pos, behind })
      }
    }
    posts.sort((a, b) => b.behind - a.behind)
    const spawn = (pt) =>
      cars.push({
        x: pt.x,
        z: pt.z,
        yaw: atan2(origin.x - pt.x, pt.z - origin.z),
        speed: 3,
        stun: 0,
        path: [],
        plan: 0,
      })
    const open = exits
      .filter((_, i) => i !== job.closed && i !== job.out)
      .sort((a, b) => distance(a, origin) - distance(b, origin))
    spawn(posts[0] || open[0])
    if (alarm >= 3) {
      const way = route(base, job.exit, job.block)
      let p = base,
        limit = 41
      for (const point of way) {
        const length = distance(p, point)
        if (length >= limit) {
          const t = limit / length
          p = { x: p.x + (point.x - p.x) * t, z: p.z + (point.z - p.z) * t }
          break
        }
        limit -= length
        p = point
      }
      if (distance(origin, p) < 18 || distance(cars[0], p) < 14)
        p = open.find((e) => distance(e, origin) > 24) || open[1]
      spawn(p)
    }
  }
  function summon(p, member, job, extra) {
    const alternate = exits.filter((_, i) => i !== job.out && i !== job.closed)
    const out =
      member.out === job.closed || member.out === job.out ? alternate[member.shop % 2] : exits[member.out]
    const way = route(p, out, job.block)
    if (!way.length) return false
    active = extra ? 12 : 8
    decoys.splice(0, decoys.length, { x: p.x, z: p.z, yaw: p.yaw, speed: 17, path: way, plan: 0 })
    for (const car of cars) car.plan = 0
    return true
  }
  function move(car, h, maxSpeed) {
    while (car.path.length && distance(car, car.path[0]) < 1.73) car.path.shift()
    if (!car.path.length) return
    const spot = car.path[0],
      a = atan2(spot.x - car.x, car.z - spot.z)
    const change = atan2(sin(a - car.yaw), cos(a - car.yaw))
    car.yaw += change * (1 - exp(-10 * h))
    car.speed += (maxSpeed * (0.32 + 0.68 * max(0, cos(change))) - car.speed) * (1 - exp(-2 * h))
    const step = min(distance(car, spot), car.speed * h)
    car.x += sin(a) * step
    car.z -= cos(a) * step
  }
  function tick(dt, s, job) {
    clock += dt
    active = max(0, active - dt)
    if (!active) decoys.length = 0
    const ghost = decoys[0]
    if (ghost) move(ghost, dt, 19)
    let near = false
    for (const c of cars) {
      const target = ghost || s.auto
      c.plan -= dt
      if (c.plan <= 0) {
        const sameLane = ['x', 'z'].some(
          (k) =>
            axis(c[k]) === axis(target[k]) &&
            abs(c[k] - axis(c[k])) < 8.9 &&
            abs(target[k] - axis(c[k])) < 8.9,
        )
        const closed =
          job.block.x !== 0
            ? between(c.x, target.x, job.block.x) && abs(c.z) < 9 && abs(target.z) < 9
            : between(c.z, target.z, job.block.z) && abs(c.x) < 9 && abs(target.x) < 9
        c.path = sameLane && !closed ? [] : route(c, target, job.block)
        c.path.push({ x: target.x, z: target.z })
        c.plan = 0.4
      }
      c.stun = max(0, c.stun - dt)
      if (clock > 0.87 && !c.stun && distance(c, target) > 4.45) move(c, dt, 14.3 + 1.83 * s.heat)
      if (!ghost && distance(c, s.auto) < 6.8 && abs(s.speed) < 8.25) near = true
    }
    s.caught = clamp(s.caught + (near ? dt * (0.17 + 0.017 * s.heat) : -dt * 0.34), 0, 1)
    s.diversion = active
  }
  return { cars, decoys, start, clear, summon, tick }
}

// Feed the same polyline to the compass and the paper map. Pick the next
// actual bend, ignoring straight-through junctions and the departure lane.
export function directions(car, goal, block) {
  const path = route(car, goal, block)
  let instruction = '',
    aim = goal
  for (let i = 0; i < path.length - 1; i++) {
    const a = i ? path[i - 1] : car,
      b = path[i],
      c = path[i + 1]
    const here = distance(car, b)
    if (here < 6.3) continue
    const turn = (b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x)
    if (abs(turn) < 0.51 * distance(a, b) * distance(b, c)) continue
    const side = turn > 0 ? 'right' : 'left'
    aim = b
    instruction =
      here > 15 ? 'Turn ' + side + ' in ' + round(here) + ' m' : 'Turn ' + side + ' at the junction'
    break
  }
  return { path, aim, instruction }
}
