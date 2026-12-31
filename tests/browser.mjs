import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'

const server = process.env.TEST_URL ? null : await preview({preview:{host:'127.0.0.1',port:4295,strictPort:false}})
const base=process.env.TEST_URL??server.resolvedUrls.local[0]
const browser=await chromium.launch({headless:true,channel:process.env.TEST_BROWSER||undefined})
const problems=[]
const logs=[]
const output=process.env.TEST_OUTPUT||'test-results'
const capture=async(page,name)=>page.screenshot({path:output+'/'+name+'.png'})
const waitText=(page,id,value)=>page.locator(id).filter({hasText:value}).waitFor({state:'visible',timeout:15000})
const act=(page,id)=>page.locator('[data-do="'+id+'"]:visible').last().click({timeout:6500})
const coord=(page,x,y)=>page.mouse.click(x,y)
const before=performance.now()

async function open(w,h,hasTouch=false) {
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch,isMobile:hasTouch})
  page.on('pageerror',err=>problems.push(err.stack))
  page.on('console',msg=>{
    if(msg.type()==='error')problems.push(msg.text())
    if(msg.type()==='warning')logs.push(msg.text())
  })
  page.on('response',r=>{if(r.status()>=400)problems.push(r.url()+' '+r.status())})
  page.setDefaultTimeout(12000)
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:45000})
  await page.locator('.menu').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  return page
}
async function enter(page,id='start') {
  const t=performance.now()
  await act(page,id)
  await page.locator('.hud').waitFor({timeout:30000})
  console.log('Click to HUD (ms)',Math.round(performance.now()-t))
  await page.locator('#ui:not(.opening) .hud').waitFor()
}
async function readPerformance(page){
  return await page.evaluate(async()=>{
    const c=document.querySelector('canvas')
    const gl=c.getContext('webgl2')
    const driver=gl.getExtension('WEBGL_debug_renderer_info')
    const frames=[]
    let prev=0
    await new Promise(resolve=>{
      function onframe(t){
        if(prev)frames.push(t-prev)
        prev=t
        if(frames.length>=180 || t-start>5500)resolve()
        else requestAnimationFrame(onframe)
      }
      const start=performance.now()
      requestAnimationFrame(onframe)
    })
    const sample=frames.slice(5).sort((a,b)=>a-b)
    const avg=sample.reduce((s,x)=>s+x,0)/sample.length
    return {gpu:driver?gl.getParameter(driver.UNMASKED_RENDERER_WEBGL):'Unknown',width:c.width,height:c.height,n:sample.length,fps:Math.round(1000/avg),p50:sample[Math.floor(sample.length*.5)]?.toFixed(2),p95:sample[Math.floor(sample.length*.95)]?.toFixed(2),hud:document.querySelector('#performance')?.textContent}
  })
}
async function desktop(){
  const page=await open(1440,810)
  console.log('Menu ready (ms)',Math.round(performance.now()-before))
  await capture(page,'title')
  await act(page,'help')
  await capture(page,'help')
  await page.keyboard.press('Escape')
  await act(page,'settings')
  await act(page,'stats')
  await act(page,'quality-eco')
  await act(page,'quality-auto')
  await act(page,'back')
  await enter(page)
  await capture(page,'first')
  assert.equal(await page.locator('#time').textContent(),'00:30')
  await coord(page,320,566)
  await waitText(page,'#take','02')
  await capture(page,'echo')
  await coord(page,720,238)
  await waitText(page,'#goal',/Escape/)
  // Go straight to the exit. A blocking screenshot here would give the guard time to catch up.
  await coord(page,720,665)
  await waitText(page,'h2',/Heist complete/)
  await page.waitForTimeout(250)
  await capture(page,'result')
  console.log('Pointer escape OK')
  await act(page,'film')
  await page.locator('.screening').waitFor()
  const scrub=page.locator('.screening input')
  for(const point of [0,.29,.54,.86]){
    await scrub.evaluate((slider,f)=>{slider.value=Math.round(+slider.max*f);slider.dispatchEvent(new Event('input'))},point)
    await capture(page,'cut-'+Math.round(100*point))
  }
  await act(page,'angle')
  await act(page,'playfilm')
  await page.locator('[aria-label="Replay again"]').waitFor()
  await page.keyboard.press('Escape')
  await waitText(page,'h2',/Heist complete/)
  console.log('Replay and seek OK')
  await act(page,'again')
  await waitText(page,'#take','01')
  await page.keyboard.down('a')
  await page.waitForTimeout(270)
  await page.keyboard.up('a')
  await page.keyboard.press('r')
  await waitText(page,'#take','02')
  await page.keyboard.press('Escape')
  await waitText(page,'h2','Paused')
  await act(page,'restart')
  await page.locator('.hud').waitFor()
  await page.keyboard.down('a')
  await page.waitForTimeout(300)
  await page.keyboard.up('a')
  console.log('In play',await readPerformance(page))
  await page.keyboard.press('Escape')
  await act(page,'menu')
  await act(page,'jobs')
  await capture(page,'contracts')
  await act(page,'job1')
  await waitText(page,'#goal','free blue')
  await page.locator('#ui:not(.opening) .hud').waitFor()
  await capture(page,'gallery')
  await coord(page,1135,605)
  await waitText(page,'#take','02')
  assert.match(await page.locator('#ghosts').textContent(),/1 echo/)
  await page.keyboard.down('a')
  await page.waitForTimeout(800)
  await page.keyboard.up('a')
  await capture(page,'lure')
  console.log('Capture made a decoy')
  await act(page,'pause')
  await act(page,'menu')
  await act(page,'jobs')
  await act(page,'job2')
  await waitText(page,'#goal','free blue')
  await page.locator('#ui:not(.opening) .hud').waitFor()
  await capture(page,'crown')
  await act(page,'pause')
  await act(page,'menu')
  await act(page,'daily')
  await waitText(page,'.mission','Midnight Shift')
  await page.locator('#ui:not(.opening) .hud').waitFor()
  await capture(page,'daily')
  await page.reload()
  await waitText(page,'nav','Continue heist')
  await page.close()
}
async function mobile(){
  const page=await open(390,844,true)
  await capture(page,'phone-title')
  await enter(page)
  await capture(page,'phone-portrait')
  await page.getByRole('button',{name:'Move to plate'}).tap()
  await waitText(page,'#take','02')
  await page.getByRole('button',{name:'Move to diamond'}).tap()
  await waitText(page,'#goal',/Escape/)
  await page.getByRole('button',{name:'Move to exit'}).tap()
  await waitText(page,'h2',/Heist complete/)
  await capture(page,'portrait-win')
  await act(page,'again')
  await page.locator('.hud').waitFor()
  console.log('Portrait escape OK')
  await page.setViewportSize({width:844,height:390})
  await page.waitForTimeout(350)
  await capture(page,'phone-landscape')
  await page.touchscreen.tap(228,270)
  await waitText(page,'#take','02')
  await page.touchscreen.tap(422,103)
  await waitText(page,'#goal',/Escape/)
  await page.touchscreen.tap(422,308)
  await waitText(page,'h2',/Heist complete/)
  await capture(page,'phone-win')
  console.log('Touch escape OK')
  await page.close()
}
await mkdir(output,{recursive:true})
try {
  if(!process.env.TOUCH_ONLY)await desktop()
  if(!process.env.DESKTOP_ONLY)await mobile()
  assert.deepEqual(problems,[])
  console.log('PASS',base)
} catch(e) {
  for(const c of browser.contexts())for(const p of c.pages()){
    console.error(await p.locator('body').innerText())
    await capture(p,'failure')
  }
  console.error(problems)
  throw e
} finally {
  if(logs.length)console.log('Warnings',logs.slice(0,4))
  await browser.close()
  await server?.close()
}
