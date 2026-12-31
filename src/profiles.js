// Pixel ceilings include HiDPI screens. Auto uses a sustained frame-time
// trend and gives the browser time to settle after an allocation.
export const modes = ['Auto', 'Quality', 'Performance']
export function resolution(width, height, ratio, mode, scale) {
  const pixels = [2600000, 4210000, 1260000][mode]
  const automatic = mode === 0 ? scale : 1
  const dpr = Math.min(ratio, mode === 2 ? 1.25 : 2, Math.sqrt(pixels / (width * height))) * automatic
  return {
    w: Math.max(1, Math.floor(width * dpr)),
    h: Math.max(1, Math.floor(height * dpr)),
    reflection: mode === 2 ? 0 : mode === 1 ? 0.49 : scale > 0.72 ? 0.36 : 0,
    optical: mode === 2 ? 0.54 : mode === 1 ? 1 : scale,
  }
}

export function adaptiveResolution() {
  let scale = 1,
    fast = 0,
    slow = 0,
    stalled = 0,
    total = 0,
    n = 0
  const reset = () => {
    scale = 1
    fast = slow = total = n = stalled = 0
  }
  const observe = (dt) => {
    if (!Number.isFinite(dt) || dt <= 0) return
    // A single upload or a tab switch should not cost resolution. Repeated
    // long frames, however, must be able to turn the reflection pass off.
    stalled = dt > 0.085 ? stalled + 1 : 0
    if (stalled >= 6) {
      fast = slow = total = n = stalled = 0
      if (scale <= 0.68) return
      return (scale = Math.max(0.68, scale - 0.16))
    }
    if (dt > 0.2) return
    total += dt
    if (++n < 42) return
    const avg = total / n
    total = 0
    n = 0
    slow = avg > 1 / 40 ? slow + 1 : 0
    fast = avg < 1 / 54 ? fast + 1 : 0
    if (slow >= 2 || avg > 1 / 26) {
      if (scale <= 0.68) return
      scale = Math.max(0.68, scale - 0.08)
    } else if (fast >= 5 && scale < 1) {
      scale = Math.min(1, scale + 0.04)
    } else return
    fast = slow = 0
    return scale
  }
  return { observe, reset }
}
