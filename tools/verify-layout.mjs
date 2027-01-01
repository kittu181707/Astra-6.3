// Measure print and overlay typography in an empty document. No application
// scripts, game canvas, data loads, controls or screenshots are involved.
import {readFileSync as read} from 'node:fs'
import {strict as assert} from 'node:assert'
import {chromium} from 'playwright-core'

const root=new URL('../public/',import.meta.url)
const html=read(new URL('index.html',root),'utf8')
  .replace(/<script\b[\s\S]*?<\/script>/gi,'')
  .replace(/<canvas id="world"[^>]*><\/canvas>/,'')
  .replace(/<link\b[^>]*>/g,'')
  .replace(/src="mark.svg"/,'')
const css=read(new URL('style.css',root),'utf8').replace(/url\(([^)]*)\)/g,(_,file)=>
  file.startsWith('fonts/')?'url(data:font/woff2;base64,'+read(new URL(file,root)).toString('base64')+')':'none')
assert(!html.includes('<script')&&!html.includes('id="world"'))
const desktops=[[3840,2160],[2560,1440],[2560,1080],[1920,1080],[1728,1117],[1536,864],[1440,900],[1366,768],[1280,720],[1280,800],[1152,648],[1024,768],[1024,600],[960,540]]
const sizes=process.argv.includes('--all')?[
 [1920,1080],[1440,900],[1366,768],[1280,720],[1024,768],[1024,600],[920,600],[800,600],[720,480],
 [1024,768,1],[820,1180,1],[800,600,1],[768,1024,1],[680,748,1],[600,600,1],[480,640,1],[430,780,1],[390,780,1],[414,650,1],[375,812,1],[600,800,1],[540,720,1],[430,932,1],[390,844,1],[375,667,1],
 [360,740,1],[320,568,1],[914,412,1],[844,390,1],[740,360,1],[667,375,1],[640,360,1],[568,320,1]
]:desktops
const browser=await chromium.launch({headless:true,channel:process.env.LAYOUT_BROWSER||'chrome'})
const failed=[]
try{
 for(const touch of new Set(sizes.map(x=>x[2]||0))){
  const sheet=await browser.newPage({hasTouch:Boolean(touch),reducedMotion:'reduce'})
  await sheet.route('**/*',route=>route.abort())
  await sheet.setContent(html.replace('</head>','<style>'+css+'</style></head>'))
  for(const [width,height,coarse=0] of sizes){
    if(coarse!==touch)continue
    await sheet.setViewportSize({width,height})
    const problems=await sheet.evaluate(async()=>{
      const $=s=>document.querySelector(s)
      const issues=[]
      function fit(names){
        const boxes=names.split(' ').map(s=>[s,$(s).getBoundingClientRect()]).filter(([,r])=>r.width>0&&r.height>0)
        for(let j=0;j<boxes.length;j++){
          const [s,a]=boxes[j]
          if(a.left< -2||a.top< -2||a.right>innerWidth+2||a.bottom>innerHeight+2)issues.push(s+' clipped')
          for(const [q,b] of boxes.slice(j+1)){
            const w=Math.min(a.right,b.right)-Math.max(a.left,b.left)
            const h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)
            if(w>3&&h>3)issues.push(s+'/'+q+' '+Math.round(w)+'×'+Math.round(h))
          }
        }
      }
      const mode=name=>{
        for(const el of document.querySelectorAll('.screen'))el.hidden=el.id!==name
      }
      const text=(id,s)=>$(id).textContent=s
      mode('menu')
      text('#best','Best 24,250 pts')
      text('#play-label','Start shift')
      text('#route','Shared order')
      for(const el of document.querySelectorAll('.serial'))el.textContent='#700214'
      await document.fonts.ready
      fit('.brand .tools .title #hook #play #choose .venue #scores')
      mode('loading')
      await document.fonts.ready
      fit('.loading-ticket')
      mode('hud')
      // Worst-case labels only. These are typographic samples, with no state.
      text('#imprint','Mara, I was a shopper too. — Ellis')
      text('#slip','LIST 03 / 03');text('#tally','3 / 4')
      $('#list').innerHTML=['Strawberry ice','Laundry powder','Cinnamon stars','Golden pineapple'].map(x=>
        '<li><div class="product"></div><div><b>'+x+'</b><small>09 · Essentials</small><small class="clue">Purple · Carton</small></div></li>').join('')
      text('#subtotal','24,250 pts');text('#chain','4× · 10s')
      text('#way-name','Golden pineapple');text('#range','42 m')
      text('#rate','58');text('#sector','Essentials')
      text('#tips','The Clerk hunts in dark aisles · Tap the bolt to flash')
      text('#notice','Golden pineapple  +675')
      text('#prompt','E   Grab Golden pineapple')
      $('#danger').hidden=false
      text('#warning','Clerk behind · 10 m')
      await document.fonts.ready
      const fixed='.receipt #clock #points #pause #waypoint #plan #meter #pad #zap #grab #brake #tips #danger #prompt'
      fit(fixed+' #notice')
      $('#danger').classList.add('rising')
      text('#warning','Reach light · 3.6s')
      text('#tips','Press F to flash · Green crosses mark safety')
      fit(fixed+' #notice')
      $('#danger').classList.remove('rising')
      $('#notice').classList.add('broadcast')
      text('#notice','For your safety, stay in the light.')
      fit(fixed+' #notice')
      $('#danger').hidden=true
      $('#list').innerHTML=$('#list').innerHTML.split('</li>').slice(0,2).join('</li>')+'</li>'
      text('#prompt','')
      text('#count','3')
      fit('.receipt #clock #points #pause #waypoint #plan #meter #pad #zap #grab #brake #tips #count #notice')
      text('#count','')
      $('#notice').classList.remove('broadcast')
      $('#list').innerHTML+=$('#list').innerHTML
      $('#imprint').hidden=true
      $('#paid').hidden=false
      text('#notice','Cinnamon stars +675')
      text('#prompt','Cross the green line')
      fit(fixed+' #notice')
      $('#paid').hidden=true
      $('#imprint').hidden=false
      mode('intermission')
      text('#stub','One timecard')
      text('#verdict','Clocked out')
      text('#conclusion','The doors open. Behind you, Ellis starts another shift. The golden pineapple could set you both free. Challenge won by 42,525 pts.')
      $('#bill').innerHTML='<div class="total"><span>Banked</span><b>24,250 pts</b></div>'+['Time on the floor','Best chain · Boosts','Night 12 · Lists cleared'].map(x=>'<div class="line"><span>'+x+'</span><b>3 / 3</b></div>').join('')
      $('#choices').innerHTML='<button class="primary">Night 12</button><button class="secondary">Run again</button><div class="actions"><button class="bare">Challenge a friend</button><button class="bare">Menu</button></div>'
      await document.fonts.ready
      fit('.sheet')
      fit('#stub #verdict #conclusion #bill #choices')
      text('#verdict','Leave alone?')
      text('#conclusion','Bank your points and leave Ellis behind. Or bring the golden pineapple back in 36s to free Ellis and double your payout. Only green lamps and checkout stay lit. Fail and lose it all.')
      fit('#stub #verdict #conclusion #bill #choices')
      text('#verdict','Caught in the dark')
      text('#conclusion','The badge already says MARA. Reach light or flash before the heartbeat stops. Retry the same order.')
      $('#choices').innerHTML='<button id="again" class="primary">Retry <kbd>R</kbd></button><button class="secondary">New order</button><div class="actions"><button class="bare">Challenge a friend</button><button class="bare">Menu</button></div>'
      fit('.sheet')
      fit('#stub #verdict #conclusion #bill #choices')
      fit('#again')
      return [...new Set(issues)]
    })
    if(problems.length)failed.push([width+'×'+height+(coarse?' touch':''),...problems])
  }
  await sheet.close()
 }
 if(failed.length){
   for(const [name,...messages] of failed)console.error(name,messages.join(', '))
   throw Error(failed.length+' layouts need more room')
 }
 console.log('Verified static menu, loading card and overlay text at',sizes.length,'viewport and input combinations')
}finally{await browser.close()}
