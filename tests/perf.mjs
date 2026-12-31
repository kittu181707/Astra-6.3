import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const server=process.env.TEST_URL?null:await preview({preview:{host:'127.0.0.1',port:4330}})
const base=process.env.TEST_URL??server.resolvedUrls.local[0]
const browser=await chromium.launch({headless:true,channel:process.env.TEST_BROWSER||undefined})
const page=await browser.newPage({viewport:{width:1920,height:1080}})
const click=id=>page.locator('[data-do="'+id+'"]:visible').last().click({timeout:10000})
const problems=[]
page.on('pageerror',e=>problems.push(e.message))
try{
  await page.goto(base)
  await click('settings')
  await click('stats')
  await click('back')
  await click('jobs')
  await click('job2')
  await page.locator('.hud').waitFor()
  // Four short recordings. Seek different directions to spread the echoes out.
  for(const [i,key] of ['a','d','w','a'].entries()){
    await page.keyboard.down(key)
    await page.waitForTimeout(380)
    await page.keyboard.up(key)
    await page.keyboard.press('r')
    await page.locator('#take').filter({hasText:'0'+(i+2)}).waitFor({timeout:9000})
  }
  const sample=page.evaluate(async()=>{
    const gl=document.querySelector('canvas').getContext('webgl2')
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    let prev=await frame()
    const actualStart=prev, end=prev+3500, frames=[],hud=new Set()
    while(prev<end){
      const t=await frame()
      frames.push(t-prev)
      hud.add(document.querySelector('#performance').textContent)
      prev=t
    }
    frames.sort((a,b)=>a-b)
    const n=frames.length
    const metrics={gpu,frames:n,elapsedMs:Math.round(prev-actualStart),fps:+(n*1000/(prev-actualStart)).toFixed(1),
      p50ms:+frames[Math.floor(n*.50)].toFixed(2),p95ms:+frames[Math.floor(n*.95)].toFixed(2),framesOver33ms:frames.filter(t=>t>33.4).length,hud:[...hud]}
    return metrics
  })
  await page.keyboard.down('d')
  await page.waitForTimeout(610)
  await page.keyboard.up('d')
  await page.keyboard.down('a')
  await page.waitForTimeout(1020)
  await page.keyboard.up('a')
  console.log(await sample)
  assert.deepEqual(problems,[])
}finally{
  await browser.close()
  await server?.close()
}
