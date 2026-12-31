import { contract, shops, exits } from './rules.js'

export const targets = [
  {
    title: 'The Midnight Watch',
    rank: 'Rookie',
    wins: 0,
    value: 2000,
    label: 'watch',
    seconds: 125,
    detail: 'Lift the watch from its stand. No code needed.',
  },
  {
    title: 'The Marais Diamond',
    rank: 'Insider',
    wins: 1,
    value: 10500,
    label: 'diamond',
    seconds: 112,
    detail: 'Read the tip and arrange three digits.',
  },
  {
    title: 'The Sun King’s Gold',
    rank: 'Professional',
    wins: 3,
    value: 54000,
    label: 'gold',
    seconds: 101,
    detail: 'Work out the order from two clues.',
  },
  {
    title: 'The Imperial Egg',
    rank: 'Mastermind',
    wins: 6,
    value: 295000,
    label: 'egg',
    seconds: 91,
    detail: 'A four-digit lock and faster patrols.',
  },
  {
    title: 'The Lost Crown',
    rank: 'Legend',
    wins: 10,
    value: 1550000,
    label: 'crown',
    seconds: 80,
    detail: 'Four digits. A short window. Two pursuit cars.',
  },
]
export const shop = [
  {
    id: 'liner',
    title: 'Reinforced case',
    cost: 1700,
    description: 'Halves damage to your haul from crashes.',
  },
  {
    id: 'dial',
    title: 'Watchmaker’s lens',
    cost: 6300,
    description: 'Reveals two exact positions on each keypad.',
  },
  { id: 'shoes', title: 'Runner’s soles', cost: 15500, description: 'Sprint 18% faster on foot.' },
  {
    id: 'brakes',
    title: 'Ceramic brakes',
    cost: 42000,
    description: 'More braking force and better sideways grip.',
  },
  {
    id: 'decoy',
    title: 'Radio relay',
    cost: 95000,
    description: 'Each crew diversion lasts four seconds longer.',
  },
  {
    id: 'rosso',
    title: 'Rouge Sport',
    cost: 23500,
    description: 'Crimson body, sport suspension and faster acceleration.',
    slot: 'car',
  },
  {
    id: 'ivory',
    title: 'Ivoire GT',
    cost: 249000,
    description: 'Pearl finish, racing stripes, 120 km/h and extra grip.',
    slot: 'car',
  },
  {
    id: 'velvet',
    title: 'Garnet velvet',
    cost: 5200,
    description: 'A burgundy dinner jacket for your next job.',
    slot: 'suit',
  },
  {
    id: 'silk',
    title: 'Midnight silk',
    cost: 76000,
    description: 'A dark emerald suit with a silk sheen.',
    slot: 'suit',
  },
  {
    id: 'loft',
    title: 'Marais loft',
    cost: 38000,
    description: 'A private gallery and a 5% bonus on each escape.',
    slot: 'home',
  },
  {
    id: 'penthouse',
    title: 'Seine penthouse',
    cost: 1600000,
    description: 'A skyline collection and a 12% bonus on each escape.',
    slot: 'home',
  },
]
export const homes = { flat: 'Attic apartment', loft: 'Marais loft', penthouse: 'Seine penthouse' }
export const cash = (n) => '€' + Math.round(n).toLocaleString('en-US')
export const day = () => new Date().toISOString().slice(0, 10)
export const tier = (c) => targets.filter((t) => t.wins <= c.wins).length - 1
const key = 'or-paris-career-v1'
const natural = (x) => Number.isSafeInteger(x) && x >= 0
const validRoute = (x) => Number.isInteger(x) && x >= 0 && x < 4
export function loadCareer() {
  const c = {
    balance: 100,
    wins: 0,
    earned: 0,
    owned: [],
    history: [],
    collection: [0, 0, 0, 0, 0],
    crew: [],
    heat: 0,
    car: 'vert',
    suit: 'navy',
    home: 'flat',
    daily: '',
    stored: true,
  }
  try {
    const old = JSON.parse(localStorage.getItem(key) || 'null')
    if (!old) return c
    for (const n of ['balance', 'wins', 'earned', 'heat']) if (natural(old[n])) c[n] = old[n]
    c.heat = Math.min(3, c.heat)
    c.owned = shop.map((s) => s.id).filter((id) => Array.isArray(old.owned) && old.owned.includes(id))
    for (const item of shop)
      if (item.slot && old[item.slot] === item.id && c.owned.includes(item.id)) c[item.slot] = item.id
    c.collection = c.collection.map((_, i) => (natural(old.collection?.[i]) ? old.collection[i] : 0))
    if (Array.isArray(old.crew))
      c.crew = old.crew.filter((x) => validRoute(x?.out) && validRoute(x?.shop)).slice(0, 2)
    if (typeof old.daily === 'string') c.daily = old.daily
    if (Array.isArray(old.history))
      c.history = old.history
        .filter(
          (x) =>
            x &&
            natural(x.amount) &&
            validRoute(x.out) &&
            natural(x.tier) &&
            x.tier < 5 &&
            natural(x.count) &&
            natural(x.time) &&
            typeof x.day === 'string' &&
            /^\d{4}-\d{2}-\d{2}$/.test(x.day),
        )
        .slice(0, 20)
  } catch {
    c.stored = false
  }
  return c
}
export function save(c) {
  try {
    localStorage.setItem(key, JSON.stringify(c))
    c.stored = true
  } catch {
    c.stored = false
  }
}
export function purchase(c, item) {
  if (!c.owned.includes(item.id)) {
    if (c.balance < item.cost) return
    c.balance -= item.cost
    c.owned.push(item.id)
  }
  if (item.slot)
    c[item.slot] =
      c[item.slot] === item.id ? { home: 'flat', suit: 'navy', car: 'vert' }[item.slot] : item.id
  save(c)
}
function calendar(date) {
  let seed = Number(date.replaceAll('-', '')) % 2147483647
  return () => (seed = (seed * 48271) % 2147483647) / 2147483647
}
export const offers = ['Private viewing', 'Night auction', 'Jeweller’s fair', 'Royal loan']
export function assignment(c, previous, level, daily = false) {
  const stamp = day(),
    rand = daily ? calendar(stamp) : Math.random
  const first = c.wins === 0 && !daily
  const dusk = daily || (!first && (c.wins % 3 === 1 || level === 3))
  const job = contract(daily || !validRoute(previous) ? -1 : previous, rand)
  const targetsLeft = shops.filter((t) => t !== job.target)
  const list = [job.target]
  while (targetsLeft.length) list.push(...targetsLeft.splice(Math.floor(rand() * targetsLeft.length), 1))
  if (first) {
    list.splice(list.indexOf(shops[0]), 1)
    list.unshift(shops[0])
    job.out = 0
    if (job.closed === 0) {
      job.closed = 1
      job.block = { x: 46, z: 0 }
    }
    job.exit = exits[job.out]
  }
  const goods = list.map((site, i) => {
    const kind = daily ? level : Math.min(tier(c), level + (i === 0 ? 0 : 1))
    const { code, known, clue } = contract(-1, rand)
    if (kind >= 3) {
      const options = Array.from({ length: 10 }, (_, i) => i).filter((x) => !code.includes(x))
      const extra = options[Math.floor(rand() * options.length)]
      code.push(extra)
      clue.splice(Math.floor(rand() * 4), 0, extra)
    }
    const event = daily ? i === 1 : !first && rand() < 0.27
    const value = Math.round(targets[kind].value * (i === 0 ? 1 : 1 + i * 0.25) * (event ? 1.5 : 1))
    return {
      target: site,
      code,
      clue,
      known,
      kind,
      value,
      event: event ? offers[Math.floor(rand() * offers.length)] : '',
    }
  })
  return Object.assign(job, { goods, stamp, daily, level, first, dusk }, goods[0])
}
export function setExit(job, n) {
  if (validRoute(n) && job.closed !== n) {
    job.out = n
    job.exit = exits[n]
  }
}
export function haul(s, c, hits, errors) {
  const total = s.taken.reduce((sum, it) => sum + it.value, 0)
  const deduction = Math.min(0.8, hits * (c.owned.includes('liner') ? 0.03 : 0.06) + errors * 0.08)
  const payout = Math.round(total * (1 - deduction))
  return { total, payout }
}
export function settle(c, job, s, seconds, hits, errors) {
  const { total, payout } = haul(s, c, hits, errors)
  const bonus = Math.round(
    payout * ((c.home === 'penthouse' ? 0.12 : c.home === 'loft' ? 0.05 : 0) + (s.longWay ? 0.25 : 0)),
  )
  const speed = Math.floor(seconds) * Math.ceil(targets[job.level].value * 0.0007)
  const daily = job.daily && c.daily !== job.stamp ? targets[job.level].value : 0
  if (job.daily) c.daily = job.stamp
  const amount = payout + bonus + speed + daily
  c.balance += amount
  c.earned += amount
  c.wins++
  c.heat = Math.min(3, Math.max(0, c.heat + (s.taken.length > 1 || hits > 0 || errors > 0 ? 1 : -1)))
  for (const t of s.taken) c.collection[t.kind]++
  const entry = {
    day: job.stamp,
    tier: job.level,
    amount,
    count: s.taken.length,
    out: job.out,
    time: Math.floor(seconds),
    daily: job.daily,
  }
  c.history = [entry, ...c.history].sort((a, b) => b.amount - a.amount).slice(0, 20)
  c.crew = [{ out: job.out, shop: shops.indexOf(s.taken[0].target) }, ...c.crew].slice(0, 2)
  save(c)
  return { total, payout, bonus, speed, daily, amount }
}
