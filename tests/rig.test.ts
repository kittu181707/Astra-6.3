import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {figure, Figure} from '../src/actors.ts'
import {pose,strideRate} from '../src/sim.ts'

test('The thief and patrol boots plant on the marble through a stride',()=>{
  for(const guard of [false,true]){
    const runner=new Figure(figure(guard),guard)
    const actor=pose({x:0,z:0})
    for(const speed of [0,1.66,3.7,4.85]){
      let planted=0,worst=1
      for(let i=0;i<128;i++){
        actor.speed=speed
        actor.stride=2*Math.PI*i/128
        runner.place(actor,i/60)
        let floor=1
        for(const foot of [18,19])for(const z of [-.086,.204]){
          const sole=new Vector3(0,-.0855,z).applyMatrix4(runner.bones[foot])
          floor=Math.min(floor,sole.y+runner.mesh.position.y)
        }
        worst=Math.min(worst,floor)
        if(floor<.024)planted++
      }
      assert.ok(worst>=-.001,'Boot below ground '+worst)
      assert.ok(planted>92,'Too few frames with foot on ground '+planted)
    }
  }
})
test('In the planted phase the boot stays fixed as the body advances',()=>{
  const runner=new Figure(figure())
  const actor=pose({x:0,z:0},0)
  for(const speed of [1.66,4.85]){
    const offsets=[]
    for(let i=0;i<24;i++){
      actor.speed=speed
      actor.stride=i*.04
      actor.z=actor.stride/strideRate(speed)
      runner.place(actor,1)
      const sole=new Vector3(0,-.0855,0).applyMatrix4(runner.bones[18])
      offsets.push(sole.z+runner.mesh.position.z)
    }
    assert.ok(Math.max(...offsets)-Math.min(...offsets)<.003,'Foot sliding during stance')
  }
})
