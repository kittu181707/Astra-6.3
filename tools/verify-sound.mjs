// Standalone Web Audio checks in an empty document. Never load the application,
// connect to speakers, request microphone access or store audio from a test.
import { strict as assert } from 'node:assert'
import { readdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const root = new URL('../dist/', import.meta.url)
const mp3 = readdirSync(new URL('assets/', root)).filter(file => file.endsWith('.mp3'))
const assets = Object.fromEntries(mp3.map(name => [
  './assets/' + name,
  readFileSync(new URL('assets/' + name, root)).toString('base64')
]))
const source = readFileSync(new URL('soundscape.js', root), 'utf8')
const browser = await chromium.launch({
  headless: true,
  channel: process.env.AUDIO_BROWSER || 'chrome'
})

try {
  const tab = await browser.newPage()
  const errors = []
  tab.on('pageerror', error => errors.push(error.message))
  await tab.route('**/*', route => route.abort())
  const results = await tab.evaluate(async ({ source, assets }) => {
    const meters = []
    const files = []
    const bytes = new Map(Object.entries(assets).map(([file, raw]) => [
      file, Uint8Array.from(atob(raw), c => c.charCodeAt(0))
    ]))
    window.fetch = async file => {
      file = file.split('?')[0]
      if (!bytes.has(file)) throw Error('Unexpected input ' + file)
      return new Response(bytes.get(file))
    }
    // Scope the test hooks to an in-memory copy, off the production page.
    const inspect = '\nexport function inspect(){return {ctx,world,loops,buffers,position,speak,sample,tone,rush,blocked,clips,weather,callLane,attack,getStrike:()=>stormSource}}'
    const db = value => +(20 * Math.log10(Math.max(value, 1e-9))).toFixed(2)
    function measure(data) {
      let sum = 0, peak = 0
      for (const x of data) {
        sum += x * x
        peak = Math.max(peak, Math.abs(x))
      }
      if (!Number.isFinite(sum)) throw Error('Non-finite samples')
      return { peak: db(peak), rms: db(Math.sqrt(sum / data.length)) }
    }
    function checkBuffers(buffers, sr) {
      for (const [name, data] of buffers) {
        const pcm = data.getChannelData(0)
        const seam = Math.max(...Array.from({ length: data.numberOfChannels }, (_,i) => {
          const samples=data.getChannelData(i)
          return db(Math.abs(samples.at(-1) - samples[0]))
        }))
        files.push({ sr, name, seconds: +data.duration.toFixed(4), seam, ...measure(pcm) })
      }
    }
    for (const sr of [44100, 48000]) {
      // Use the same noise input across gain comparisons.
      for (const mode of ['left', 'right', 'stack', 'reduced', 'mute', 'intercom', 'storm', 'bellWest', 'bellEast', 'bite', 'softBite']) {
        let state = 1730
        Math.random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296)
        window.AudioContext = class extends OfflineAudioContext {
          constructor() { super(2, 3 * sr, sr) }
          async resume() {}
        }
        const url = URL.createObjectURL(new Blob([source, inspect], { type: 'text/javascript' }))
        const m = await import(url)
        URL.revokeObjectURL(url)
        m.mix({ volume: mode === 'reduced' ? 35 : 100, nightAudio: mode === 'softBite' })
        m.unlock(true)
        const { ctx, world, loops, buffers, position, speak, sample, tone, rush, blocked, clips, weather, callLane, attack, getStrike } = m.inspect()
        const t0 = performance.now()
        while (buffers.size < clips.length && performance.now() - t0 < 10000) {
          await new Promise(resolve => setTimeout(resolve, 12))
        }
        if (buffers.size !== bytes.size || loops.size !== 8) throw Error('Incomplete mixer')
        if (mode === 'left') checkBuffers(buffers, sr)
        // Isolated shelf tests. A blocker beyond the source must have no effect.
        m.audioLayout({ goods: [], props: [[0, 0, 1, 1, 2, 'shelf']] })
        if (!blocked(0, 3, 0, -5) || blocked(4, 3, 0, -5) || blocked(0, 3, 0, -1)) {
          throw Error('Incorrect occlusion bounds')
        }
        const emitter = loops.get('clerk')
        world.gain.value = 1
        if (mode === 'left' || mode === 'right') {
          position(emitter, mode === 'left' ? -1 : 1, 0, 1, 0)
          emitter.amp.gain.value = .88
        } else if (mode === 'storm') {
          if (buffers.get('roof').numberOfChannels !== 2) throw Error('Roof is not stereo')
          weather(13.5, 0, 0, 1, 1, false)
          if (getStrike()) throw Error('Early thunder')
          weather(14.0, -18, 0, 1, 1, false)
          const stroke = getStrike()
          weather(14.06, -18, 0, 1, 1, false)
          if (!stroke || stroke !== getStrike()) throw Error('Missing or repeated thunder')
        } else if (mode === 'bellWest' || mode === 'bellEast') {
          callLane(mode === 'bellWest' ? 8 : -8, 23.75, 0)
        } else if (mode === 'bite' || mode === 'softBite') {
          attack(mode === 'softBite' ? .61 : 1)
        } else if (mode === 'intercom') {
          if (!speak(0) || !m.announcement() || speak(1)) throw Error('Missing or overlapping PA')
        } else {
          // Deliberately overlap the loudest transients with continuous sources.
          const gains = { rain: .29, hall: .51, clerk: .98, cart: .65, freezer: .31, dairy: .2, air: .04 }
          for (const [name, level] of Object.entries(gains)) loops.get(name).amp.gain.value = level
          position(emitter, .5, .87, 1, 0)
          sample('storm', .54, 1, -.58, .18, 0, .231, 0, world)
          callLane(7, 16, Math.PI / 3)
          sample('snarl', .82, .905, 0, .39, .1, .18)
          sample('impact', .72, 1, -.19, .34, 0, .35)
          sample('drawer', .62, 1, .05, .23, 0, .34)
          sample('skid', .22, .84, -.28, .19, 0, .77, .77, world)
          sample('breaker', .66, .95, .41, .39, 0, .54)
          sample('parcel', .48, 1, -.2, .19, 0, 1.11)
          tone(104, 36, .35, .28, 'sine', .27)
          rush(740, 230, .45, .21, 'lowpass', .45)
          if (mode === 'mute') {
            speak(2, .4)
            m.unlock(false)
            if (m.announcement()) throw Error('Active PA after mute')
          }
        }
        const data = await ctx.startRendering()
        const l = measure(data.getChannelData(0))
        const r = measure(data.getChannelData(1))
        meters.push({ sr, mode, maxDB: Math.max(l.peak, r.peak), left: l.rms, right: r.rms })
      }
    }
    return { meters, files }
  }, { source, assets })
  assert.deepEqual(errors, [])
  const { meters, files } = results
  console.table(meters)
  assert.equal(files.length, 2 * mp3.length)
  for (const { name, sr, peak, rms, seconds, seam } of files) {
    assert(peak < 0 && rms > -46, name + ' level at ' + sr)
    if (name === 'intercom') assert(Math.abs(seconds - 15) < .01, 'Intercom slot length')
    if (['closing', 'hollow', 'casters', 'cold', 'roof'].includes(name)) {
      assert(seam < -31, name + ' loop boundary at ' + sr + ': ' + seam)
    }
  }
  for (const row of meters) {
    assert(row.maxDB < 0, row.mode + ' clipped')
    if (row.mode === 'mute') assert(row.maxDB < -85, 'Mute leakage')
    else assert(row.maxDB > -53, row.mode + ' silent')
    if (row.mode === 'left') assert(row.left > row.right + 2, 'Left panning')
    if (row.mode === 'right') assert(row.right > row.left + 2, 'Right panning')
    if (row.mode === 'bellWest') assert(row.left > row.right + 4, 'West bell direction')
    if (row.mode === 'bellEast') assert(row.right > row.left + 4, 'East bell direction')
    if (row.mode === 'softBite') {
      const full = meters.find(x => x.sr === row.sr && x.mode === 'bite')
      assert(row.left < full.left - 2 && row.right < full.right - 2, 'Soft attacks')
    }
    if (row.mode === 'reduced') {
      const reference = meters.find(x => x.sr === row.sr && x.mode === 'stack')
      assert(row.left < reference.left - 4 && row.right < reference.right - 4, 'Master gain')
    }
  }
  console.log('Verified', mp3.length, 'audio files and', meters.length, 'offline mixes')
} finally {
  await browser.close()
}
