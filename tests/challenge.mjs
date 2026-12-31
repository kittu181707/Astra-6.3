import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'

const server=process.env.TEST_URL?null:await preview({preview:{host:'127.0.0.1',port:4321}})
const base=process.env.TEST_URL??server.resolvedUrls.local[0]
const browser=await chromium.launch({headless:true,channel:process.env.TEST_BROWSER||undefined})
const out=process.env.TEST_OUTPUT||'test-results/challenge'
await mkdir(out,{recursive:true})
const issues=[]
async function open(url,phone=false){
  const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:810},hasTouch:phone,isMobile:phone})
  page.on('pageerror',e=>issues.push(e.message))
  page.on('console',m=>{if(m.type()==='error')issues.push(m.text())})
  page.setDefaultTimeout(15000)
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:40000})
  await page.locator('.menu').waitFor()
  return page
}
const act=(page,id)=>page.locator('[data-do="'+id+'"]:visible').last().click()
const shot=(page,id)=>page.screenshot({path:out+'/'+id+'.png'})
async function win(page,phone=false){
  await page.locator('#ui:not(.opening) .hud').waitFor({timeout:30000})
  const move=async dest=>{
    const button=page.getByRole('button',{name:'Move to '+dest})
    if(phone)await button.tap()
    else await button.click()
  }
  await move('plate')
  await page.locator('#take').filter({hasText:'02'}).waitFor()
  await move('diamond')
  await page.locator('#goal').filter({hasText:'Escape'}).waitFor()
  await move('exit')
  await page.locator('h2').filter({hasText:'Heist complete'}).waitFor()
  await page.waitForTimeout(250)
  return page.locator('.score strong').textContent()
}
try{
  const host=await open(base)
  await act(host,'start')
  const score=await win(host)
  await shot(host,'won')
  await act(host,'share')
  const field=host.getByRole('textbox',{name:'Challenge link'})
  await host.waitForFunction(()=>!!document.querySelector('.link-text')?.value)
  const url=await field.inputValue()
  assert.equal(new URL(url).origin,new URL(base).origin)
  assert.ok(url.includes('#take1='))
  assert.ok(url.length<2100)
  await shot(host,'link')
  await act(host,'back')
  await host.locator('h2').filter({hasText:'Heist complete'}).waitFor()
  await host.close()
  console.log('Original',score,'points. Challenge link length',url.length)
  const guest=await open(url,true)
  await guest.locator('.rival').waitFor()
  assert.equal(await guest.locator('.rival').innerText(),score+' points')
  await guest.evaluate(()=>document.fonts.ready)
  await shot(guest,'invite')
  await act(guest,'watch')
  await guest.locator('.screening').waitFor()
  await guest.waitForTimeout(850)
  await shot(guest,'guest-film')
  await act(guest,'finishfilm')
  await guest.locator('.rival').waitFor()
  assert.equal(await guest.evaluate(()=>localStorage.getItem('double-take:v1')),null)
  await act(guest,'beat')
  const result=await win(guest,true)
  assert.match(await guest.locator('.versus').innerText(),new RegExp('Target '+score))
  await shot(guest,'match')
  await act(guest,'share')
  await guest.waitForTimeout(280)
  await shot(guest,'mobile-share')
  await act(guest,'back')
  await act(guest,'menu')
  assert.equal(new URL(guest.url()).hash,'')
  await guest.locator('[data-do=start]').waitFor()
  assert.equal(await guest.locator('[data-do=start] strong').textContent(),'Continue heist')
  await guest.close()
  const broken=await open(base+'#take1=abc')
  await broken.locator('#invite-status').filter({hasText:'incomplete'}).waitFor()
  assert.equal(await broken.locator('[data-do=start] strong').textContent(),'Start heist')
  await broken.close()
  assert.deepEqual(issues,[])
  console.log('Fresh guest watched without earning progress, then scored',result,'points. Invalid links recovered.')
} catch(e){
  for(const c of browser.contexts())for(const p of c.pages()){
    console.error(await p.locator('body').innerText())
    await shot(p,'failure')
  }
  console.error(issues)
  throw e
} finally{
  await browser.close();await server?.close()
}
