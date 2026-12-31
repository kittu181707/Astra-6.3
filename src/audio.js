let ctx,
  bus,
  engine,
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
export function motor(speed, on) {
  if (!ctx) return
  engine.frequency.setTargetAtTime(38 + Math.abs(speed) * 4, ctx.currentTime, 0.085)
  idle.gain.setTargetAtTime(on ? 0.155 : 0, ctx.currentTime, 0.058)
}
