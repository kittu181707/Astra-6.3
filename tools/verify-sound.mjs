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
    const meters = [],warnings=[]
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
    const inspect = '\nexport function inspect(){return {ctx,world,loops,buffers,position,speak,sample,tone,rush,blocked,clips,weather,callLane,attack,getStrike:()=>stormSource,haunt,getImpact:()=>impact,getRise:()=>tension,playDetail,aimDetail,lightSound,freightDraft}}'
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
      for (const mode of ['left', 'right', 'stack', 'reduced', 'mute', 'intercom', 'storm', 'bellWest', 'bellEast', 'bite', 'softBite','rising','shelter','silentClerk','softReveal','coldCache','detailLeft','detailRight','safeRelay','restart','drip','shutter','pressureMix','instantRetry','rushRetry','blackoutRetry','bonus','ambienceOff','lastMoment','pauseResume']) {
        let state = 1730
        Math.random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296)
        window.AudioContext = class extends OfflineAudioContext {
          constructor() { super(2, 5 * sr, sr) }
          async resume() {}
        }
        const url = URL.createObjectURL(new Blob([source, inspect], { type: 'text/javascript' }))
        const m = await import(url)
        URL.revokeObjectURL(url)
        m.mix({ volume: mode === 'reduced' ? 35 : 100, nightAudio: ['softBite','softReveal'].includes(mode), clerkVolume:mode==='silentClerk'?0:100, ambience:mode==='ambienceOff'?0:80 })
        m.unlock(true)
        const { ctx, world, loops, buffers, position, speak, sample, tone, rush, blocked, clips, weather, callLane, attack, getStrike, haunt, getImpact, getRise, playDetail, aimDetail, lightSound, freightDraft } = m.inspect()
        const t0 = performance.now()
        while (buffers.size < clips.length && performance.now() - t0 < 10000) {
          await new Promise(resolve => setTimeout(resolve, 12))
        }
        if (buffers.size !== bytes.size || loops.size !== 9) throw Error('Incomplete mixer')
        if (mode === 'left') checkBuffers(buffers, sr)
        // Isolated shelf tests. A blocker beyond the source must have no effect.
        m.audioLayout({ goods: [], props: [[0, 0, 1, 1, 2, 'shelf']] })
        if (!blocked(0, 3, 0, -5) || blocked(4, 3, 0, -5) || blocked(0, 3, 0, -1)) {
          throw Error('Incorrect occlusion bounds')
        }
        const emitter = loops.get('clerk')
        world.gain.value = 1
        // Drive only the sound graph, in a silent OfflineAudioContext. The
        // geometry, game engine, simulation and player controls are never loaded.
        const sequence=[]
        const encounter=['rising','shelter','silentClerk','softReveal','coldCache','restart','pressureMix','bonus','lastMoment','pauseResume'].includes(mode)
        if(encounter){
          const h=new Float32Array(68)
          const lead=mode==='shelter'?3.65:3.05
          if(mode==='bonus')h[0]=5
          h[12]=2;h[13]=-5;h[65]=lead
          if(mode==='coldCache'){
            buffers.delete('warning');buffers.delete('arrival');buffers.delete('snarl')
          }
          if(mode==='pressureMix'){
            // A vocal, a loud motor, an operating fridge and a short deadline.
            m.ambient(true,true)
            speak(1)
            h[0]=1;h[4]=18;h[5]=16;h[8]=13;h[10]=.21;h[11]=.5;h[12]=16;h[13]=11
          }
          let stinger=null
          function audioFrame(t){
            const clear=mode==='shelter'&&t>1.27||mode==='lastMoment'&&t>=lead-.05
            if(mode==='pauseResume'&&t===3.3){
              m.ambient(false)
              if(getImpact()||getRise())throw Error('Chase active on pause')
              m.ambient(true)
              stinger=null
            }
            if(mode==='restart'&&t>1.27){
              if(t<1.34)m.ambient(false,true)
              if(getImpact()||getRise())throw Error('Stale encounter after restart')
              return
            }
            h[28]=clear?0:1
            h[66]=!clear&&t>=lead?1:0
            h[64]=clear||h[66]?0:Math.max(.001,t)
            if(mode==='pressureMix'){
              h[1]=9-t;h[2]=10.9+t
              m.soundState(h,h[66]?5:0)
            }else haunt(h)
            if(!h[66]&&getImpact())throw Error('Early slam')
            if(h[66]){
              if(!getImpact()||getRise())throw Error('Incorrect reveal transition')
              if(stinger&&stinger!==getImpact())throw Error('Repeated slam')
              stinger=getImpact()
              if(mode==='pauseResume'&&t>=3.3&&stinger.sources.length)throw Error('Slam replayed on resume')
            }
            if(clear&&getRise())throw Error('Warning survived the escape')
          }
          audioFrame(0)
          for(let frame=1;frame<100;frame++){
            sequence.push(ctx.suspend(frame/20).then(async()=>{
              try{audioFrame(frame/20)}
              finally{await OfflineAudioContext.prototype.resume.call(ctx)}
            }))
          }
        } else if(mode==='ambienceOff'){
          const h=new Float32Array(68)
          m.audioLayout({goods:[],props:[],refuges:{rows:[0],x:9.47}})
          m.ambient(true,true)
          h[0]=1;h[1]=23;h[2]=14;h[4]=9.47
          playDetail(4,7,2)
          aimDetail(9.47,0,1,0,1)
          m.soundState(h,0)
        } else if(mode==='rushRetry'||mode==='blackoutRetry'){
          const fast=mode==='blackoutRetry'
          const cue=new Float32Array(68)
          cue[0]=fast?5:1;cue[66]=1;cue[12]=4;cue[13]=-2
          haunt(cue)
          const contact=fast?.20:.26
          for(const t of [contact,contact+.12]){
            sequence.push(ctx.suspend(t).then(async()=>{
              try{
                if(t===contact){attack(1);m.ambient(false)}
                else m.ambient(true,true)
                if(getImpact()||getRise())throw Error('Unreleased rush audio')
              }finally{await OfflineAudioContext.prototype.resume.call(ctx)}
            }))
          }
        } else if(mode==='instantRetry'){
          attack(1)
          sequence.push(ctx.suspend(.4).then(async()=>{
            try{m.ambient(true,true)}
            finally{await OfflineAudioContext.prototype.resume.call(ctx)}
          }))
        } else if(mode==='drip'){
          playDetail(8,1,3)
          aimDetail(4,3,1,0,1)
        } else if(mode==='shutter'){
          const h=new Float32Array(68)
          h[2]=2.4;h[4]=16;h[5]=-39
          freightDraft(h,1,0,1)
        } else if(mode==='detailLeft'||mode==='detailRight'){
          playDetail(4,mode==='detailLeft'?-5:5,4)
          aimDetail(0,4,1,0,1)
        } else if(mode==='safeRelay'){
          m.audioLayout({goods:[],props:[],refuges:{rows:[0],x:9.47}})
          const h=new Float32Array(68)
          h[4]=7
          lightSound(h,1,0)
        } else if (mode === 'left' || mode === 'right') {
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
        const [data] = await Promise.all([ctx.startRendering(),...sequence])
        if(mode.endsWith('Retry')&&[0,1].some(i=>measure(data.getChannelData(i).subarray(2*sr)).peak> -80))throw Error('Caught cue carried over into retry')
        if(encounter){
          const energy=(a,b)=>measure(data.getChannelData(0).subarray(Math.floor(a*sr),Math.floor(b*sr))).rms
          const meter={mode,sr,opening:energy(.21,.82),rise:energy(2.05,2.86),gap:energy(3.004,3.042),impact:energy(3.07,3.44),late:energy(4.1,4.9)}
          warnings.push(meter)
        }
        const l = measure(data.getChannelData(0))
        const r = measure(data.getChannelData(1))
        meters.push({ sr, mode, maxDB: Math.max(l.peak, r.peak), left: l.rms, right: r.rms })
      }
    }
    return { meters, files, warnings }
  }, { source, assets })
  assert.deepEqual(errors, [])
  const { meters, files, warnings } = results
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
    if (row.mode === 'mute'||row.mode==='silentClerk'||row.mode==='ambienceOff') assert(row.maxDB < -85, 'Mute leakage')
    else assert(row.maxDB > -53, row.mode + ' silent')
    if (row.mode === 'left') assert(row.left > row.right + 2, 'Left panning')
    if (row.mode === 'right') assert(row.right > row.left + 2, 'Right panning')
    if (row.mode === 'bellWest') assert(row.left > row.right + 4, 'West bell direction')
    if (row.mode === 'bellEast') assert(row.right > row.left + 4, 'East bell direction')
    if (row.mode === 'detailLeft'||row.mode==='drip') assert(row.left>row.right+3,'Aisle left')
    if (row.mode === 'detailRight'||row.mode==='safeRelay'||row.mode==='shutter') assert(row.right>row.left+3,'Aisle right')
    if (row.mode === 'softBite') {
      const full = meters.find(x => x.sr === row.sr && x.mode === 'bite')
      assert(row.left < full.left - 2 && row.right < full.right - 2, 'Soft attacks')
    }
    if (row.mode === 'reduced') {
      const reference = meters.find(x => x.sr === row.sr && x.mode === 'stack')
      assert(row.left < reference.left - 4 && row.right < reference.right - 4, 'Master gain')
    }
  }
  console.table(warnings)
  for(const w of warnings){
    assert(w.opening> -58||w.mode==='silentClerk','Inaudible early warning '+w.mode)
    if(['rising','softReveal','coldCache','bonus'].includes(w.mode)){
      assert(w.rise>w.opening+1,'No crescendo '+w.mode)
      assert(w.gap<w.rise-3,'Missing silence before reveal '+w.mode)
      assert(w.impact>w.gap+7,'Insufficient attack contrast '+w.mode)
    }
    if(w.mode==='lastMoment')assert(w.impact<w.rise-12&&w.late< -65,'False alarm in last frame')
    if(w.mode==='pressureMix')assert(w.impact>w.gap+8,'Slam masked by the cart, thunder or the public address system')
    if(['shelter','restart'].includes(w.mode)){
      assert(w.impact< -72&&w.late< -90,'Uncancelled warning or false slam')
    }
    if(w.mode==='softReveal'){
      const full=warnings.find(x=>x.sr===w.sr&&x.mode==='rising')
      assert(w.impact<full.impact-2,'Soft reveal setting')
    }
  }
  console.log('Verified', mp3.length, 'audio files and', meters.length, 'offline mixes')
} finally {
  await browser.close()
}
