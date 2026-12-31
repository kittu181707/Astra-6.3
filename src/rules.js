export const shops = [
  { x: 14, z: 26.5, name: 'Maison Varenne' },
  { x: -14, z: -15.5, name: 'Atelier Roche' },
  { x: 14, z: -37.5, name: 'Galerie Lumière' },
  { x: -14, z: 48.5, name: 'Maison Bellac' },
]
export const cafe = { x: -8.31, z: 12.85, name: 'Café Marais' }
export const coupe = { x: 4, z: 18, yaw: 0 }
export const exits = [
  { x: 0, z: -84, name: 'Pont d’Iéna' },
  { x: 84, z: 0, name: 'Quai des Arts' },
  { x: -84, z: 0, name: 'Rue Royale' },
  { x: 0, z: 84, name: 'Place du Marché' },
]
export function contract(previous = -1, random = Math.random) {
  const choose = (a) => a[Math.floor(random() * a.length)]
  const target = choose(shops)
  const digits = Array.from({ length: 10 }, (_, i) => i)
  const code = Array.from({ length: 3 }, () => digits.splice(Math.floor(random() * digits.length), 1)[0])
  const order = choose([
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
    [0, 1, 2],
  ])
  // The informant knows the three digits and exactly one of their positions.
  const known = Math.floor(random() * 3)
  const out = choose([0, 1, 2, 3].filter((i) => i !== previous))
  const closed = previous < 0 ? choose([0, 1, 2, 3].filter((i) => i !== out)) : previous
  const e = exits[closed]
  return {
    target,
    code,
    known,
    clue: order.map((i) => code[i]),
    out,
    exit: exits[out],
    block: { x: (e.x / 84) * 46, z: (e.z / 84) * 46 },
    closed,
  }
}
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function grade(code, guess) {
  return guess.map((n, i) => (n === code[i] ? 'hit' : code.includes(n) ? 'move' : 'miss'))
}
export function score(remaining, hits, errors) {
  return Math.max(0, 50000 + Math.floor(remaining) * 100 - hits * 1500 - errors * 2000)
}
export function resolve(p, driving, previous) {
  // Stay in the open doorway when moving along an interior wall.
  if (
    previous &&
    !driving &&
    Math.abs(previous.x) > 9.62 &&
    Math.abs(previous.x) < 14 &&
    Math.abs(p.x) > 9.62
  ) {
    const room = shops.find((s) => s.x * previous.x > 0 && Math.abs(previous.z - s.z) <= 2.381)
    if (room) p.z = room.z + Math.max(-2.37, Math.min(2.37, p.z - room.z))
  }
  const limit = driving ? 8.95 : 9.62
  const cx = Math.round(p.x / 64) * 64,
    cz = Math.round(p.z / 64) * 64
  const dx = p.x - cx,
    dz = p.z - cz
  let collision = false
  if (Math.abs(dx) > limit && Math.abs(dz) > limit) {
    const room = shops.find((s) => Math.sign(s.x) === Math.sign(p.x) && Math.abs(p.z - s.z) < 2.38)
    if (!driving && room && Math.abs(p.x) < 16) {
      p.x = Math.sign(p.x) * Math.min(Math.abs(p.x), 13.54)
    } else {
      if (Math.abs(dx) < Math.abs(dz)) p.x = cx + Math.sign(dx) * limit
      else p.z = cz + Math.sign(dz) * limit
      collision = true
    }
  }
  for (let a of ['x', 'z'])
    if (Math.abs(p[a]) > 89) {
      p[a] = Math.sign(p[a]) * 89
      collision = true
    }
  return collision
}
