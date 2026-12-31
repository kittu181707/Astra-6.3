let ctx,
  bus,
  engine,
  police,
  distanceGain,
  tire,
  idle,
  enabled = true,
  noise
export function unlock() {
  if (!ctx) {
    ctx = new AudioContext()
    bus = ctx.createGain()
    bus.connect(ctx.destination)
    bus.gain.value = enabled ? 0.4 : 0
    engine = ctx.createOscillator()
    engine.type = 'sawtooth'
    idle = ctx.createGain()
    idle.gain.value = 0
    const filter = ctx.createBiquadFilter()
    filter.frequency.value = 240
    engine.connect(filter).connect(idle).connect(bus)
    engine.start()
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    // Keep distance and tyre noise independent of the engine's rev envelope.
    police = ctx.createOscillator()
    distanceGain = ctx.createGain()
    distanceGain.gain.value = 0
    police.connect(distanceGain).connect(bus)
    police.start()
    const friction = ctx.createBufferSource()
    friction.buffer = noise
    friction.loop = true
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 1670
    band.Q.value = 1.6
    tire = ctx.createGain()
    tire.gain.value = 0
    friction.connect(band).connect(tire).connect(bus)
    friction.start()
  }
  if (ctx.state === 'suspended') ctx.resume()
}
export function toggle() {
  enabled = !enabled
  unlock()
  bus.gain.value = enabled ? 0.4 : 0
  return enabled
}
export function sound(f = 900, d = 0.12, level = 0.13, rough = false) {
  if (!ctx || !enabled) return
  const t = ctx.currentTime,
    env = ctx.createGain()
  env.gain.setValueAtTime(level, t)
  env.gain.exponentialRampToValueAtTime(0.0001, t + d)
  env.connect(bus)
  if (rough) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    filter.frequency.value = f
    src.buffer = noise
    src.connect(filter).connect(env)
    src.start()
    src.stop(t + d)
  } else {
    const src = ctx.createOscillator()
    src.frequency.value = f
    src.frequency.exponentialRampToValueAtTime(f * 0.58, t + d)
    src.connect(env)
    src.start()
    src.stop(t + d)
  }
}
export function motor(speed, on, proximity = 0, slip = 0) {
  if (!ctx) return
  const t = ctx.currentTime,
    v = Math.abs(speed)
  const rpm = 35 + v * 5.35 - (v >= 9 ? 18 : 0) - (v >= 17 ? 23 : 0) - (v >= 24 ? 16 : 0)
  engine.frequency.setTargetAtTime(rpm, t, 0.078)
  police.frequency.setTargetAtTime(640 + 198 * Math.sin(t * 4.37), t, 0.046)
  distanceGain.gain.setTargetAtTime(on ? 0.057 * proximity * proximity : 0, t, 0.145)
  tire.gain.setTargetAtTime(on ? 0.061 * Math.max(0, Math.min(5, slip - 1.34)) : 0, t, 0.059)
  idle.gain.setTargetAtTime(on ? 0.155 : 0, ctx.currentTime, 0.058)
}
