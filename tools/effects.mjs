import {group,quad,rnd} from './geometry.mjs'

// Two small batches. Each ribbon contains its initial random state in "ink".
// The undeformed quad encloses its simulated trajectory for frustum culling.
export function effects(){
  const ribbon=(kind,n,w,h)=>{
    for(let j=0;j<n;j++){
      const ink=[rnd(),rnd(),(j+.5)/n,kind]
      quad([-w,-h,0],[w,-h,0],[w,h,0],[-w,h,0],{ink,tex:[0,0,1,1]})
    }
  }
  group('Breaker sparks',17)
  ribbon(0,81,2.61,5.41)
  ribbon(1,19,2.61,5.41)
  group('Wet wheel spray',18)
  ribbon(2,66,1.52,1.85)
}
