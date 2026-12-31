import { loadCareer, cash, tier, targets, assignment, setExit, haul, settle } from './career.js'
import { pursuit, drive, parkingSpot, nearCar, relay, directions } from './streets.js'
import { safehouse, itinerary } from './club.js'
import './style.css'
import { streetMap } from './atlas.js'
import * as T from 'three'
import camera from 'lucide-static/icons/focus.svg?raw'
import { modes, adaptiveResolution } from './profiles.js'
import arrow from 'lucide-static/icons/arrow-right.svg?raw'
import book from 'lucide-static/icons/book-open.svg?raw'
import cup from 'lucide-static/icons/trophy.svg?raw'
import pauseIcon from 'lucide-static/icons/pause.svg?raw'
import full from 'lucide-static/icons/maximize.svg?raw'
import volume from 'lucide-static/icons/volume-2.svg?raw'
import mute from 'lucide-static/icons/volume-x.svg?raw'
import diamond from 'lucide-static/icons/diamond.svg?raw'
import cross from 'lucide-static/icons/x.svg?raw'
import { grade, cafe, coupe, distance, resolve } from './rules.js'
import { createFollow, ground } from './follow.js'
import { createWorld } from './world.js'
import { unlock, toggle, sound, motor } from './audio.js'
const $ = (id) => document.getElementById(id)
function label(node, str) {
  if (node.textContent !== str) node.textContent = str
}
const icons = { camera, arrow, book, cup, pause: pauseIcon, full, volume, diamond }
document
  .querySelectorAll('[data-i]')
  .forEach((el) => el.replaceWith(document.createRange().createContextualFragment(icons[el.dataset.i])))
const follow = createFollow()
$('view').addEventListener(
  'wheel',
  (e) => {
    if (mode === 'play' && !s.driving) follow.adjust(e.deltaY)
  },
  { passive: true },
)
const c = loadCareer()
function read(k, def) {
  try {
    return Number(localStorage.getItem('or-' + k) ?? def)
  } catch {
    return def
  }
}
function write(k, v) {
  try {
    localStorage.setItem('or-' + k, v)
  } catch {}
}
let previous = c.crew[0]?.out ?? read('exit', -1)
function balance() {
  $('best').textContent = cash(c.balance) + '   ·   ' + c.wins + ' escapes'
  $('rank').textContent = targets[tier(c)].rank.toUpperCase()
  $('subtitle').textContent = c.wins
    ? 'Choose your next job. Build your crew. Own Paris.'
    : 'Your first job pays €2,000. Steal the watch and get out.'
  $('start').innerHTML = (c.wins ? 'Next job' : 'Steal the watch') + arrow
}
balance()
const keys = {},
  touch = matchMedia('(pointer:coarse)').matches
const s = { stage: 0, pursuit: pursuit(), auto: { ...coupe }, speed: 0, steer: 0 }
let mode = 'home',
  world,
  job,
  p,
  remaining,
  goal,
  errors,
  hits,
  guess = [],
  last = [],
  notification = 0,
  cooldown = 0,
  joyX = 0,
  joyY = 0
let initializing = false
const adaptive = adaptiveResolution()
let profile = read('graphics', 0)
if (!modes[profile]) profile = 0
function graphics() {
  const block = document.createElement('section')
  block.className = 'graphics'
  block.innerHTML =
    '<div class="kicker">GRAPHICS</div><div role="group" aria-label="Graphics quality"></div><small></small>'
  const group = block.querySelector('div[role]')
  function sync() {
    for (const [i, b] of [...group.children].entries())
      b.setAttribute('aria-pressed', String(i === profile))
    block.querySelector('small').textContent = [
      'Adjusts resolution as you play.',
      'Sharper detail and reflections. Requires more GPU power.',
      'Lighter effects for slower devices.',
    ][profile]
  }
  modes.forEach((name, i) => {
    const b = document.createElement('button')
    b.textContent = name
    b.onclick = () => {
      profile = i
      write('graphics', i)
      adaptive.reset()
      if (world) world.resize(1, profile)
      sync()
    }
    group.append(b)
  })
  sync()
  return block
}
const clock = (n) =>
  String(Math.floor(n / 60)).padStart(2, '0') + '∶' + String(Math.floor(n % 60)).padStart(2, '0')
const level = ['The contact', 'The job', 'The getaway', 'Pursuit']
function tip() {
  if (s.stage === 3)
    return s.waypoint ? 'Drive through the courier marker for +25%.' : 'Cross the gold gate. Keep moving.'
  if (s.driving) return 'Stop and get out near the marker.'
  if (s.stage === 0) return 'Pick up the note at the café table.'
  if (s.stage === 1) return 'Go inside and ' + (job.kind ? 'crack the safe.' : 'take the watch.')
  return 'Return to your car. Choose an exit on the map.'
}
function notice(text, seconds = 2.9) {
  $('message').textContent = text
  notification = seconds
}
function stage(n) {
  s.stage = n
  goal = [cafe, job.target, s.auto, s.waypoint || job.exit][n]
  $('chapter').textContent =
    level[n].toUpperCase() +
    '  /  ' +
    (n < 2 ? targets[job.kind].label.toUpperCase() : s.taken.length + ' IN BAG')
  $('goal').textContent = goal.name || 'Getaway car'
  $('tip').textContent = tip()
  $('controls').innerHTML = s.driving
    ? '<kbd>W S</kbd> Drive <kbd>A D</kbd> Steer <kbd>Space</kbd> Brake ' +
      (n === 3 ? '<kbd>Q</kbd> Crew' : '<kbd>E</kbd> Exit')
    : '<kbd>WASD</kbd> Move <kbd>Shift</kbd> Run <kbd>V</kbd> View <kbd>E</kbd> Interact'
  $('controls').innerHTML += ' <kbd>M</kbd> Map'
  $('take').textContent =
    n < 2
      ? (job.event ? job.event + ' · ' : '') + cash(job.value)
      : cash(haul(s, c, hits, errors).payout) + '  ·  HEAT ' + '◆'.repeat(s.heat)
  $('call').hidden = ![0, 3].includes(n) || s.used >= c.crew.length
  if (n === 0) $('call').textContent = (touch ? '' : 'Q  ·  ') + 'Send scout ×' + (c.crew.length - s.used)
  $('wanted').hidden = n !== 3
  $('camera').hidden = s.driving
  $('sprint').textContent = s.driving ? 'BRAKE' : 'RUN'
  $('action').hidden = true
  showControls()
}
function resetKeys() {
  for (let k in keys) keys[k] = false
  joyX = joyY = 0
  $('stick').firstChild.style.transform = ''
}
function release() {
  if (document.pointerLockElement) document.exitPointerLock()
}
function lock() {
  if (touch || document.pointerLockElement || mode !== 'play') return
  try {
    $('view')
      .requestPointerLock()
      ?.catch(() => {})
  } catch {}
}
function modal(name, kicker, title, content, buttons, close) {
  mode = name
  resetKeys()
  release()
  motor(0, false)
  $('shade').hidden = false
  $('panel').className = name
  $('panel').scrollTop = 0
  $('panel').innerHTML =
    (close ? '<button class="close" aria-label="Close">' + cross + '</button>' : '') +
    '<div class="kicker">' +
    kicker +
    '</div><h2>' +
    title +
    '</h2>' +
    content +
    (buttons.length ? '<nav></nav>' : '')
  if (name === 'paused' || name === 'help') $('panel').querySelector('nav').before(graphics())
  if (close) $('panel').querySelector('.close').onclick = close
  for (let [label, fn, kind] of buttons) {
    let b = document.createElement('button')
    b.className = kind || 'gold'
    b.innerHTML = label
    b.onclick = fn
    $('panel').querySelector('nav').append(b)
  }
}
function home() {
  mode = 'home'
  release()
  motor(0, false)
  resetKeys()
  $('home').hidden = false
  $('camera').hidden = $('hud').hidden = $('pause').hidden = $('shade').hidden = true
  document.body.className = ''
  balance()
}
let controlsFade
function showControls() {
  controlsFade?.cancel()
  const bar = $('controls')
  if (!touch && bar.animate)
    controlsFade = bar.animate([{ opacity: 1 }, { opacity: 0 }], {
      delay: 9500,
      duration: 560,
      fill: 'forwards',
    })
}
function resume() {
  showControls()
  prev = null
  mode = 'play'
  $('shade').hidden = true
  resetKeys()
  lock()
}
let unpause = resume
function pause() {
  if (mode !== 'play' && mode !== 'safe') return
  unpause = mode === 'safe' ? vault : resume
  modal(
    'paused',
    'PARIS   /   ' + clock(remaining),
    'Heist paused',
    '<p>' + tip() + '</p><p>' + instructions() + '</p>',
    [
      ['Quit heist', home, 'outline'],
      ['Resume', unpause],
    ],
    unpause,
  )
}
function instructions() {
  return touch
    ? 'Use the stick to move and drag the street to orbit the camera. Tap the camera to change distance or the gold prompt to interact. Push forward to drive and pull back to reverse.'
    : 'Use <strong>WASD</strong> to move, <strong>Shift</strong> to run and <strong>mouse</strong> or arrow keys to orbit the camera. Scroll to zoom or press <strong>V</strong> to cycle views. Press <strong>E</strong> nearby to interact. Drive with <strong>WASD</strong>, brake with <strong>Space</strong>. Press <strong>Esc</strong> to pause.'
}
$('help').onclick = () =>
  modal(
    'help',
    'FIELD NOTES',
    'How to play',
    '<p>Take the watch, then reach your car and cross the gold gate. Choose a second theft for a bigger payout, or cash out. Getting caught or running out of time loses this bag.</p><p>Use the map (M) to pick an exit. On later jobs the café has the combination clue. Each escape gives you a double. Send it to get the tip for you (Q) or save it to distract patrols in the chase. You can keep two doubles. Visit your safehouse for upgrades.</p><p>' +
      instructions() +
      '</p>',
    [['Begin heist ' + arrow, start]],
    home,
  )
$('sound').onclick = () => {
  const on = toggle()
  $('sound').innerHTML = on ? volume : mute
  $('sound').ariaLabel = on ? 'Mute audio' : 'Enable audio'
  sound()
}
$('full').hidden = !document.fullscreenEnabled
$('full').onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen().catch(() => {})
}
function changeView() {
  if (mode === 'play' && !s.driving) notice(follow.cycle())
}
$('camera').onclick = changeView
$('pause').onclick = pause
$('start').onclick = start
let subject,
  previousDisplay = 0,
  pointerX = 0
const display = $('showfloor')
function preview(item) {
  subject = { ...item, delta: 0, manual: 0 }
  $('piece').textContent = item.title
  $('caption').textContent = item.caption
}
function spin(delta) {
  if (!subject) return
  subject.delta += delta
  subject.manual += delta
}
display.onpointerdown = (e) => {
  display.setPointerCapture(e.pointerId)
  pointerX = e.clientX
}
display.onpointermove = (e) => {
  if (display.hasPointerCapture(e.pointerId)) {
    spin((e.clientX - pointerX) * 0.012)
    pointerX = e.clientX
  }
}
display.onkeydown = (e) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') spin(e.key === 'ArrowLeft' ? -0.27 : 0.27)
}
const club = () => {
  home()
  document.body.className = 'inside'
  $('home').hidden = true
  safehouse(c, modal, home, launch, preview)
}
$('club').onclick = club
$('call').onclick = callCrew
$('mapbox').onclick = plan
$('action').onclick = interact
let failure,
  ready = createWorld($('view'), (message) => {
    $('loading').textContent = message
  })
    .then((w) => {
      world = w
      if (profile) world.resize(1, profile)
    })
    .catch((e) => {
      failure = e
      console.error(e)
    })
function start() {
  return launch(tier(c), false)
}
async function launch(rank, daily = false) {
  if (initializing) return
  if (mode === 'club') home()
  initializing = true
  unlock()
  sound(280, 0.3)
  $('shade').hidden = true
  $('loading').hidden = false
  $('club').disabled = $('start').disabled = $('help').disabled = true
  await ready
  $('club').disabled = $('start').disabled = $('help').disabled = false
  initializing = false
  if (failure) {
    $('loading').innerText = 'Unable to load the city. Reload in a WebGL 2 browser.'
    return
  }
  $('loading').hidden = $('home').hidden = true
  $('hud').hidden = $('pause').hidden = false
  document.body.className = 'play'
  $('action').hidden = true
  $('speed').textContent = $('message').textContent = ''
  p = { x: 1.2, z: 33.7, yaw: c.wins ? -0.276 : 0.845, pitch: -0.107 }
  follow.reset()
  world.hero.reset(p.yaw)
  s.pursuit.clear()
  Object.assign(s, {
    speed: 0,
    steer: 0,
    auto: { ...coupe },
    brake: false,
    driving: false,
    accel: 0,
    slide: 0,
    time: 0,
    used: 0,
    scout: null,
    scouted: false,
    caught: 0,
    shake: 0,
    diversion: 0,
    taken: [],
    opened: 0,
    longWay: false,
    waypoint: null,
    heat: 0,
    decision: false,
    vx: 0,
    vz: 0,
  })
  job = assignment(c, previous, rank, daily)
  // The opening double is an authored lead-in. It has no effect on crew slots or clues.
  s.guide = job.first ? { guide: true, elapsed: 0, x: 2.62, z: 31.99 } : null
  world.setup(job, c)
  remaining = targets[rank].seconds
  errors = hits = notification = cooldown = 0
  stage(job.kind ? 0 : 1)
  notice(
    job.first
      ? 'René  ·  Follow your double. Steal the watch that made him.'
      : job.daily
        ? 'Daily contract  ·  ' + job.stamp
        : targets[rank].title + '  ·  ' + cash(job.value),
    job.first ? 4.7 : 2.9,
  )
  guess = []
  last = []
  resetKeys()
  mode = 'play'
  update(0)
  world.render()
  // The first GPU upload can finish after this frame's timestamp.
  // Start the countdown on the next presented frame.
  prev = null
  $('clock').textContent = clock(remaining)
  lock()
}
function finish(won) {
  const rank = tier(c)
  const pay = won ? settle(c, job, s, remaining, hits, errors) : null
  if (won) {
    previous = job.out
    write('exit', previous)
  }
  sound(won ? 1060 : 140, 0.74)
  modal(
    'end',
    won ? job.exit.name + '  /  ESCAPED' : 'POLICE LOCKDOWN',
    won ? cash(pay.amount) + ' banked' : s.caught >= 1 ? 'Boxed in' : 'Out of time',
    won
      ? '<p>Loot ' +
          cash(pay.total) +
          ' · Damage −' +
          cash(pay.total - pay.payout) +
          '<br>Time +' +
          cash(pay.speed) +
          ' · Bonuses +' +
          cash(pay.daily + pay.bonus) +
          '</p><p><strong>' +
          cash(c.balance) +
          '</strong> in your safehouse. ' +
          (tier(c) > rank ? targets[tier(c)].rank + ' unlocked. ' : '') +
          (c.wins === 1
            ? `The watch left a double of you. ${touch ? 'Tap the crew button' : 'Press Q'} to send it to the café or save it for a police diversion.`
            : 'Heat ' + c.heat + '/3. Police will block this exit next time.') +
          '</p>' +
          (c.stored ? '' : '<p>Storage unavailable. Progress is temporary.</p>')
      : '<p>You lost ' +
          cash(haul(s, c, hits, errors).payout) +
          ' from this job. Your ' +
          cash(c.balance) +
          ' at home is safe.</p><p>' +
          (s.caught >= 1
            ? 'Keep above 30 km/h near a patrol or send a crew car.'
            : 'Try leaving after one theft or taking the shortest exit.') +
          '</p>',
    [
      ['Safehouse', club, 'outline'],
      [won ? 'Next job ' + arrow : 'Retry ' + arrow, won ? start : () => launch(job.level, job.daily)],
    ],
    home,
  )
}
function plan() {
  if (mode !== 'play' || s.decision) return
  itinerary(
    modal,
    job,
    s,
    p,
    (out, via) => {
      setExit(job, out)
      s.waypoint = via && !s.longWay ? relay(job) : null
      world.retarget(job)
      stage(s.stage)
      resume()
    },
    resume,
  )
}
function take() {
  sound(1100, 0.56)
  s.taken.push(job.goods[s.taken.length])
  s.heat = Math.min(
    5,
    1 + Math.floor(job.level / 2) + c.heat + s.taken.length - 1 + Number(s.taken.some((v) => v.event)),
  )
  s.opened = 0
  s.decision = true
  s.guide = null
  stage(2)
  if (mode === 'safe') resume()
}
function risk() {
  s.decision = false
  const next = job.goods[s.taken.length]
  const options = [
    ['Get to the car', resume],
    [
      'Plan exit',
      () => {
        mode = 'play'
        plan()
      },
      'outline',
    ],
  ]
  if (next)
    options.push([
      'Risk it  +' + cash(next.value),
      () => {
        Object.assign(job, next)
        world.select(job)
        guess = []
        last = []
        stage(1)
        resume()
        notice(next.target.name + '  ·  ' + targets[next.kind].title)
      },
      'outline',
    ])
  modal(
    'risk',
    clock(remaining) + ' LEFT   /   HEAT ' + s.heat + ' OF 5',
    cash(haul(s, c, hits, errors).payout) + ' in the bag',
    (job.first && s.taken.length === 1
      ? '<p>René  ·  “Get out with the watch and that double works for you. Your car is by Café Marais.”</p>'
      : '') +
      '<p>Escape via <strong>' +
      job.exit.name +
      '</strong> to bank it. ' +
      (next
        ? 'Or risk the bag and raise the alarm for another theft.</p><p><strong>' +
          targets[next.kind].title +
          '</strong> · ' +
          next.target.name +
          ' · ' +
          Math.round(distance(p, next.target)) +
          ' m' +
          (next.event ? '<br>' + next.event + ' · 50% premium' : '')
        : 'All four shops cleared.') +
      '</p>',
    options,
  )
}
function callCrew() {
  if (mode !== 'play' || s.diversion > 0 || s.used >= c.crew.length) return
  if (s.stage === 0) {
    const member = c.crew[s.used++]
    s.scout = { x: 2.1, z: 17.4, elapsed: 0, member }
    stage(1)
    sound(710)
    notice('Your double will get the tip. Go straight to ' + job.target.name + '.')
    return
  }
  if (s.stage !== 3) return
  if (s.pursuit.summon(s.auto, c.crew[s.used], job, c.owned.includes('decoy'))) {
    s.used++
    s.diversion = c.owned.includes('decoy') ? 12 : 8
    sound(840)
    notice('Crew dispatched  ·  Patrols diverted')
  }
}
function interact() {
  if (mode !== 'play' || s.stage === 3 || s.decision) return
  if (s.driving) {
    if (Math.abs(s.speed) > 2.6) return notice('Brake to get out')
    const spot = parkingSpot(p, world.streetFurniture)
    if (!spot) return notice('Move clear of the wall')
    p = spot
    s.driving = false
    s.speed = s.accel = s.steer = s.slide = s.vx = s.vz = 0
    s.brake = false
    follow.reset()
    world.hero.reset(p.yaw)
    motor(0, false)
    $('speed').textContent = ''
    stage(s.stage)
    return
  }
  const near = distance(p, goal) <= 3.15
  if ((!near || s.stage === 2) && distance(p, s.auto) <= 3.4) {
    s.driving = true
    p = s.auto
    cameraYaw = p.yaw
    world.hero.root.visible = false
    world.camera.fov = 65
    world.camera.updateProjectionMatrix()
    if (s.stage === 2) {
      s.pursuit.start(job, s.heat, s.auto)
      stage(3)
      notice(
        s.used < c.crew.length
          ? (touch ? 'Tap Crew' : 'Q') + '  ·  Divert the patrols'
          : 'Keep moving. Follow the gold route.',
      )
    } else stage(s.stage)
    motor(0, true)
    return
  }
  if (!near) return
  sound(620)
  $('action').hidden = true
  if (!s.stage) {
    stage(1)
    modal(
      'intel',
      'CAFÉ MARAIS  /  PRIVATE',
      job.target.name,
      '<p>“They moved ' +
        targets[job.kind].title +
        ' here. Use these digits once each.”</p><div class="digits">' +
        job.clue.map((n) => '<b>' + n + '</b>').join('') +
        '</div><p>' +
        clue() +
        ' The note stays with you.</p>',
      [['Find the vault ' + arrow, resume]],
    )
  } else if (s.stage === 1) {
    if (job.kind && s.scout && !s.scouted) return notice('Waiting for the café tip…')
    if (job.kind) vault()
    else take()
  }
}
function clue() {
  const fixed = [job.known]
  if (c.owned.includes('dial') || s.scouted) fixed.push((job.known + 1) % job.code.length)
  if (c.owned.includes('dial') && s.scouted && job.code.length === 4) fixed.push((job.known + 2) % 4)
  const others = job.code.filter((_, i) => !fixed.includes(i)),
    sorted = [...others].sort((a, b) => a - b)
  const order = others.map(
    (v) => (others.length === 3 ? ['lowest', 'middle', 'highest'] : ['lower', 'higher'])[sorted.indexOf(v)],
  )
  return (
    fixed.map((i) => 'Slot ' + (i + 1) + ' is <strong>' + job.code[i] + '</strong>.').join(' ') +
    (others.length > 1 ? ' Fill the gaps left to right, <strong>' + order.join(' → ') + '</strong>.' : '')
  )
}
function vault() {
  prev = null
  modal(
    'safe',
    'SAFE   /   ' + clock(remaining),
    'Crack the safe',
    '<p>Use <strong>' +
      job.clue.join(' · ') +
      '</strong> once each. ' +
      clue() +
      '</p><div class="digits" id="digits"></div><p id="feedback"></p><div class="keys">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, 'Open']
        .map((n) => '<button class="' + (n === 'Open' ? 'gold enter' : '') + '">' + n + '</button>')
        .join('') +
      '</div>',
    [],
    resume,
  )
  document.querySelectorAll('.keys button').forEach((b) => (b.onclick = () => digit(b.innerText)))
  showGuess()
}
function showGuess() {
  $('digits').innerHTML = job.code.map((_, i) => '<b>' + (guess[i] ?? '·') + '</b>').join('')
  $('feedback').innerHTML = last.length
    ? 'Last try &nbsp; ' +
      last
        .map(
          ([n, g]) =>
            '<strong style="color:' + (g === 'hit' ? '#8ddaad' : '#ff9377') + '">' + n + '</strong>',
        )
        .join(' &nbsp; ') +
      ' &nbsp; Green is correct.'
    : 'Wrong codes cost 8% of the haul.'
}
function digit(n) {
  if (mode !== 'safe') return
  sound(790, 0.08)
  if (n === '⌫') guess.pop()
  else if (n === 'Open') {
    if (guess.length !== job.code.length) {
      $('feedback').innerText = 'Enter ' + job.code.length + ' digits.'
      return
    }
    const result = grade(job.code, guess)
    if (result.every((x) => x === 'hit')) {
      take()
      return
    }
    last = guess.map((n, i) => [n, result[i]])
    guess = []
    errors++
    sound(140, 0.36)
  } else if (guess.length < job.code.length) guess.push(Number(n))
  showGuess()
}
let drag = null,
  dragX = 0,
  dragY = 0
$('view').onpointerdown = (e) => {
  if (mode === 'play') {
    if (e.pointerType === 'mouse') {
      if (!$('action').hidden) {
        interact()
        return
      }
      lock()
    }
    drag = e.pointerId
    dragX = e.clientX
    dragY = e.clientY
    $('view').setPointerCapture(e.pointerId)
  }
}
$('view').onpointerup = $('view').onpointercancel = () => (drag = null)
function look(dx, dy) {
  if (mode !== 'play' || s.driving) return
  p.yaw += dx
  p.pitch = T.MathUtils.clamp(p.pitch - dy, -1.08, 0.29)
}
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement) look(e.movementX * 0.0024, e.movementY * 0.0024)
})
$('view').onpointermove = (e) => {
  if (!document.pointerLockElement && e.pointerId === drag) {
    look((e.clientX - dragX) * 0.005, (e.clientY - dragY) * 0.005)
    dragX = e.clientX
    dragY = e.clientY
  }
}
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && mode === 'play') pause()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
window.onblur = () => {
  resetKeys()
  pause()
}
window.onkeydown = (e) => {
  if (e.repeat) return
  if (mode === 'safe') {
    if (e.code === 'KeyP') return pause()
    if (/^\d$/.test(e.key)) digit(e.key)
    if (e.key === 'Backspace') digit('⌫')
    if (e.key === 'Enter') {
      e.preventDefault()
      digit('Open')
    }
    if (e.key === 'Escape') resume()
    return
  }
  if (e.key === 'Escape' || e.code === 'KeyP') {
    if (mode === 'paused') unpause()
    else if (['help', 'end', 'club'].includes(mode)) home()
    else if (['plan', 'risk', 'intel'].includes(mode)) resume()
    else if (mode === 'play') pause()
    return
  }
  if (mode === 'intel' && e.key === 'Enter') {
    e.preventDefault()
    resume()
    return
  }
  if (mode !== 'play') return
  if (e.code === 'Space') e.preventDefault()
  keys[e.code] = true
  if (e.code === 'KeyE') interact()
  if (e.code === 'KeyV') changeView()
  if (e.code === 'KeyM') plan()
  if (e.code === 'KeyQ') callCrew()
}
window.onkeyup = (e) => (keys[e.code] = false)
const stick = $('stick')
function moveStick(e) {
  const b = stick.getBoundingClientRect()
  let x = (e.clientX - b.left - 57) / 45,
    y = (e.clientY - b.top - 57) / 45,
    k = Math.max(1, Math.hypot(x, y))
  joyX = x / k
  joyY = -y / k
  stick.firstChild.style.transform = 'translate(' + joyX * 39 + 'px,' + -joyY * 39 + 'px)'
}
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId)
  moveStick(e)
}
stick.onpointermove = (e) => {
  if (stick.hasPointerCapture(e.pointerId)) moveStick(e)
}
stick.onpointercancel = stick.onpointerup = () => {
  joyX = joyY = 0
  stick.firstChild.style.transform = ''
}
$('sprint').onpointerdown = (e) => {
  e.target.setPointerCapture(e.pointerId)
  keys.Space = keys.ShiftLeft = true
}
$('sprint').onpointerup = $('sprint').onpointercancel = () => (keys.Space = keys.ShiftLeft = false)

let cameraYaw = 0
function crash() {
  if (cooldown > 0) return
  hits++
  cooldown = 1.2
  s.shake = 0.29
  sound(450, 0.48, 0.65, true)
  if (s.taken.length) {
    stage(s.stage)
    notice('Impact   −' + (c.owned.includes('liner') ? 3 : 6) + '%')
  } else notice('Impact · Case damaged')
}
const down = (a, b) => Number(!!keys[a]) - Number(!!keys[b])
const ax = (a, b, j) => T.MathUtils.clamp(down(a, b) + j, -1, 1)
function update(dt) {
  const driving = s.driving,
    cam = world.camera
  if (s.guide) {
    const guide = s.guide
    guide.elapsed += dt
    const k = Math.min(1, guide.elapsed / 3.23)
    guide.x = 2.62 + 9.7 * k
    guide.z = 31.99 - 5.45 * k * (2 - k)
    guide.angle = Math.atan2(9.7, -10.9 * (1 - k))
    if (guide.elapsed >= 3.23 || driving) s.guide = null
  }
  if (s.scout) {
    const a = s.scout
    a.elapsed += dt
    const k = Math.min(1, a.elapsed / 2.9)
    a.x = 2.1 - 9.354 * k
    a.z = 17.4 - 4.55 * k
    if (k >= 1 && !s.scouted) {
      s.scouted = true
      notice('Tip received  ·  An extra digit is marked at the safe.')
    }
    if (a.elapsed > 5) s.scout = null
  }
  if (s.stage === 2) s.opened += dt
  const horizontal = ax('KeyD', 'KeyA', joyX),
    vertical = ax('KeyW', 'KeyS', joyY)
  cooldown -= dt
  if (!driving) {
    look(down('ArrowRight', 'ArrowLeft') * dt * 2, down('ArrowDown', 'ArrowUp') * dt * 1.5)
    const speed = keys.ShiftLeft || keys.ShiftRight ? 7.1 * (c.owned.includes('shoes') ? 1.18 : 1) : 3.55
    const m = (s.decision ? 0 : speed) / Math.max(1, Math.hypot(horizontal, vertical))
    const x = p.x,
      z = p.z
    s.vx = T.MathUtils.damp(s.vx, m * (Math.sin(p.yaw) * vertical + Math.cos(p.yaw) * horizontal), 17, dt)
    s.vz = T.MathUtils.damp(s.vz, m * (-Math.cos(p.yaw) * vertical + Math.sin(p.yaw) * horizontal), 17, dt)
    p.x += s.vx * dt
    p.z += s.vz * dt
    resolve(p, false, { x, z })
    for (const b of world.streetFurniture) {
      const d = distance(p, b),
        clearance = 0.18 + (b.radius ?? 0.21)
      if (d > 0 && d < clearance) {
        p.x = b.x + ((p.x - b.x) * clearance) / d
        p.z = b.z + ((p.z - b.z) * clearance) / d
      }
    }
    if (nearCar(p, s.auto)) {
      if (!nearCar({ x, z: p.z }, s.auto)) p.x = x
      else if (!nearCar({ x: p.x, z }, s.auto)) p.z = z
      else {
        p.x = x
        p.z = z
      }
    }
    // The table and chairs form one solid terrace beside the café.
    if (p.x < -7.66 && p.x > -9.16 && p.z > 11.76 && p.z < 19.22) {
      if (x >= -7.66 || x <= -9.16) p.x = x
      else p.z = z
    }
    const dx = p.x - x,
      dz = p.z - z
    follow.update(cam, p, dt, dt ? Math.hypot(dx, dz) / dt : 0, world.streetFurniture, s.auto)
    const hero = world.hero
    if (hero.move(dt, p, dx, dz, ground(p.x, p.z), s.taken.length > 0)) sound(390, 0.2, 0.25, true)
    hero.root.visible = true

    if (s.stage === 2 && s.opened < 1.7) {
      hero.root.visible = false
      const focus = new T.Vector3(Math.sign(job.target.x) * 11.27, 1.66, job.target.z)
      const a = T.MathUtils.smoothstep(s.opened, 1.2, 1.7)
      cam.position.lerp(focus, 1 - a)
      const film = new T.Quaternion().setFromEuler(
        new T.Euler(-0.076, (-Math.sign(job.target.x) * Math.PI) / 2, 0, 'YXZ'),
      )
      cam.quaternion.slerp(film, 1 - a)
    }
    if (s.decision && s.opened >= 1.7) {
      risk()
      return
    }
    const near = distance(p, goal) <= 3.15
    $('action').hidden = s.decision || (!near && distance(p, s.auto) > 3.4)
    if (!$('action').hidden)
      $('action').textContent =
        (touch ? '' : '[ E ]   ') +
        (!near || s.stage === 2
          ? 'Enter car'
          : s.stage === 0
            ? 'Take the tip'
            : job.kind
              ? 'Open safe'
              : 'Take watch')
  } else {
    drive(
      s,
      dt,
      vertical || down('ArrowUp', 'ArrowDown'),
      horizontal || down('ArrowRight', 'ArrowLeft'),
      keys.Space,
      world,
      c,
      crash,
    )
    $('action').hidden = s.stage === 3 || Math.abs(s.speed) > 2.6
    if (!$('action').hidden) $('action').textContent = (touch ? '' : '[ E ]   ') + 'Get out'
    if (s.stage === 3) {
      s.pursuit.tick(dt, s, job)
      $('wanted').textContent = s.diversion
        ? 'DIVERSION  ' + Math.ceil(s.diversion) + 's'
        : s.caught > 0
          ? 'ARREST  ' + Math.ceil(s.caught * 100) + '%'
          : 'PURSUIT  ·  ' + s.pursuit.cars.length
      $('wanted').classList.toggle('danger', s.caught > 0)
      $('call').hidden = s.used >= c.crew.length || s.diversion > 0
      $('call').textContent = (touch ? '' : 'Q  ·  ') + 'Crew ×' + (c.crew.length - s.used)
      if (s.caught >= 1) {
        finish(false)
        return
      }
    }
    const siren = s.pursuit.cars.reduce(
      (level, car) => Math.max(level, 1 - T.MathUtils.smoothstep(distance(car, p), 6, 36)),
      0,
    )
    motor(s.speed, true, siren, Math.abs(s.slide))
    const stiffness = T.MathUtils.smoothstep(Math.abs(s.speed), 6, 31)
    cam.fov = T.MathUtils.damp(cam.fov, 64 + stiffness * 9, 5, dt)
    cam.updateProjectionMatrix()
    s.shake = Math.max(0, s.shake - dt)
    cameraYaw = T.MathUtils.damp(cameraYaw, p.yaw, 9, dt)
    let d = 6.15
    // Pull the chase camera forward when backing up against a building.
    for (let i = 1; i < 6.15; i += 0.25) {
      let q = { x: p.x - Math.sin(cameraYaw) * i, z: p.z + Math.cos(cameraYaw) * i }
      if (resolve(q, true)) {
        d = i
        break
      }
    }
    cam.position.set(p.x - Math.sin(cameraYaw) * d, 2.9 + (6.15 - d) * 0.36, p.z + Math.cos(cameraYaw) * d)
    cam.position.y += 0.28 * stiffness + s.shake * 0.23 * Math.sin(s.shake * 69)
    cam.rotation.set(
      -0.264 - (6.15 - d) * 0.065 + 0.013 * s.accel,
      -cameraYaw,
      0.012 * s.steer * stiffness + s.shake * 0.049 * Math.cos(s.shake * 51),
      'YXZ',
    )
    label($('speed'), (s.speed < -0.1 ? 'R  ' : '') + Math.round(Math.abs(s.speed) * 3.6) + ' km/h')
    if (s.stage === 3 && distance(goal, p) < 6) {
      if (s.waypoint) {
        s.longWay = true
        s.waypoint = null
        stage(3)
        notice('Courier met · +25% on escape')
        sound(1020)
        return
      }
      finish(true)
      return
    }
  }
  cam.updateMatrixWorld()
  // Keep passing cars and cloth on the same clock as contact response.
  // Wall time can jump forward when returning from a modal or hidden tab.
  s.time += dt
  world.tick(s.time, dt, s)
  let aim = goal
  if (driving) {
    const nav = directions(p, goal, job.block)
    s.path = nav.path
    if (s.stage === 3) {
      aim = nav.aim
      label($('tip'), nav.instruction || tip())
    }
  }
  const dir = Math.atan2(aim.x - p.x, p.z - aim.z) - (driving ? cameraYaw : p.yaw)
  const delta = Math.atan2(Math.sin(dir), Math.cos(dir))
  const ndc = new T.Vector3(aim.x, driving ? 3 : 2.3, aim.z).project(cam)
  const edge = Math.abs(delta) > Math.PI * 0.5 || Math.abs(ndc.x) > 0.88
  const marker = $('marker')
  marker.style.left = (edge ? (delta > 0 ? 94 : 6) : 50 + ndc.x * 50) + '%'
  marker.style.top = (edge ? 50 : T.MathUtils.clamp(50 - ndc.y * 50, 25, 72)) + '%'
  label(
    marker.querySelector('span'),
    (edge && delta < 0 ? '‹ ' : '') + Math.round(distance(p, aim)) + 'm' + (edge && delta > 0 ? ' ›' : ''),
  )
  marker.hidden =
    (!driving && !$('action').hidden && distance(goal, p) < 3.16) || (s.stage === 2 && s.opened < 1.7)
  map(p, s.stage, goal, job, s.auto, s)
}
const map = streetMap($('map'))
let prev = performance.now()
function loop(now) {
  requestAnimationFrame(loop)
  const elapsed = prev === null ? 0 : Math.max(0, (now - prev) / 1000)
  prev = now
  if (mode === 'club' && subject) {
    const delta = (now - previousDisplay) * 0.001
    if (delta >= 1 / 32) {
      previousDisplay = now
      $('spin').textContent = failure
        ? 'WebGL 2 unavailable'
        : world
          ? 'Drag to rotate'
          : $('loading').textContent
      if (world) world.display(display.getBoundingClientRect(), subject, c, Math.min(0.06, delta))
    }
    return
  }
  if (mode !== 'play' && mode !== 'safe') return
  remaining = Math.max(0, remaining - elapsed)
  label($('clock'), clock(remaining))
  $('clock').style.color = remaining < 30 ? '#ff8060' : ''
  if (remaining === 0) {
    finish(false)
    return
  }
  if (mode === 'safe') {
    label($('panel').querySelector('.kicker'), 'SAFE   /   ' + clock(remaining))
    return
  }
  if (notification > 0 && (notification -= elapsed) <= 0) $('message').textContent = ''
  update(Math.min(0.075, elapsed))
  world.render()
  if (profile === 0) {
    const next = adaptive.observe(elapsed)
    if (next !== undefined) world.resize(next, profile)
  }
}
requestAnimationFrame(loop)
