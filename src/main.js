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
import { contract, grade, score, cafe, coupe, distance, resolve } from './rules.js'
import { createFollow, ground } from './follow.js'
import { createWorld } from './world.js'
import { unlock, toggle, sound, motor } from './audio.js'
const $ = (id) => document.getElementById(id)
const icons = { camera, arrow, book, cup, pause: pauseIcon, full, volume, diamond }
document
  .querySelectorAll('[data-i]')
  .forEach((el) => el.replaceWith(document.createRange().createContextualFragment(icons[el.dataset.i])))
const follow = createFollow()
$('view').addEventListener(
  'wheel',
  (e) => {
    if (mode === 'play' && s.stage < 3) follow.adjust(e.deltaY)
  },
  { passive: true },
)
const cash = (n) => '€' + n.toLocaleString('en-US')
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
let best = read('best', 0),
  previous = read('exit', -1)
$('best').innerText = best ? cash(best) : '—'
const keys = {},
  touch = matchMedia('(pointer:coarse)').matches
const s = { stage: 0, auto: { ...coupe }, speed: 0, steer: 0 }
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
const level = ['The informant', 'The vault', 'The getaway', 'The escape']
const hints = [
  'Collect the tip at the café table.',
  'Go inside and open the safe.',
  'Return to the green coupe.',
  'Drive through the gold gate.',
]
function notice(text) {
  $('message').textContent = text
  notification = 2.9
}
function stage(n) {
  s.stage = n
  goal = [cafe, job.target, s.auto, job.exit][n]
  $('chapter').innerText = '0' + (n + 1) + ' / 04   ·   ' + level[n].toUpperCase()
  $('goal').innerText = goal.name || 'Getaway car'
  $('tip').innerText = hints[n]
  $('controls').innerHTML =
    n === 3
      ? '<kbd>W S</kbd> Gas / reverse <kbd>A D</kbd> Steer <kbd>Space</kbd> Brake'
      : '<kbd>WASD</kbd> Move <kbd>Shift</kbd> Run <kbd>Mouse</kbd> Orbit <kbd>V</kbd> View <kbd>E</kbd> Interact'
  showControls()
  $('camera').hidden = n === 3
  if (n === 3) {
    world.hero.root.visible = false
    world.camera.fov = 65
    world.camera.updateProjectionMatrix()
  }
  $('sprint').innerText = n === 3 ? 'BRAKE' : 'RUN'
  if (n === 3)
    notice(
      previous === -1 ? 'Avoid the red roadblock on the map.' : 'Police sealed your last escape route.',
    )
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
  $('best').innerText = best ? cash(best) : '—'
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
  mode = 'play'
  $('shade').hidden = true
  resetKeys()
  lock()
}
function pause() {
  if (mode !== 'play') return
  modal(
    'paused',
    'PARIS   /   ' + clock(remaining),
    'Heist paused',
    '<p>' + hints[s.stage] + '</p><p>' + instructions() + '</p>',
    [
      ['Quit heist', home, 'outline'],
      ['Resume', resume],
    ],
    resume,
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
    '<p>Four minutes. Find the gold marker at <strong>Café Marais</strong>. Your contact has the vault location and three digits in an unknown order.</p><p>Crack the safe, return to your coupe and drive through the <strong>gold gate</strong>. Avoid the red police line. Crashes and wrong codes cut your take.</p><p>' +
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
  if (mode === 'play' && s.stage !== 3) notice(follow.cycle())
}
$('camera').onclick = changeView
$('pause').onclick = pause
$('start').onclick = start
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
async function start() {
  if (initializing) return
  initializing = true
  unlock()
  sound(280, 0.3)
  $('shade').hidden = true
  $('loading').hidden = false
  $('start').disabled = $('help').disabled = true
  await ready
  $('start').disabled = $('help').disabled = false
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
  p = { x: 0, z: 24, yaw: -0.178, pitch: -0.081 }
  follow.reset()
  world.hero.reset(p.yaw)
  Object.assign(s, { speed: 0, steer: 0, auto: { ...coupe }, brake: false })
  job = contract(previous)
  world.setup(job)
  stage(0)
  remaining = 240
  errors = hits = notification = cooldown = 0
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
  const amount = score(remaining, hits, errors),
    record = won && amount > best
  if (won) {
    previous = job.out
    write('exit', previous)
    if (record) {
      best = amount
      write('best', best)
    }
  }
  sound(won ? 1060 : 140, 0.74)
  modal(
    'end',
    won ? (record ? 'NEW PERSONAL BEST' : 'GOLD SECURED') : 'POLICE LOCKDOWN',
    won ? 'Clean getaway' : 'Out of time',
    won
      ? '<p>You escaped via ' +
          job.exit.name +
          '. The police will guard that road next time.</p><p>Gold <strong>€50,000</strong><br>Time bonus <strong>+' +
          cash(Math.floor(remaining) * 100) +
          '</strong><br>Crashes and missed codes <strong>−' +
          cash(hits * 1500 + errors * 2000) +
          '</strong></p><h2>' +
          cash(amount) +
          '</h2>'
      : '<p>The exits are sealed. Try another route on a fresh job.</p>',
    [
      ['Menu', home, 'outline'],
      ['Play again ' + arrow, start],
    ],
  )
}
function interact() {
  if (mode !== 'play' || s.stage === 3 || distance(p, goal) > 3.15) return
  sound(620)
  $('action').hidden = true
  if (s.stage === 0) {
    stage(1)
    modal(
      'intel',
      'CAFÉ MARAIS   /   PRIVATE',
      'The tip',
      '<p>“The gold is inside <strong>' +
        job.target.name +
        '</strong>. I caught three digits, but missed the order.”</p><div class="digits">' +
        job.clue.map((n) => '<b>' + n + '</b>').join('') +
        '</div><p>The ' +
        ['first', 'middle', 'last'][job.known] +
        ' digit is <strong>' +
        job.code[job.known] +
        '</strong>. The note will appear at the safe.</p>',
      [['Find the vault ' + arrow, resume]],
    )
  } else if (s.stage === 1) vault()
  else {
    stage(3)
    p = s.auto
    if (job.exit.z > 0) p.yaw = Math.PI
    cameraYaw = p.yaw
    motor(0, true)
  }
}
function vault() {
  const others = job.code.filter((_, i) => i !== job.known)
  modal(
    'safe',
    'SAFE   /   ' + clock(remaining),
    'Crack the safe',
    '<p>Use <strong>' +
      job.clue.join(' · ') +
      '</strong> once each. The ' +
      ['first', 'middle', 'last'][job.known] +
      ' digit is <strong>' +
      job.code[job.known] +
      '</strong>. Read the other two from left to right, <strong>' +
      (others[0] < others[1] ? 'lower first' : 'higher first') +
      '</strong>.</p><div class="digits" id="digits"></div><p id="feedback"></p><div class="keys">' +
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
  $('digits').innerHTML = [0, 1, 2].map((i) => '<b>' + (guess[i] ?? '·') + '</b>').join('')
  $('feedback').innerHTML = last.length
    ? 'Last try &nbsp; ' +
      last
        .map(
          ([n, g]) =>
            '<strong style="color:' + (g === 'hit' ? '#8ddaad' : '#ff9377') + '">' + n + '</strong>',
        )
        .join(' &nbsp; ') +
      ' &nbsp; Green is correct.'
    : 'Each wrong code costs €2,000.'
}
function digit(n) {
  if (mode !== 'safe') return
  sound(790, 0.08)
  if (n === '⌫') guess.pop()
  else if (n === 'Open') {
    if (guess.length !== 3) {
      $('feedback').innerText = 'Enter three digits.'
      return
    }
    const result = grade(job.code, guess)
    if (result.every((x) => x === 'hit')) {
      sound(1100, 0.56)
      s.opened = 0
      stage(2)
      resume()
      notice('€50,000 in gold secured. Get to the car.')
      return
    }
    last = guess.map((n, i) => [n, result[i]])
    guess = []
    errors++
    sound(140, 0.36)
  } else if (guess.length < 3) guess.push(Number(n))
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
  if (mode !== 'play' || s.stage === 3) return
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
window.onblur = () => {
  resetKeys()
  pause()
}
window.onkeydown = (e) => {
  if (e.repeat) return
  if (mode === 'safe') {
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
    if (mode === 'paused') resume()
    else if (mode === 'help') home()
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
  sound(450, 0.48, 0.65, true)
  notice('Impact   −€1,500')
}
const down = (a, b) => Number(!!keys[a]) - Number(!!keys[b])
const ax = (a, b, j) => T.MathUtils.clamp(down(a, b) + j, -1, 1)
function update(dt) {
  const driving = s.stage === 3,
    cam = world.camera
  if (s.stage === 2) s.opened += dt
  const horizontal = ax('KeyD', 'KeyA', joyX),
    vertical = ax('KeyW', 'KeyS', joyY)
  cooldown -= dt
  if (!driving) {
    look(down('ArrowRight', 'ArrowLeft') * dt * 2, down('ArrowDown', 'ArrowUp') * dt * 1.5)
    const speed = keys.ShiftLeft || keys.ShiftRight ? 7.1 : 3.55
    const m = (speed * dt) / Math.max(1, Math.hypot(horizontal, vertical))
    const x = p.x,
      z = p.z
    p.x += m * (Math.sin(p.yaw) * vertical + Math.cos(p.yaw) * horizontal)
    p.z += m * (-Math.cos(p.yaw) * vertical + Math.sin(p.yaw) * horizontal)
    resolve(p, false, { x, z })
    for (const b of world.streetFurniture) {
      let d = distance(p, b)
      if (d > 0 && d < 0.39) {
        p.x = b.x + ((p.x - b.x) * 0.39) / d
        p.z = b.z + ((p.z - b.z) * 0.39) / d
      }
    }
    if (Math.abs(p.x - s.auto.x) < 1.14 && Math.abs(p.z - s.auto.z) < 2.29) {
      if (Math.abs(x - s.auto.x) >= 1.14) p.x = x
      else p.z = z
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
    if (hero.move(dt, p, dx, dz, ground(p.x, p.z), s.stage === 2)) sound(390, 0.2, 0.25, true)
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
    const near = distance(p, goal) <= 3.15
    $('action').hidden = !near
    if (near)
      $('action').textContent =
        (touch ? '' : '[ E ]   ') + ['Take the tip', 'Open safe', 'Enter coupe'][s.stage]
  } else {
    let gas = vertical || down('ArrowUp', 'ArrowDown')
    s.steer = T.MathUtils.damp(s.steer, horizontal || down('ArrowRight', 'ArrowLeft'), 10, dt)
    s.brake = keys.Space || gas * s.speed < 0
    if (keys.Space || !gas) s.speed = T.MathUtils.damp(s.speed, 0, keys.Space ? 6 : 1.7, dt)
    else s.speed = T.MathUtils.clamp(s.speed + gas * (s.brake ? 24 : 10) * dt, -10, 24)
    p.yaw += s.steer * dt * Math.sign(s.speed) * Math.min(1.96, Math.abs(s.speed) * 0.39)
    const sx = Math.sin(p.yaw),
      cz = Math.cos(p.yaw),
      x = p.x,
      z = p.z
    p.x += sx * s.speed * dt
    p.z -= cz * s.speed * dt
    let blocked = resolve(p, true)
    for (const b of world.streetFurniture) {
      let dx = b.x - p.x,
        dz = b.z - p.z
      if (
        Math.abs(dx * cz + dz * sx) < 1.065 &&
        Math.abs(dx * sx - dz * cz) < 2.15 &&
        distance(p, b) < Math.hypot(b.x - x, b.z - z)
      )
        blocked = true
    }
    for (let b of world.props) {
      if (!b.active || distance(b, p) > 3.1) continue
      if (b.solid) {
        blocked = true
        break
      }
      crash()
      s.speed *= 0.8
      b.active = false
      b.flying = true
      b.velocity = new T.Vector3(sx * s.speed * 0.6, 3.9, -cz * s.speed * 0.6)
    }
    for (let car of world.traffic) if (distance(car.position, p) < 2.55) blocked = true
    if (blocked) {
      if (Math.abs(s.speed) > 3) crash()
      p.x = x
      p.z = z
      s.speed *= -0.32
    }
    motor(s.speed, true)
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
    cam.rotation.set(-0.264 - (6.15 - d) * 0.065, -cameraYaw, 0, 'YXZ')
    $('speed').innerText = (s.speed < -0.1 ? 'R  ' : '') + Math.round(Math.abs(s.speed) * 3.6) + ' km/h'
    if (distance(goal, p) < 6) {
      finish(true)
      return
    }
  }
  cam.updateMatrixWorld()
  world.tick(performance.now() / 1000, dt, s)
  const dir = Math.atan2(goal.x - p.x, p.z - goal.z) - (driving ? cameraYaw : p.yaw)
  const delta = Math.atan2(Math.sin(dir), Math.cos(dir))
  const ndc = new T.Vector3(goal.x, driving ? 3 : 2.3, goal.z).project(cam)
  const edge = Math.abs(delta) > Math.PI * 0.5 || Math.abs(ndc.x) > 0.88
  const marker = $('marker')
  marker.style.left = (edge ? (delta > 0 ? 94 : 6) : 50 + ndc.x * 50) + '%'
  marker.style.top = (edge ? 50 : T.MathUtils.clamp(50 - ndc.y * 50, 25, 72)) + '%'
  marker.querySelector('span').innerText =
    (edge && delta < 0 ? '‹ ' : '') + Math.round(distance(p, goal)) + 'm' + (edge && delta > 0 ? ' ›' : '')
  marker.hidden = !$('action').hidden || (s.stage === 2 && s.opened < 1.7)
  map(p, s.stage, goal, job, s.auto)
}
const map = streetMap($('map'))
let prev = performance.now()
function loop(now) {
  requestAnimationFrame(loop)
  const elapsed = prev === null ? 0 : Math.max(0, (now - prev) / 1000)
  prev = now
  if (mode !== 'play' && mode !== 'safe') return
  remaining = Math.max(0, remaining - elapsed)
  $('clock').innerText = clock(remaining)
  $('clock').style.color = remaining < 30 ? '#ff8060' : ''
  if (remaining === 0) {
    finish(false)
    return
  }
  if (mode === 'safe') {
    $('panel').querySelector('.kicker').innerText = 'SAFE   /   ' + clock(remaining)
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
