import { test } from 'node:test'
import assert from 'node:assert/strict'
import { jobs, daily, p } from '../src/jobs.ts'
import { Heist, HZ, dist, move, pose, ray, MAX_TRACKS } from '../src/sim.ts'
import { idle, record, walk } from './driver.ts'

test('start clock waits for input and a held plate opens the vault on the next take',()=>{
  const sim=new Heist(jobs[0])
  idle(sim,300)
  assert.equal(sim.time,0)
  record(sim,[[-7.35,5],[-7.35,3.35]])
  assert.equal(sim.take,2)
  assert.equal(sim.tracks[0].plate,0)
  assert.equal(sim.open,false)
  walk(sim,[[0,-4.15,7],[0,5]])
  assert.equal(sim.phase,'won')
  assert.equal(sim.carrying,true)
  assert.equal(sim.catches,0)
  assert.ok(sim.diversions>0)
  const elapsed=sim.elapsed
  sim.step({x:1,z:0})
  assert.equal(sim.elapsed,elapsed)
})
test('failed take replays the real path and diverts a guard',()=>{
  const sim=new Heist(jobs[1])
  walk(sim,[[8,5]])
  assert.equal(sim.cause,'captured')
  const frames=sim.frames.slice()
  idle(sim)
  assert.equal(sim.take,2)
  for(let i=1;i<frames.length;i++){
    sim.step({x:-1,z:0})
    assert.deepEqual(sim.echoes[0].pose,frames[i])
  }
  assert.equal(sim.catches,1)
  assert.ok(sim.diversions>=1)
  assert.ok(sim.guards.some(g=>g.lure===1 || g.stun>0))
})
test('Sunken Gallery and Crown Vault can be solved without being caught',()=>{
  for(const job of jobs.slice(1)){
    const sim=new Heist(job)
    for(const pt of job.plates) record(sim,[[pt.x,5,pt.x>0 && pt.z>0?4.65:0],[pt.x,pt.z,pt.z<0?3.38:0]])
    const x=job.gem.x
    assert.equal(sim.take,3)
    walk(sim,[[x,5],[x,-.9]])
    idle(sim,108)
    walk(sim,[[x,job.gem.z,3.67]])
    // After lifting the stone, wait for the return sweep to clear the exit.
    idle(sim,job.seed===3?120:102)
    walk(sim,[[x,5,8.5],[0,5]])
    assert.equal(sim.phase,'won',job.title)
    assert.deepEqual(sim.plates,[true,true])
    assert.equal(sim.catches,0)
    assert.ok(sim.elapsed<=job.par)
  }
})
test('locked case cannot be looted and timeouts leave a track',()=>{
  const sim=new Heist({...jobs[0],routes:[],seconds:3})
  walk(sim,[[0,-4.15]])
  assert.equal(sim.carrying,false)
  idle(sim,3*HZ)
  assert.equal(sim.take,2)
  assert.equal(sim.cause,'timeout')
})
test('recycling distractions keeps recorded plate workers',()=>{
  const sim=new Heist(jobs[0])
  record(sim,[[-7.35,3.35]])
  for(let k=0;k<9;k++){
    for(let j=0;j<15;j++)sim.step({x:1,z:0,rewind:j===14})
    idle(sim,75)
  }
  assert.equal(sim.tracks[0].plate,0)
  assert.equal(sim.tracks.length,MAX_TRACKS)
  assert.equal(sim.tracks.at(-1)?.id,10)
})
test('the plinth stays solid even while dashing into a locked case',()=>{
  const sim=new Heist({...jobs[0],routes:[]})
  walk(sim,[[0,-2.4]])
  for(let i=0;i<20;i++){
    sim.step({x:0,z:-1,dash:i===0})
    assert.ok(dist(sim.player,sim.job.gem)>=1.20999)
  }
  assert.equal(sim.carrying,false)
})
test('cover stops both movement and the vision ray',()=>{
  const block=jobs[0].blocks[4], a=pose(p(block.x,block.z+2))
  const d=ray(a,0,-1,5,[block])
  for(let i=0;i<50;i++)move(a,0,-.2,[block])
  assert.ok(Math.abs(d-2+block.d/2)<1e-6)
  assert.ok(dist(block,a)>=block.d/2+.319)
})
test('daily contracts agree on UTC day boundaries',()=>{
  assert.deepEqual(daily(new Date('2026-12-31T00:00:00Z')),daily(new Date('2026-12-31T23:59:59Z')))
  assert.notDeepEqual(daily(new Date('2026-12-31T00:00:00Z')),daily(new Date('2027-01-01T00:00:00Z')))
})
