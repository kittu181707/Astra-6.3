import { copyFileSync,writeFileSync,mkdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { resolve,join } from 'node:path'
import { layout } from './layout.mjs'
const cwd=resolve('.engine/fast')
mkdirSync(join(cwd,'sim'),{recursive:true})
writeFileSync(join(cwd,'workspace.blood'),'Workspace { members: ["sim"] }\n')
writeFileSync(join(cwd,'sim/package.blood'),'Package { name: "checkout", src: ".", entry: "checkout.root", deps: [], caps: [] }\n')
writeFileSync(join(cwd,'sim/entry.blood'),'namespace checkout\npub fn root() { let s = shift(100,1); advance(mut s,0.0,0.0,0.0,false,false,false,0.0,0.0,0); let out: Vec<f32> = []; report(s,mut out) }\n')
writeFileSync(join(cwd,'sim/data.blood'),layout())
copyFileSync('game/sim.blood',join(cwd,'sim/sim.blood'))
const blood=process.env.BLOOD || resolve('../lc-tools/v23/bin/blood.exe')
const run=spawnSync(blood,['check','--db',join(cwd,'.store'),'--all-errors','--format=compact','checkout.root'],{cwd,stdio:'inherit'})
if(run.error)throw run.error
process.exit(run.status)
