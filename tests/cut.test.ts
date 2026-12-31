import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Heist} from '../src/sim.ts'
import {jobs,p,daily} from '../src/jobs.ts'
import {record,walk} from './driver.ts'
import {route} from '../src/path.ts'

test('a screening recreates the final route, vault and patrols without changing the score',()=>{
  const run=new Heist(jobs[0])
  record(run,[[-7.35,3.35]])
  walk(run,[[0,-4.15,7],[0,5]])
  assert.equal(run.phase,'won')
  const score=run.score
  for(let i=0;i<3;i++){
    const copy=run.playback()
    for(const cmd of run.inputs)copy.step(cmd)
    assert.equal(copy.phase,'won')
    assert.deepEqual(copy.frames,run.frames)
    assert.deepEqual(copy.guards,run.guards)
    assert.deepEqual(copy.picked,run.picked)
    assert.deepEqual(copy.echoes,run.echoes)
    assert.equal(run.score,score)
  }
})

test('pointer routes can reach the whole job around solid cover',()=>{
  for(const job of [...jobs,daily(new Date('2026-12-31Z'))]){
    const points=[job.start,...job.plates,...job.loot,job.gem]
    for(const a of points)for(const b of points){
      if(a===b)continue
      const waypoints=route(a,b,job.blocks)
      assert.ok(waypoints.length,JSON.stringify({a,b}))
      assert.deepEqual(waypoints.at(-1),b)
    }
    const path=route(job.start,p(0,-6),job.blocks)
    assert.ok(path.length>0)
  }
})
