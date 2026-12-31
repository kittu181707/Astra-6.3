// Author the GPU sheets from the CC0 inputs and original label art.
// The ready-to-use atlases ship in public/assets, so building does not need these inputs.
import sharp from 'sharp'
import {data} from './layout.mjs'
import {mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
const from=resolve(process.env.ART_INPUTS || '..')
const dest='public/assets/'
mkdirSync(dest,{recursive:true})
const raw=(file)=>sharp(join(from,file))
const list=[]
async function cell(file,x,y,size=512,bg='#33221a',gain=1){
 const img=raw(file).resize(size,size,{fit:'fill'}).flatten({background:bg})
 list.push({left:x,top:y,input:await img.linear(gain,0).png().toBuffer()})
}
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const svg=(w,h,content)=>Buffer.from('<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" xmlns="http://www.w3.org/2000/svg">'+content+'</svg>')
const text=(x,y,size,fill,line,weight=800,family="Arial",extra="")=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="'+family+'" font-weight="'+weight+'" font-size="'+size+'" fill="'+fill+'" '+extra+'>'+line+'</text>'
const rect=(x,y,w,h,fill,stroke='none',sw=0,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" rx="'+r+'"/>'
const circle=(x,y,r,color,stroke='none',w=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'
const ivory='#fff1c4',red='#982c19',navy='#132739',green='#134037',ochre='#bd7027'
const signs=[...data.zones.map((z,i)=>[z.name.toUpperCase(),[red,green,'#143e67','#643224','#884227','#164c57','#465031','#572739',green][i],z.code]),
 ['CHECKOUT',red,'↓'],['EXIT',green,'↓'],['BELL’S MARKET',green,''],['DOUBLE OR NOTHING',red,''],
 ['FRESH DAILY',ochre,''],['LAST CALL',navy,''],['HALF PRICE',red,'½'],['COLD STORAGE',navy,''],['SALE',red,'★'],['STAFF ONLY',navy,''],['MIND THE GAP',ochre,''],
 ['OPEN 24 HOURS','#31524a',''],['LANE 01',green,'↓'],['PRICES',red,''],['POSTERS',navy,'']]
function sign([label,bg,num],i){
 const cream=ivory,old=i===0||i===11||i===12||i===13
 const serif=old?'Georgia':'Arial'
 let s=rect(0,0,768,168,bg)+rect(9,9,750,150,'none',cream,4,9)
 if(num){
   s+=rect(21,20,143,128,cream,'none',0,4)+text(92,122,104,bg,num)
 }else{s+=rect(17,16,734,136,'none',cream,2,6)}
 let fs=Math.min(96,(num?685:896)/(label.length+.15))
 s+=text(num?462:384,87+fs*.33,fs,cream,label,900,serif,'letter-spacing="2"')
 for(const x of [27,741]) for(const y of [26,142])s+=circle(x,y,4,'#c6aa76','#483322',1)
 if(i===22) s=range(8,j=>rect(j*96,0,96,168,j%2?'#f8d14e':'#f9e8cd')+rect(j*96,0,96,36,'#a72615')+text(j*96+48,25,17,'#ffffff','SAVE 35%')+text(j*96+48,94,34,'#131615',(j%4+1)+'.'+(j%3+5)+'9')+range(16,m=>rect(j*96+6+m*5,118,1+m*j%4,35,'#211718')))
 if(i===23)s=range(4,j=>{
   const ac=[red,green,navy,'#ddab47'][j],x=j*192
   return rect(x,0,192,168,ivory)+rect(x+5,5,182,158,ac)+text(x+96,40,26,ivory,['LAST CALL','SPECIAL','BUY ONE','FRESH'][j])+text(x+96,115,65,ivory,['99¢','1/2','+1','24H'][j])+text(x+96,149,17,ivory,'BELL’S MARKET')
 })
 return svg(768,168,s)
}
function clock(){
 let s=circle(256,256,254,ivory,'#221e16',4)+circle(256,256,239,'none','#6a5236',4)+circle(256,256,158,'none','#826445',1.5)
 for(let i=1;i<=60;i++){
  const t=i*Math.PI/30
  s+='<g transform="rotate('+i*6+' 256 256)">'+rect(254,22,i%5?3:6,i%5?13:25,'#241d16')+'</g>'
  if(i%5===0)s+=text(256+188*Math.sin(t),276-188*Math.cos(t),56,'#28211a',i/5,600,'Georgia')
 }
 s+=text(256,185,25,'#452f20','BELL &amp; CO.',700,'Georgia')+text(256,338,16,'#61472f','EST. 1913',500,'Georgia')+circle(256,256,17,'#301f17')
 return svg(512,512,s)
}
await cell('lc-labels.png',0,0,1024)
await cell('male_casualsuit05_diffuse.png',1024,0,1024)
await cell('damaged_plaster_Diffuse.jpg',2048,0,1024)
await cell('lc-rough_wood-Diffuse.jpg',3072,0,512,'#744422',1.35)
await cell('lc-rusty_painted_metal-Diffuse.jpg',3584,0,512,'#9a5231',1.36)
await cell('lc-square_tiled_wall-Diffuse.jpg',3072,512,512,'#aaaaaa',1.36)
await cell('lc-wood_table_worn-Diffuse.jpg',3584,512,512,'#8a5532',1.57)
list.push({left:0,top:1024,input:await raw('ponytail01_diffuse.png').resize(512,512,{fit:'fill'}).png().toBuffer()})
await cell('shoes05_diffuse.png',512,1024)
const face=await sharp(await raw('young_caucasian_female.png').resize(1024,1024).png().toBuffer()).extract({left:582,top:174,width:442,height:620}).resize(512,512,{fit:'fill'}).png().toBuffer()
list.push({left:0,top:1536,input:face})
list.push({left:512,top:1536,input:clock()})
signs.forEach((s,i)=>list.push({left:1024+768*(i%4),top:1024+Math.floor(i/4)*168,input:sign(s,i)}))
list.push({left:1040,top:2032,input:svg(72,16,rect(0,0,72,16,'#ffffff'))})
await sharp({create:{width:4096,height:2048,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(list).webp({quality:93,smartSubsample:true,effort:5}).toFile(dest+'stock.webp')
await raw('lc-labels.png').resize(512,512).webp({quality:88}).toFile(dest+'labels.webp')
await raw('lc-terrazzo_tiles-Diffuse.jpg').resize(1536,1536).modulate({saturation:0.47,brightness:1.10}).webp({quality:88}).toFile(dest+'terrazzo.webp')
const n=1024
const norm=await raw('lc-worn_tile_floor-nor_gl.jpg').resize(n,n).removeAlpha().raw().toBuffer()
const fine=await raw('lc-terrazzo_tiles-nor_gl.jpg').resize(n,n).removeAlpha().raw().toBuffer()
const rough=await raw('lc-terrazzo_tiles-Rough.jpg').resize(n,n).greyscale().raw().toBuffer()
const lerp=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t)
const lattice=(x,y)=>Math.abs(Math.sin(x*12.9898+y*78.233)*43758.54)%1
function noise(x,y,k){
 const u=x*k/n,v=y*k/n,i=Math.floor(u),j=Math.floor(v)
 const w=smooth(u-i),h=smooth(v-j)
 return lerp(lerp(lattice(i,j),lattice((i+1)%k,j),w),lerp(lattice(i,(j+1)%k),lattice((i+1)%k,(j+1)%k),w),h)
}
const byte=v=>Math.max(0,Math.min(255,Math.round(v)))
for(let i=0;i<n*n;i++){
 for(let j=0;j<2;j++)norm[3*i+j]=byte(127+(norm[3*i+j]-127)*.55+(fine[3*i+j]-127)*2.8)
 const x=i%n,y=Math.floor(i/n)
 const fbm=noise(x,y,3)*.53+noise(x,y,9)*.23+noise(x,y,26)*.11+noise(x,y,74)*.08+noise(x,y,198)*.05
 norm[3*i+2]=byte(122+345*(fbm-.5)+(127-rough[i])*.27)
}
await sharp(norm,{raw:{width:n,height:n,channels:3}}).webp({quality:94,smartSubsample:true}).toFile(dest+'grain.webp')
for(const [art,width,name] of [['02-Frozen',2160,'title'],['03-Checkout',1440,'till']]){
 await raw('../outputs/Last-Checkout/'+art+'.png').resize(width).webp({quality:90}).toFile(dest+name+'.webp')
}
