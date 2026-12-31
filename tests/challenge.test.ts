import { test } from 'node:test'
import assert from 'node:assert/strict'
import { jobs } from '../src/jobs.ts'
import { Heist } from '../src/sim.ts'
import { pack,unpack,tag } from '../src/challenge.ts'
import { record,walk,idle } from './driver.ts'

function escaped(){
  const sim=new Heist(jobs[0])
  record(sim,[[-7.35,5],[-7.35,3.35]])
  walk(sim,[[0,-4.15,7],[0,5]])
  return sim
}
test('A shared link reproduces the whole heist and recalculates its score',async()=>{
  const original=escaped()
  assert.equal(original.phase,'won')
  const fragment=await pack(original)
  assert.ok(fragment.length<2100)
  const game=await unpack(fragment)
  assert.equal(game.score,original.score)
  assert.equal(game.totalTicks,original.totalTicks)
  assert.equal(game.phase,'won')
  assert.deepEqual(game.guards,original.guards)
  assert.deepEqual(game.frames,original.frames)
  assert.deepEqual(game.tracks.map(t=>t.frames),original.tracks.map(t=>t.frames))
})
test('The recording preserves recycled decoys and both plate workers',async()=>{
  const sim=new Heist(jobs[1])
  for(let n=0;n<5;n++){
    for(let j=0;j<12;j++)sim.step({x:0,z:-1,rewind:j===11})
    idle(sim,70)
  }
  // Wait at each plate until it becomes an echo.
  for(const pt of sim.job.plates) record(sim,[[pt.x,5,pt.x>0?4.65:0],[pt.x,pt.z]])
  const x=sim.job.gem.x
  walk(sim,[[x,5],[x,-.9]])
  idle(sim,108)
  walk(sim,[[x,sim.job.gem.z,3.67]])
  idle(sim,102)
  walk(sim,[[x,5,8.5],[0,5]])
  assert.equal(sim.phase,'won')
  const game=await unpack(await pack(sim))
  assert.equal(game.take,sim.take)
  assert.equal(game.totalTicks,sim.totalTicks)
  assert.equal(game.tracks.length,4)
  assert.equal(game.score,sim.score)
  assert.equal(game.catches,sim.catches)
  assert.equal(game.diversions,sim.diversions)
})
test('Invalid links and unfinished runs cannot produce challenge scores',async()=>{
  const fragment=await pack(escaped())
  for(const bad of ['#nonsense',tag,tag+'Z'.repeat(13000),fragment.slice(0,-6)]){
    await assert.rejects(()=>unpack(bad))
  }
  await assert.rejects(()=>pack(new Heist(jobs[0])))
})
