// Regression fixture. These are ordinary move / dash inputs for an all-gold
// Atrium run. Keep old challenge links testable across renderer changes.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {unpack} from '../src/challenge.ts'

const hash='#take1=eJxjYGBgZMzZ_4EBFYTAGHCZADQVDIw59mi6GOFq4Loi7J8tmJdWb31mP5RmiEBXw1yBYbsDuskMPTAGXIYVXYQxBENNDYY5rBgiGL4AAKoVIBA'
const sim=await unpack(hash)
assert.equal(sim.score,15011)
assert.deepEqual(sim.medals,[true,true,true])
assert.equal(sim.catches,0)
assert.equal(sim.take,2)
const server=process.env.TEST_URL?null:await preview({preview:{host:'127.0.0.1',port:4336}})
const base=process.env.TEST_URL??server.resolvedUrls.local[0]
const browser=await chromium.launch({headless:true,channel:process.env.TEST_BROWSER||undefined})
const out=process.env.TEST_OUTPUT||'test-results/gold'
await mkdir(out,{recursive:true})
const page=await browser.newPage({viewport:{width:1440,height:810}})
const issues=[]
page.on('pageerror',e=>issues.push(e.message))
page.on('console',m=>{if(m.type()==='error')issues.push(m.text())})
const click=id=>page.locator('button[data-do="'+id+'"]:visible').last().click({timeout:16000})
const shot=name=>page.screenshot({path:out+'/'+name+'.png'})
try{
  await page.goto(base+hash,{waitUntil:'domcontentloaded',timeout:40000})
  await page.locator('.rival').waitFor()
  assert.equal(await page.locator('.rival').textContent(),'15,011 points')
  await page.evaluate(()=>document.fonts.ready)
  await shot('intro')
  await click('watch')
  const slider=page.locator('.screening input')
  await slider.waitFor()
  for(const percent of [0,12,21,29,37,46,52,59,67,74,80,89,98,100]){
    await slider.evaluate((el,f)=>{
      el.value=Math.round(Number(el.max)*f/100)
      el.dispatchEvent(new Event('input'))
    },percent)
    await shot('frame-'+percent)
  }
  assert.match(await page.locator('.screening small').textContent(),/10.6 \/ 10.6s/)
  await click('angle')
  await shot('wide')
  await click('finishfilm')
  await click('beat')
  await page.locator('#ui:not(.opening) .hud').waitFor()
  await shot('go')
  await page.keyboard.down('w')
  await page.waitForTimeout(320)
  await page.keyboard.up('w')
  await page.keyboard.press('Escape')
  await click('menu')
  assert.equal(new URL(page.url()).hash,'')
  assert.deepEqual(issues,[])
  console.log('All gold challenge loaded, replayed and started',base,sim.score,sim.elapsed)
}finally{
  await browser.close();await server?.close()
}
