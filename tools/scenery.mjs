import {writeFileSync,mkdirSync} from 'node:fs'
import {catalogue} from './catalogue.mjs'
import {exportScene} from './geometry.mjs'
import {buildStation} from './station.mjs'
import {buildMerch} from './grocer.mjs'
import {actors} from './actors.mjs'
import {effects} from './effects.mjs'
import {bakeProbes} from './irradiance.mjs'
import {bake} from './bounce.mjs'
const out='public/assets/'
mkdirSync(out,{recursive:true})
buildStation()
buildMerch()
actors()
effects()
const report=exportScene(out+'bell.lcm')
mkdirSync('.engine',{recursive:true})
writeFileSync('.engine/geometry.json',JSON.stringify(report,null,2))
await catalogue(out)
await bake(out)
await bakeProbes(out)
