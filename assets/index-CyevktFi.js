const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./view-DQ7hyhFS.js","./three.module-BTC6DlyF.js","./three.core-DS1wKJnw.js","./controls-xu-uWE5S.js"])))=>i.map(i=>d[i]);
(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var i=(e,t)=>({x:e,z:t}),a=(e,t,n,r,i=`island`)=>({x:e,z:t,w:n,d:r,type:i}),e=(e,t)=>a(e,t,1.18,1.18,`leaf`),t=(e,t)=>a(e,t,1.25,1.25,`urn`),n=[e(-10.65,-5.3),e(10.65,-5.3),e(-10.65,5.3),e(10.65,5.3)],r=(e,t,n,r,a,o)=>({start:i(e,t),end:i(n,r),period:a,shift:o}),o=[{title:`The Atrium`,stone:`Blue Hour`,color:4843775,carpet:9246770,seconds:30,par:14,seed:1,sky:`bay`,start:i(0,5.05),gem:i(0,-4.15),plates:[i(-7.35,3.35)],loot:[i(-8.6,-4.7),i(7.35,3.35),i(8.6,-4.7)],blocks:[...n,a(-4.55,-1.05,2.45,1.35,`case`),a(4.55,-1.05,2.45,1.35,`case`),t(-8.75,-.15),t(8.75,-.15),a(-3.9,2.75,1.25,1.25),a(3.9,2.75,1.25,1.25)],routes:[[i(6.7,.58),i(-6.7,.58),i(-6.7,-2.72),i(6.7,-2.72)],[i(-3.45,1.18),i(-7.35,1.18),i(-7.35,4.7),i(-1.8,4.7),i(-1.8,1.18)]],lasers:[]},{title:`Sunken Gallery`,stone:`Ember Star`,color:0xff7540,carpet:1336160,seconds:27,par:24,seed:2,sky:`reef`,start:i(0,5.05),gem:i(-7.98,-3.98),plates:[i(7.9,2.8),i(-7.9,2.8)],loot:[i(8.35,-4.2),i(-1.8,-4.8),i(0,.75)],blocks:[...n,a(-4.55,-2.95,1.42,3.3,`case`),a(4.55,-2.95,1.42,3.3,`case`),a(-4.15,1.75,2.8,1.2),a(4.15,1.75,2.8,1.2),t(0,-2.25),e(-9.92,.18),e(9.92,.18)],routes:[[i(-8.3,-.42),i(7.2,-.42),i(7.2,-4.95),i(2.4,-4.95),i(2.4,-.42)],[i(6.75,4.65),i(-6.75,4.65),i(-6.75,-.45),i(6.75,-.45)]],lasers:[r(-9.85,-1.8,-5.34,-1.8,3.25,.2)]},{title:`Crown Vault`,stone:`Royal Dawn`,color:0xff55a4,carpet:4792690,seconds:25,par:31,seed:3,sky:`royal`,start:i(0,5.05),gem:i(0,-4.25),plates:[i(-8.3,-3.95),i(8.3,-3.95)],loot:[i(9,3.94),i(-9,3.94),i(0,.32)],blocks:[...n,a(-4.45,-3.4,1.42,3.3),a(4.45,-3.4,1.42,3.3),a(-3.6,2.05,1.5,1.5,`case`),a(3.6,2.05,1.5,1.5,`case`),e(-9.8,-.18),e(9.8,-.18),t(-6.76,1.85),t(6.76,1.85)],routes:[[i(-7.85,-.62),i(7.85,-.62),i(7.85,-2.65),i(5.95,-2.65),i(5.95,-.62)],[i(-8.7,3.54),i(8.7,3.54),i(8.7,.52),i(-8.7,.52)],[i(2.73,-2.97),i(-2.73,-2.97),i(-2.73,-1.75),i(2.73,-1.75)]],lasers:[r(-9.86,-1.82,-5.18,-1.82,3.6,1.25),r(5.18,-1.82,9.86,-1.82,3.6,0),r(-3.66,-2,3.66,-2,3.9,.75)]}];function s(e=new Date){let t=Number(e.toISOString().slice(0,10).replaceAll(`-`,``)),n=t,r=()=>((n=Math.imul(n,1664525)+0x3c6ef35f)>>>0)/4294967296,a=r()<.5?-1:1,s=o[1+Math.floor(r()*2)],c=({x:e,z:t})=>i(e*a,t),l=e=>{let t=Math.floor(r()*e.length),n=e.slice(t).concat(e.slice(0,t)).map(c);return r()<.5?n.reverse():n};return{...s,title:`Midnight Shift`,stone:`Solar Flare`,seed:t,color:0xffcb45,carpet:1853298,plates:s.plates.map(c),gem:c(s.gem),loot:s.loot.map(c),routes:s.routes.map(l),lasers:s.lasers.map(e=>({...e,start:c(e.start),end:c(e.end),shift:r()*3}))}}var c=1/60,l=11.4,u=6.3,d=1.65,f=.183,p=4.85,m=.56,h=Math.PI*.36,ee=4.75,g=(e,t,n)=>Math.max(t,Math.min(n,e)),_=e=>4.92-1.42*g((e-1.2)/3.6,0,1),v=(e,t)=>Math.hypot(e.x-t.x,e.z-t.z),y=(e,t)=>Math.atan2(t.x-e.x,t.z-e.z),b=e=>Math.atan2(Math.sin(e),Math.cos(e)),x=(e,t=Math.PI)=>({...e,yaw:t,stride:0,speed:0,dashing:!1}),te={x:0,z:0};function ne(e,t,n,r,i,a=0){let o=r,s=1/(t||1e-9),c=1/(n||1e-9);for(let t of i){let n=t.x-e.x,r=t.z-e.z,i=t.w/2+a,l=t.d/2+a,u=(n-i)*s,d=(n+i)*s,f=(r-l)*c,p=(r+l)*c,m=Math.max(Math.min(u,d),Math.min(f,p));m>=0&&m<o&&m<=Math.min(Math.max(u,d),Math.max(f,p))&&(o=m)}return o}function re(e,t,n,r,i=.32){let a=e.x,o=e.z;e.x=g(a+t,-11.4+i,l-i),e.z=g(o+n,-6.3+i,u-i);for(let t of r){let n=e.x-g(e.x,t.x-t.w/2,t.x+t.w/2),r=e.z-g(e.z,t.z-t.d/2,t.z+t.d/2),a=n*n+r*r;if(a>=i*i||a<1e-12)continue;let o=i/Math.sqrt(a)-1;e.x+=o*n,e.z+=o*r}let s=Math.hypot(e.x-a,e.z-o);e.speed=s*60,e.stride+=s*_(e.speed)}var ie=1.21;function ae(e,t){let n=v(e,t);n<1.21&&n>0&&(e.x=t.x+(e.x-t.x)*ie/n,e.z=t.z+(e.z-t.z)*ie/n)}function oe(e,t){return(t+e.shift)%e.period/e.period}function se(e,t){let n=t.end.x-t.start.x,r=t.end.z-t.start.z,i=g(((e.x-t.start.x)*n+(e.z-t.start.z)*r)/(n*n+r*r),0,1);return Math.hypot(e.x-t.start.x-i*n,e.z-t.start.z-i*r)<.22}function ce(e){return e.routes.map(e=>({...x(e[0],y(e[0],e[1])),waypoint:1,aggro:0,lure:-1,stun:0,focus:0,seen:new Set,target:i(0,0)}))}function le(e,t,n,r=ee){let i=v(e,t);return i>r||i>.78&&Math.abs(b(y(e,t)-e.yaw))>h*.5?!1:ne(e,(t.x-e.x)/i,(t.z-e.z)/i,i,n)>=i-.01}var ue=class e{job;tick=0;totalTicks=0;phase=`ready`;cause=`record`;travel=0;player;guards;frames=[];inputs=[];tracks=[];echoes=[];plates=[];onPlate=-1;charge=0;take=1;carrying=!1;open=!1;picked=[];catches=0;diversions=0;dashTime=0;cooldown=0;dashDir=i(0,0);seen=0;cue=()=>{};constructor(e){this.job=e,this.player=x(e.start),this.guards=ce(e),this.resetTake()}get time(){return this.tick*c}get elapsed(){return this.totalTicks*c}get remaining(){return Math.max(0,this.job.seconds-this.time)}get secured(){return this.picked.filter(Boolean).length}get medals(){return[this.phase===`won`,this.secured===3,this.elapsed<=this.job.par&&this.catches===0]}get score(){return Math.max(100,Math.round(1e4+2e3*this.secured-85*this.elapsed-300*this.catches+Math.min(this.diversions,3)*100))}get unassigned(){return this.job.plates.findIndex((e,t)=>!this.tracks.some(e=>e.plate===t))}get goal(){return this.carrying?`Escape through the green exit`:this.open?`Steal the diamond`:this.charge>0?`Stay on the plate to rewind`:this.unassigned===-1?`Head to the diamond`:this.job.plates.length>1?`Stand on a free blue plate`:`Stand on the blue plate`}resetTake(){this.tick=this.charge=this.cooldown=this.dashTime=this.seen=0,this.onPlate=-1,this.player=x(this.job.start),this.frames=[{...this.player}],this.inputs=[],this.guards=ce(this.job),this.plates=this.job.plates.map(()=>!1),this.carrying=this.open=!1,this.picked=this.job.loot.map(()=>!1),this.echoes=this.tracks.map(e=>({pose:e.frames[0],alpha:1,track:e})),this.phase=`ready`}playback(){let t=new e(this.job);return t.tracks=[...this.tracks],t.take=this.take,t.resetTake(),t}rewind(e){let t=e===`plate`?this.onPlate:-1;(e===`captured`||e===`laser`||e===`timeout`)&&this.catches++,this.cause=e,this.phase=`rewind`,this.travel=0,this.tracks.length>=4&&this.tracks.splice(this.tracks.findIndex(e=>e.plate<0),1),this.tracks.push({frames:this.frames,plate:t,reason:e,id:this.take}),this.cue(e,this.player)}updateEchoes(){for(let e of this.echoes){let t=e.track.frames,n=this.tick-t.length+1,r=t[t.length-1];n>0&&e.pose.speed!==0?e.pose={...r,speed:0,dashing:!1}:n<=0&&(e.pose=t[this.tick]),n>0&&e.track.plate<0&&(e.alpha=g((150-n)/40,0,1))}}updateGuards(){let e=!1;for(let t=0;t<this.guards.length;t++){let n=this.guards[t],r=this.job.routes[t];if(n.speed=0,n.stun>0){n.stun-=c;continue}if(n.lure<0){for(let{pose:e,alpha:t,track:r}of this.echoes)if(!(t<.25||n.seen.has(r.id))&&(le(n,e,this.job.blocks)||v(n,e)<2.4&&e.dashing)){n.lure=r.id,n.seen.add(r.id),n.aggro=2.6,n.focus=0,this.diversions++,this.cue(`distract`,n);break}}if(n.lure>=0){let e=this.echoes.find(e=>e.track.id===n.lure);if(e&&(n.target=e.pose),!e||!e.alpha||v(n,n.target)<.72||n.aggro<=0){n.stun=1.85,n.aggro=0,n.lure=-1;continue}}else{let t=le(n,this.player,this.job.blocks);if(!this.player.dashing&&t?(n.target=i(this.player.x,this.player.z),n.focus=Math.min(1,n.focus+c*2.6),n.focus>=1&&(n.aggro<=0&&this.cue(`alert`,n),n.aggro=1.9),e=!0):n.focus=Math.max(0,n.focus-c*1.7),!this.player.dashing&&v(n,this.player)<.72){this.rewind(`captured`);return}}let a=r[n.waypoint],o=n.aggro>0;if(o){if(n.aggro-=c,a=n.target,n.aggro<=0&&n.lure<0){let e=1/0;r.forEach((t,r)=>{let i=v(n,t),a=y(n,t);i<e&&ne(n,Math.sin(a),Math.cos(a),i,this.job.blocks,.27)>=i&&(e=i,n.waypoint=r)})}}else v(n,a)<.12&&(n.waypoint=(n.waypoint+1)%r.length,a=r[n.waypoint]);let s=y(n,a);n.yaw+=g(b(s-n.yaw),-.10666666666666667,c*6.4);let l=o?n.lure>=0?3.7:4.4:1.66+t*.18+(this.carrying?.38:0),u=Math.min(l*c,v(n,a));re(n,Math.sin(s)*u,Math.cos(s)*u,this.job.blocks,.28),ae(n,this.job.gem)}this.seen=e?Math.min(1,this.seen+c*4):Math.max(0,this.seen-c*2)}step(e=te){if(this.phase===`won`)return;if(this.phase===`rewind`){this.travel=Math.min(1,this.travel+c/.92);let e=Math.round((1-this.travel*this.travel)*(this.frames.length-1));this.player=this.frames[e],this.travel>=1&&(this.take++,this.resetTake(),this.cue(`reset`,this.player));return}let t=Math.hypot(e.x,e.z);if(this.phase===`ready`&&t<.05&&!e.dash)return;this.phase=`live`,this.inputs.push({...e}),this.tick++,this.totalTicks++,this.cooldown=Math.max(0,this.cooldown-c),this.dashTime=Math.max(0,this.dashTime-c);let n=this.player;e.dash&&!this.cooldown&&(this.cooldown=d,this.dashTime=f,this.dashDir=t>.05?i(e.x/t,e.z/t):i(Math.sin(n.yaw),Math.cos(n.yaw)),this.cue(`dash`,n)),n.dashing=this.dashTime>0;let r=n.dashing?this.dashDir:e;if(t>.05||n.dashing){let e=b(Math.atan2(r.x,r.z)-n.yaw);n.yaw+=e*(n.dashing?1:.39)}let a=c*(n.dashing?15.5:p/Math.max(1,t)),o=n.x,s=n.z;if(re(n,r.x*a,r.z*a,this.job.blocks),ae(n,this.job.gem),n.speed=60*Math.hypot(n.x-o,n.z-s),this.frames.push({...n}),this.updateEchoes(),this.onPlate=this.job.plates.findIndex((e,t)=>v(e,n)<=1.06&&!this.tracks.some(e=>e.plate===t)),this.onPlate>=0&&!this.carrying){if(this.charge||this.cue(`charge`,n),this.charge+=c,this.charge>=.56||e.rewind)return this.rewind(`plate`)}else this.charge=0;if(e.rewind&&this.tick>=9)return this.rewind(`record`);for(let e=0;e<this.plates.length;e++)this.plates[e]=this.echoes.some(({track:t,pose:n})=>t.plate===e&&v(n,this.job.plates[e])<=1.06);if(!this.open&&this.plates.every(Boolean)&&(this.open=!0,this.cue(`open`,this.job.gem)),!n.dashing){for(let e of this.job.lasers)if(oe(e,this.time)<.58&&se(n,e))return this.rewind(`laser`)}this.updateGuards(),this.phase===`live`&&(this.job.loot.forEach((e,t)=>{!this.picked[t]&&v(n,e)<.95&&(this.picked[t]=!0,this.cue(`loot`,e))}),!this.carrying&&this.open&&v(n,this.job.gem)<1.32&&(this.carrying=!0,this.cue(`gem`,n)),this.carrying&&v(n,this.job.start)<1.26?(this.phase=`won`,this.cue(`escape`,n)):this.remaining<=0&&this.rewind(`timeout`))}},de={camera:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-camera"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z" />
  <circle cx="12" cy="13" r="3" />
</svg>
`,pause:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-pause"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <rect x="14" y="3" width="5" height="18" rx="1" />
  <rect x="5" y="3" width="5" height="18" rx="1" />
</svg>
`,next:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-arrow-right"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M5 12h14" />
  <path d="m12 5 7 7-7 7" />
</svg>
`,loud:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-volume-2"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z" />
  <path d="M16 9a5 5 0 0 1 0 6" />
  <path d="M19.364 18.364a9 9 0 0 0 0-12.728" />
</svg>
`,muted:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-volume-x"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298z" />
  <path d="m16.5 14.5 5-5" />
  <path d="m16.5 9.5 5 5" />
</svg>
`,fullscreen:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-maximize"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M8 3H5a2 2 0 0 0-2 2v3" />
  <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
  <path d="M3 16v3a2 2 0 0 0 2 2h3" />
  <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
</svg>
`,exit:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-minimize"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M8 3v3a2 2 0 0 1-2 2H3" />
  <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
  <path d="M3 16h3a2 2 0 0 1 2 2v3" />
  <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
</svg>
`,gem:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-gem"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M10.5 3 8 9l4 13 4-13-2.5-6" />
  <path d="M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z" />
  <path d="M2 9h20" />
</svg>
`,daily:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-calendar-days"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M8 2v3" />
  <path d="M16 2v3" />
  <rect x="3" y="3" width="18" height="18" rx="2" />
  <path d="M3 9h18" />
  <path d="M8 13h.01" />
  <path d="M12 13h.01" />
  <path d="M16 13h.01" />
  <path d="M8 17h.01" />
  <path d="M12 17h.01" />
  <path d="M16 17h.01" />
</svg>
`,enter:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-corner-down-left"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M20 4v7a4 4 0 0 1-4 4H4" />
  <path d="m9 10-5 5 5 5" />
</svg>
`,settings:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-settings-2"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M14 17H5" />
  <path d="M19 7h-9" />
  <circle cx="17" cy="17" r="3" />
  <circle cx="7" cy="7" r="3" />
</svg>
`,rotate:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-rotate-ccw"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
  <path d="M3 3v5h5" />
</svg>
`,echo:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-rewind"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M12 6a2 2 0 0 0-3.414-1.414l-6 6a2 2 0 0 0 0 2.828l6 6A2 2 0 0 0 12 18z" />
  <path d="M22 6a2 2 0 0 0-3.414-1.414l-6 6a2 2 0 0 0 0 2.828l6 6A2 2 0 0 0 22 18z" />
</svg>
`,close:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-x"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M18 6 6 18" />
  <path d="m6 6 12 12" />
</svg>
`,home:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-house"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
  <path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
</svg>
`,play:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-play"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />
</svg>
`,lock:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-lock-keyhole"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="16" r="1" />
  <rect x="3" y="10" width="18" height="12" rx="2" />
  <path d="M7 10V7a5 5 0 0 1 10 0v3" />
</svg>
`,clock:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-timer"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <line x1="10" x2="14" y1="2" y2="2" />
  <line x1="12" x2="15" y1="14" y2="11" />
  <circle cx="12" cy="14" r="8" />
</svg>
`,help:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-circle-help"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="12" r="10" />
  <path d="M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5" />
  <path d="M12 17h.01" />
</svg>
`,list:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-layers"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />
  <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />
  <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />
</svg>
`,zap:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-zap"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z" />
</svg>
`,check:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-check"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M20 6 9 17l-5-5" />
</svg>
`,down:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-chevron-down"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="m6 9 6 6 6-6" />
</svg>
`,plate:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-diamond"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M2.7 10.3a2.41 2.41 0 0 0 0 3.41l7.59 7.59a2.41 2.41 0 0 0 3.41 0l7.59-7.59a2.41 2.41 0 0 0 0-3.41L13.7 2.71a2.41 2.41 0 0 0-3.41 0Z" />
</svg>
`,door:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-door-open"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M10 21H2" />
  <path d="M10 3H7a2 2 0 0 0-2 2v16" />
  <path d="M14 12h.01" />
  <path d="M19 21V5a2 2 0 0 0-1.675-1.974l-6.163-1.013A1 1 0 0 0 10 3v18a1 1 0 0 0 1.124.992z" />
  <path d="M22 21h-3" />
</svg>
`,target:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-crosshair"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="12" r="10" />
  <line x1="22" x2="18" y1="12" y2="12" />
  <line x1="6" x2="2" y1="12" y2="12" />
  <line x1="12" x2="12" y1="6" y2="2" />
  <line x1="12" x2="12" y1="22" y2="18" />
</svg>
`,info:`<!-- @license lucide-static v1.97.0 - ISC -->
<svg
  class="lucide lucide-info"
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <circle cx="12" cy="12" r="10" />
  <path d="M12 16v-4" />
  <path d="M12 8h.01" />
</svg>
`},S=e=>de[e].replace(`<svg`,`<svg aria-hidden="true" focusable="false"`).replace(/<!--[\s\S]*?-->/,``),et=`<svg viewBox="0 0 456 229" class="wordmark" aria-label="Double Take" role="img">
  <g fill-rule="evenodd" transform="translate(46,3) skewX(-11)">
    <g fill="#fff6e5">
      <path d="M0 0H49L63 14V78L49 92H0ZM24 19V73H36L39 70V22L36 19Z"/>
      <path d="M83 0H122L134 12V80L122 92H83L71 80V12ZM98 19L95 22V70L98 73H107L110 70V22L107 19Z"/>
      <path d="M142 0H166V70L169 73H178L181 70V0H205V80L193 92H154L142 80Z"/>
      <path d="M213 0H265L276 11V36L266 45L277 54V81L266 92H213ZM237 18V37H249L252 34V21L249 18ZM237 54V74H250L253 71V57L250 54Z"/>
      <path d="M285 0H309V72H337V92H285ZM344 0H400V20H368V36H396V55H368V72H400V92H344Z"/>
    </g>
    <g fill="#ff5426" transform="translate(0,100)">
      <path d="M0 0H98L93 27H66V124H32V27H0Z"/>
      <path d="M106 0H154L183 124H148L144 103H115L111 124H77ZM129 23L119 78H140Z"/>
      <path d="M191 0H224V47L253 0H291L250 58L287 124H248L224 72V124H191Z"/>
      <path d="M299 0H400V27H333V49H391V74H333V97H400V124H299Z"/>
    </g>
  </g>
</svg>`,C=e=>(``+e).padStart(2,`0`),tt=e=>e.toLocaleString(`en-US`),w=e=>`<kbd>${e}</kbd>`,T=(e,t,n)=>`<button class="tool" data-do="${e}" title="${n}" aria-label="${n}">${S(t)}</button>`,E=(e,t,n=`play`)=>`<button data-do="${e}" class="action">${S(n)}<strong>${t}</strong><span>${S(`enter`)}</span></button>`,D=(e,t,n)=>`<button data-do="${e}" class="secondary">${S(n)}${t}</button>`,nt=e=>T(`sound`,e.muted?`muted`:`loud`,e.muted?`Enable sound`:`Mute sound`),rt=()=>document.fullscreenEnabled?T(`fullscreen`,document.fullscreenElement?`exit`:`fullscreen`,`Toggle fullscreen`):``,it=`<svg viewBox="0 0 40 24" class="brand" aria-hidden="true"><path fill="currentColor" d="M19 0L13 24 0 12ZM39 0L33 24 20 12Z"/></svg>`,at=Array.from({length:26},(e,t)=>`<i style="--i:${t};--x:${t*397%99}%;--y:${t*139%95}%;--s:${t*18%5+3}s"></i>`).join(``);function ot(e,t){return`<section class="hud">
    <div class="top">
      <div class="mission">
        <div class="caption">${e.seed>3?`Daily`:`Heist ${C(e.seed)}`} <i></i> ${e.title}</div>
        <strong id="goal" aria-live="polite"></strong>
      </div>
      <div class="timer">
        <b id="time">00:30</b>
        <span><i></i> Take <em id="take">01</em></span>
      </div>
      <div class="tools"><span class="total" title="Optional gold"><i class="coin"></i><b id="coins">0</b> / 3</span>${T(`camera`,`camera`,`Switch camera (C)`)}${nt(t)}${T(`pause`,`pause`,`Pause (Esc)`)}</div>
    </div>
    <div id="target" class="guide"></div>
    <div id="you" class="guide self">You${S(`down`)}</div>
    <div id="pin"></div>
    <div id="notice" role="status"></div>
    <div id="reversal"><b></b><p></p></div>
    <aside class="controls">
      <div class="crew">${S(`echo`)}<span id="ghosts"></span></div>
      <div class="control-line">
        <span>${w(`WASD`)} Move</span>
        <button data-do="dash">${w(`Space`)} Dash</button>
        <button data-do="rewind">${w(`R`)} Rewind</button>
      </div>
      <div class="touch-line">
        <button data-do="rewind">${S(`echo`)}<span>Rewind</span></button>
        <button data-do="dash">${S(`zap`)}<span>Dash</span></button>
      </div>
      <button data-do="help" class="hint">${S(`help`)}<span>Controls</span></button>
    </aside>
    <div class="stick"><i></i></div>
    <div class="dash-meter"><i></i></div>
    <div id="performance" ${t.stats?``:`hidden`}></div>
  </section>`}var st=e=>`<i class="medal ${e?`earned`:``}">${S(`gem`)}</i>`,ct=(e=[])=>[0,1,2].map(t=>st(!!e[t])).join(``),lt=e=>O(`Choose heist`,`Contracts`,[...o,s()].map((t,n)=>{let r=e.jobs[t.seed];return((e,t,n,r,i,a)=>`<button class="slot" style="--tone:${r}" data-do="${e}">
  <span class="num">${t}</span><span class="jobname"><b>${n}</b><small>${i?tt(i)+` pts`:t===`01`?`One plate · Two guards`:t===`02`?`Two plates · One laser`:t===`03`?`Two plates · Three lasers`:`New patrols at 00:00 UTC`}</small></span>
  <span class="medals">${ct(a)}</span>${S(`next`)}</button>`)(n<3?`job`+n:`daily`,n<3?C(n+1):`24H`,t.title,`#`+t.color.toString(16).padStart(6,`0`),r?.score,r?.medals)}).join(``)+`<p class="sub">All rooms are open. Start with The Atrium to learn the rewind.</p>`);function O(e,t,n,r=!0){return`<section class="sheet" role="dialog" aria-modal="true" aria-label="${e}">
    ${r?T(`back`,`close`,`Back`):``}
    <div class="caption">${it} ${t}</div><h2>${e}</h2>
    ${n}</section>`}var ut=(e,t,n)=>`<div class="explain">${S(e)}<div><b>${t}</b><p>${n}</p></div></div>`,dt=class{view;original;replay;sound;holder;slider;status;play;angle;request=0;last=0;cursor=0;stopped=!1;follow=!0;wasFollowing;constructor(e,t,n,r,i){this.view=n,this.wasFollowing=n.follow,n.follow=!1,n.resetCamera(),this.original=t,this.sound=r,this.replay=t.playback(),this.follow=i,e.insertAdjacentHTML(`beforeend`,`<div class="screening">
      <div class="film-top"><span><i></i> Escape replay &nbsp; / &nbsp; Take ${C(t.take)}</span>
        ${T(`finishfilm`,`close`,`Back to results`)}
      </div>
      <div class="film-bottom">
        ${T(`playfilm`,`pause`,`Pause replay`)}
        <input aria-label="Replay position" type="range" step="1" min="0" max="${t.tick}" value="0">
        <small></small>
        <button class="angle" data-do="angle"></button>
      </div></div>`);let a=this.holder=e.querySelector(`.screening`);this.slider=a.querySelector(`input`),this.status=a.querySelector(`small`),this.play=a.querySelector(`[data-do=playfilm]`),this.angle=a.querySelector(`.angle`),this.slider.addEventListener(`input`,()=>{this.pause(),this.cursor=Number(this.slider.value),this.draw(!1),this.buttons()}),this.buttons(),this.clear(),this.draw(!1),this.run()}clear(){this.view.stage&&(this.view.stage.bursts=[])}buttons(){let e=this.cursor>=this.original.tick;this.play.innerHTML=S(e?`rotate`:this.stopped?`play`:`pause`),this.play.setAttribute(`aria-label`,this.play.title=e?`Replay again`:this.stopped?`Resume replay`:`Pause replay`),this.angle.textContent=this.follow?`Wide view`:`Follow thief`}switchAngle(){this.follow=!this.follow,this.view.resetCamera(),this.buttons(),this.draw(!1)}draw(e){let t=Math.floor(this.cursor);t<this.replay.tick&&(this.replay=this.original.playback(),this.clear());let n=this.replay;e||this.clear(),n.cue=(t,r)=>{e&&(this.sound.cue(t),this.view.stage?.burst(t,r,n.time))};for(let e=n.tick;e<t;e++)n.step(this.original.inputs[e]);this.view.render(n,this.cursor/60,1/60,this.follow),this.slider.value=``+t,this.status.textContent=(t/60).toFixed(1)+` / `+this.original.time.toFixed(1)+`s`}run=()=>{if(this.stopped)return;let e=performance.now(),t=this.last?g((e-this.last)/1e3,0,.09):0;this.last=e,this.cursor=Math.min(this.original.tick,this.cursor+t*60*.72),this.draw(!0),this.cursor>=this.original.tick?this.pause():this.request=requestAnimationFrame(this.run)};pause(){this.stopped=!0,this.buttons(),cancelAnimationFrame(this.request)}toggle(){this.stopped?(this.cursor>=this.original.tick&&(this.cursor=0),this.stopped=!1,this.last=0,this.buttons(),this.run()):this.pause()}redraw(){this.draw(!1)}close(){this.pause(),this.clear(),this.holder.remove(),this.view.follow=this.wasFollowing,this.view.resetCamera()}},en=`double-take:v1`;function k(e){try{return localStorage.setItem(en,JSON.stringify(e)),!0}catch{return!1}}var A=e=>document.getElementById(e);function j(e,t){e.textContent!==t&&(e.textContent=t)}function M(e,t,n){e.style.left=Math.round(t)+`px`,e.style.top=Math.round(n)+`px`}var tn=class{goal=A(`goal`);timer=A(`time`);take=A(`take`);ghosts=A(`ghosts`);coins=A(`coins`);target=A(`target`);self=A(`you`);note=A(`notice`);pin=A(`pin`);rewind=A(`reversal`);stats=A(`performance`);meter=document.querySelector(`.dash-meter`);active=``;expires=0;startTime=0;hint=!1;say(e,t=2.4,n=!1){j(this.note,e),this.note.classList.toggle(`warn`,n),this.expires=t}cue(e,t){switch(e){case`reset`:{this.startTime=0;let e=t.cause===`plate`?t.unassigned===-1?`Your echo will hold the plate. Go for the diamond.`:`One echo ready. Head to the next plate.`:t.cause===`laser`?`Dash through a red beam, or wait for green.`:t.cause===`timeout`?`Time ran out. Your echo will repeat that route.`:`Your last run can distract the guards. Try a new route.`;this.say(e,2.8);break}case`loot`:this.say(`Gold secured  +2,000`,.94);break;case`charge`:this.say(`Hold still…`,.68);break;case`open`:t.carrying||this.say(`Vault open`,.91);break;case`gem`:this.say(`Diamond secured. Get out!`,1.55);break;case`alert`:this.say(`Spotted! Dash past the guard.`,1.18,!0);break;case`distract`:t.time>1.35&&!t.carrying&&this.expires<.3&&this.say(`Echo distracted a guard`,1);break;case`dash`:break;case`escape`:this.say(``);break;default:{let t=e===`plate`?`Echo ready`:e===`timeout`?`Time’s up`:e===`record`?`Rewinding`:e===`laser`?`Laser tripped`:`Caught`;j(this.rewind.querySelector(`b`),t),j(this.rewind.querySelector(`p`),e===`plate`?`Your past self will hold this plate.`:`Your last route is now a decoy.`),this.say(``)}}}update(e,t,n,r){let i=e.phase===`rewind`;this.rewind.parentElement.classList.toggle(`reversing`,i),e.phase===`live`&&(this.expires-=r,this.startTime+=r,this.expires<=0&&j(this.note,``),!e.open&&!e.charge&&!this.hint&&v(e.player,e.job.gem)<1.4&&e.unassigned>=0&&(this.hint=!0,this.say(`Locked. Leave an echo on each blue plate.`,2.8,!0))),j(this.goal,e.goal),j(this.timer,`00:`+C(Math.ceil(e.remaining))),this.timer.parentElement.classList.toggle(`urgent`,e.remaining<6),j(this.take,C(e.take)),j(this.coins,``+e.secured);let a=e.echoes.length;j(this.ghosts,a+(a===1?` echo`:` echoes`));let o=t.project(e.player,2.03);this.self.hidden=e.phase!==`ready`||e.take>1,this.self.hidden||M(this.self,o.x,o.y);let s=e.unassigned,c=e.carrying?e.job.start:s===-1?e.job.gem:e.job.plates[s],l=e.carrying?`Exit`:s>=0?`Hold`:e.open?`Steal`:`Vault`,u=e.carrying?.47:s<0?2.61:.62,f=t.project(c,u),p=Math.min(64,t.width*.113),m=g(f.x,p,t.width-p);this.target.hidden=v(e.player,c)<1.31&&(e.carrying||s>=0),l!==this.active&&(this.active=l,this.target.innerHTML=`<button data-do="objective" aria-label="Move to ${l===`Hold`?`plate`:l===`Exit`?`exit`:`diamond`}">${l}</button>${S(`down`)}`,this.target.classList.toggle(`locked`,l===`Vault`),this.target.classList.toggle(`green`,e.carrying)),this.target.classList.toggle(`left`,f.x<p),this.target.classList.toggle(`right`,f.x>t.width-p),j(this.target.querySelector(`button`),f.x!==m&&s>=0&&!e.carrying?`Plate`:l);let h=t.width<=720&&t.height>t.width,ee=Math.abs(m-t.width*.5)<112,_=h?Math.max(210,t.height*.28):ee?Math.max(105,t.height*.219):Math.max(99,t.height*.177),y=t.height*(h?.76:.805);this.target.classList.toggle(`above`,f.y<_-9&&m===f.x),M(this.target,m,g(f.y,Math.min(_,y),y));let b=n.path.at(-1);if(this.pin.hidden=!b||v(b,c)<1.1,!this.pin.hidden){let e=t.project(b,0);M(this.pin,e.x,e.y)}let x=t.project(e.player,-.03);this.meter.style.display=e.cooldown>0?`block`:`none`,e.cooldown>0&&(M(this.meter,x.x,x.y+11),this.meter.children[0].setAttribute(`style`,`transform:scaleX(`+(1-e.cooldown/d)+`)`))}},nn=class{age=0;rolling=[];good=0;sample(e,t,n){if(this.age++,this.age<12||e>.24||e<=0||(this.rolling.push(e),this.rolling.length<45))return;let r=this.rolling.sort((e,t)=>e-t),i=r.reduce((e,t)=>e+t,0)/r.length,a=r[Math.floor(.9*r.length)];if(!n.hidden){let e=t.renderer.info.render;j(n,`${Math.round(1/i)} FPS · ${(i*1e3).toFixed(1)} ms · ${e.calls} draws · ${Math.round(e.triangles/1e3)}k tris · ${t.dpr.toFixed(2)}×`)}if(t.quality===`auto`){let e=Math.min(t.maxDpr,Math.max(.7,t.maxDpr*.55));i>.0208&&a>.022&&t.dpr>e+.03?(t.resolution(Math.max(e,t.dpr*.85)),this.good=0):i<.01775&&a<.019&&t.dpr<t.maxDpr-.04?++this.good>=6&&(t.resolution(t.dpr+.08),this.good=0):this.good=0}this.rolling=[]}},rn=class{ctx;master;score;music;cache=new Map;muted=!1;playing=!1;start(){if(!this.muted&&window.AudioContext){if(!this.ctx){let e=this.ctx=new AudioContext;this.master=e.createGain(),this.master.gain.value=.74,this.master.connect(e.destination),this.score=e.createGain(),this.score.gain.value=0,this.score.connect(this.master);for(let t of[`cues`,`wind`,`midnight`])fetch(`./`+t+`.mp3`).then(e=>e.arrayBuffer()).then(t=>e.decodeAudioData(t)).then(e=>{this.cache.set(t,e),t===`midnight`&&this.volume()}).catch(()=>{})}this.ctx.state===`suspended`&&this.ctx.resume(),this.volume()}}volume(){let e=this.ctx,t=this.cache.get(`midnight`);e&&this.score&&this.master&&(!this.music&&t&&(this.music=e.createBufferSource(),this.music.buffer=t,this.music.loop=!0,this.music.loopEnd=Math.min(48,t.duration),this.music.connect(this.score),this.music.start()),this.master.gain.setTargetAtTime(this.muted||document.hidden?0:.74,e.currentTime,.025),this.score.gain.setTargetAtTime(this.playing?.36:.082,e.currentTime,.17))}play(e,t,n,r,i,a=0){let o=this.cache.get(e),s=this.ctx;if(!s||!this.master||!o||this.muted)return;let c=s.createBufferSource(),l=s.createGain();c.buffer=o,c.playbackRate.value=r,c.connect(l),l.connect(this.master);let u=s.currentTime+a,d=u+n/r;l.gain.setValueAtTime(0,u),l.gain.linearRampToValueAtTime(i,u+.012),l.gain.setValueAtTime(i,Math.max(u+.013,d-.085)),l.gain.linearRampToValueAtTime(0,d),c.start(u,t,n)}click(){this.play(`cues`,.062,.163,1.8,.61)}cue(e){switch(e){case`dash`:this.play(`wind`,.49,1.06,2.94,.48);break;case`alert`:this.play(`cues`,4.06,.64,1.32,.26);break;case`open`:this.play(`cues`,.045,1.59,1.45,.77);break;case`distract`:this.play(`cues`,.09,.52,2.18,.27);break;case`gem`:this.play(`cues`,2.06,1.85,.96,.83);break;case`escape`:this.play(`cues`,.12,1.4,1.23,.86),this.play(`cues`,2.04,1.93,.81,.84,.28);break;case`loot`:this.play(`cues`,2.13,.64,1.75,.68);break;case`charge`:this.play(`cues`,.16,.79,1.77,.71);break;case`reset`:break;case`timeout`:case`laser`:case`captured`:this.play(`cues`,4.06,1.47,1.54,.43),this.play(`wind`,.33,1.29,1.48,.9);break;default:this.play(`wind`,.26,1.41,1.55,1)}}},an=`modulepreload`,on={},sn={},cn=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw delete e[t],n});return e[t]=i,i},ln=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e,i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);r=function(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}(t.map(t=>{var r;t=function(e,t){return new URL(e,t).href}(t,n);let i=(r=t,import.meta.resolve?new URL(import.meta.resolve(r)):new URL(r,import.meta.url)),o=i.pathname.endsWith(`.css`);return cn(on,i.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}let t=o?e.styles:e.all,n=o?sn[i.href]:void 0;if(!n&&t.has(i.href))return;let r=document.createElement(`link`);if(r.rel=o?`stylesheet`:an,o||(r.as=`script`),r.crossOrigin=``,r.href=i.href,a&&r.setAttribute(`nonce`,a),n&&delete sn[i.href],n?.isConnected?n.replaceWith(r):document.head.appendChild(r),o)return new Promise((e,t)=>{let n=a=>{r.removeEventListener(`load`,n),r.removeEventListener(`error`,n),a.type===`error`?(sn[i.href]=r,t(Error(`Unable to preload CSS for ${i}`))):e(a)};r.addEventListener(`load`,n),r.addEventListener(`error`,n)})})}).filter(e=>e!==void 0))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})},N=document.getElementById(`ui`),P=document.querySelector(`canvas`),F=function(){let e={jobs:{},quality:`auto`,muted:!1,effects:!matchMedia(`(prefers-reduced-motion: reduce)`).matches,stats:!1,follow:!1};try{let t=JSON.parse(localStorage.getItem(en)||`{}`);if(t&&t.jobs&&typeof t.jobs==`object`)return{...e,...t}}catch{}return e}(),I=new rn;I.muted=F.muted;var L,R,z,B,un,V=`menu`,H=[],dn={best:!1,saved:!0},U,W=0,G=0,K=0,q=0,er=0,tr,nr=()=>tr??=Promise.all([ln(()=>import(`./view-DQ7hyhFS.js`),__vite__mapDeps([0,1,2]),import.meta.url),ln(()=>import(`./controls-xu-uWE5S.js`),__vite__mapDeps([3,2]),import.meta.url),ln(()=>import(`./three.module-BTC6DlyF.js`),__vite__mapDeps([1,2]),import.meta.url)]),J=new Image;J.decoding=`async`;function rr(){J.src||=`./bay.webp`,nr().catch(()=>{tr=void 0})}function Y(){document.body.classList.toggle(`motion-off`,!F.effects),I.muted=F.muted,I.volume(),L&&(L.motion=F.effects,L.follow=!!F.follow,F.quality!==L.quality&&L.setQuality(F.quality)),N.querySelector(`[data-do="camera"]`)?.setAttribute(`aria-pressed`,String(!!F.follow)),B&&(B.stats.hidden=!F.stats)}function ir(){z&&(z.clear(),z.enabled=!1),V=`menu`,H=[],cancelAnimationFrame(q),I.playing=!1,I.volume(),N.innerHTML=function(e){let t=o.findIndex(t=>!e.jobs[t.seed]);return`<main class="menu">
    <div class="sparks">${at}</div>
    <div class="tools">${nt(e)}${T(`settings`,`settings`,`Settings`)}${rt()}</div>
    <div class="title-block">
      <div class="eyebrow">${it} A time-loop heist</div>
      <h1>${et}</h1>
      <p>Steal the diamond. Escape with help<br class="break"> from your past selves.</p>
      <nav>
        ${E(`start`,t>0?`Continue heist`:`Start heist`)}
        ${D(`jobs`,`Choose heist`,`list`)}
        ${D(`help`,`How to play`,`help`)}
      </nav>
    </div>
    <button class="daily" data-do="daily">${S(`daily`)}<span><b>Daily heist</b><small>${e.jobs[s().seed]?`Completed today`:`New route every day`}</small></span>${S(`next`)}</button>
    <button class="credits" data-do="credits">${S(`info`)} Credits</button>
  </main>`}(F)}function X(){var e;let t=H.at(-1);if(N.querySelector(`.overlay`)?.remove(),z&&(z.enabled=!t&&V===`game`,t&&z.clear()),I.playing=V===`game`&&!t,I.volume(),N.firstElementChild instanceof HTMLElement&&(N.firstElementChild.inert=!!t),G=0,!t){V===`game`&&or();return}cancelAnimationFrame(q);let n=t===`pause`?function(e){return O(`Paused`,e.title,E(`resume`,`Resume`)+D(`restart`,`Restart heist`,`rotate`)+D(`help`,`How to play`,`help`)+D(`settings`,`Settings`,`settings`)+D(`menu`,`Main menu`,`home`))}(R.job):t===`settings`?function(e){let t=(e,t,n)=>`<button class="option" data-do="${t}" aria-pressed="${n}">${e}<span>${n?`On`:`Off`}</span></button>`;return O(`Settings`,`Preferences`,`<div class="option static">Graphics<div class="switch">${[`auto`,`high`,`eco`].map(t=>`<button data-do="quality-${t}" aria-pressed="${t===e.quality}">${t}</button>`).join(``)}</div></div>
    <p class="sub">Auto adjusts resolution for the frame rate. Eco lowers resolution and cuts particles. High favors detail.</p>`+t(`Sound`,`sound`,!e.muted)+t(`Motion effects`,`effects`,e.effects)+t(`Follow camera`,`follow`,!!e.follow)+t(`Performance display`,`stats`,e.stats)+E(`back`,`Done`,`check`))}(F):t===`help`?(e=V===`game`,O(`How to play`,`Field notes`,ut(`plate`,`Hold a blue plate`,`Stand still on it for half a second. Time rewinds and a blue echo repeats your route, holding the plate for you.`)+ut(`gem`,`Steal the diamond`,`Get every plate held at once. Walk into the diamond, then run back to the green exit. Gold tokens are optional.`)+ut(`echo`,`Turn a mistake into a decoy`,`If caught, your next take gets an echo that can fool guards. You can also rewind early. Each take has its own clock.`)+`<div class="bindings"><span>${w(`WASD`)} ${w(`↑←↓→`)} Move</span><span>${w(`Space`)} Dash through danger</span><span>${w(`R`)} Rewind</span><span>${w(`C`)} Camera</span><span>${w(`Esc`)} Pause</span></div>
    <p class="sub">Click or tap to move. On touchscreens, drag to steer. Use a WebGL 2 browser with a keyboard, mouse or touchscreen. Landscape works best.</p>`+E(e?`back`:`start`,e?`Got it`:`Start heist`,`next`))):t===`credits`?O(`Credits`,`Double Take`,`<p>Designed and built by kittu181707 with OpenAI Codex. Original character rigs, museum, lighting and game logic were made for this game.</p>
    <p>Cover and window backdrops created with OpenAI Imagegen. Original score and effects created with OpenAI Sound.</p>
    <p>The game uses Three.js, Lucide icons, Barlow, Barlow Condensed and IBM Plex Mono.</p><p><a href="./licenses.txt" target="_blank" rel="noopener">Third-party licenses ↗</a></p>`+E(`back`,`Back`,`check`)):t===`jobs`?lt(F):t===`won`?function(e,t,n){let r=e.job.seed<3,i=(t,n)=>`<div class="result ${e.medals[t]?`met`:``}">${st(e.medals[t])}${n}</div>`;return O(`Heist complete`,e.job.title,`
    <div class="score"><strong>${tt(e.score)}</strong> pts <small>${t?`Personal best`:``}</small></div>
    <div class="run"><span>${e.elapsed.toFixed(2)}s</span><span>${e.take} takes</span><span>${e.diversions} distraction${e.diversions===1?``:`s`}</span></div>
    ${i(0,`Escaped with `+e.job.stone)}
    ${i(1,`All gold on the final take (`+e.secured+`/3)`)}
    ${i(2,`No captures or timeouts · Under `+e.job.par+`s total`)}
    ${n?``:`<p class="sub">Storage disabled. Scores last until you close this tab.</p>`}
    ${E(r?`next`:`again`,r?`Next heist`:`Play again`,r?`next`:`rotate`)}
    ${D(`film`,`Watch escape`,`play`)}
    ${r?D(`again`,`Play again`,`rotate`):D(`jobs`,`Choose heist`,`list`)}
    ${D(`menu`,`Main menu`,`home`)}`,!1)}(R,dn.best,dn.saved):O(`Unable to load`,`Display check`,`<p>Use a current browser with WebGL 2 and hardware acceleration enabled. Check your connection and reload.</p>`+E(`reload`,`Reload`,`rotate`),!1);N.insertAdjacentHTML(`beforeend`,`<div class="overlay">${n}</div>`),document.querySelector(`.overlay .action,.overlay .slot`)?.focus({preventScroll:!0})}function Z(e){H.push(e),X()}function ar(){[`won`,`error`].includes(H.at(-1)??``)||(H.pop(),X())}function or(){cancelAnimationFrame(q),q=requestAnimationFrame(sr)}function sr(e){if(H.length||V!==`game`)return;let t=G?(e-G)/1e3:1/60,n=Math.min(.105,t);for(G=e,W+=n,K+=n;K>=.016666666666666666&&R.phase!==`won`;)R.step(z.read(R)),K-=c;R.phase!==`ready`&&(L.intro=0),L.render(R,W,n),N.classList.toggle(`opening`,L.intro>.12),B.update(R,L,z,n),un.sample(t,L,B.stats),R.phase===`won`&&(er+=n)>.64?(dn=function(e,t){let n=e.job.seed.toString(),r=t.jobs[n],i=!r||e.score>r.score;t.jobs[n]={score:Math.max(r?.score||0,e.score),time:Math.min(r?.time||1/0,e.elapsed),medals:e.medals.map((e,t)=>e||!!r?.medals?.[t])};for(let r in t.jobs)+r>3&&r!==n&&e.job.seed>3&&delete t.jobs[r];return{best:i,saved:k(t)}}(R,F),Z(`won`)):q=requestAnimationFrame(sr)}async function Q(e){if(V!==`loading`){V=`loading`,rr(),I.start(),H=[],cancelAnimationFrame(q),N.querySelector(`.overlay`)?.remove(),N.insertAdjacentHTML(`beforeend`,`<div class="loader" role="status">Entering `+e.title+`</div>`);try{await new Promise(e=>requestAnimationFrame(()=>e()));let[{View:t},{Controls:n},{Texture:r}]=await nr(),i=e.sky===`bay`?J:new Image;i!==J&&(i.src=`./`+e.sky+`.webp`),await i.decode(),L||(L=new t(P,new r(i)),L.bay.needsUpdate=!0,L.setQuality(F.quality),z=new n(P,()=>R,()=>L));let a=!R||R.job.seed!==e.seed;if(a){if(L.bay.image!==i){L.bay.dispose();let e=new r(i);e.colorSpace=L.bay.colorSpace,e.needsUpdate=!0,L.bay=e}L.setup(e)}R=new ue(e),z.clear(),z.enabled=!0,K=G=er=W=0,N.innerHTML=ot(e,F),B=new tn,un=new nn,Y(),L.resetCamera(),L.intro=F.effects&&a&&L.width>580?1.72:0,N.classList.toggle(`opening`,L.intro>0),e.lasers.length&&B.say(`Dash through red lasers or cross on green.`,3.5),R.cue=(e,t)=>{(R.phase===`rewind`||e===`reset`)&&z.clear(),B.cue(e,R),I.cue(e),F.effects&&L.stage?.burst(e,t,W)},L.stage&&(L.stage.bursts=[]),L.render(R,0,1/60),B.update(R,L,z,0),V=`game`,I.playing=!0,I.volume(),or()}catch(e){console.error(`Unable to enter the museum`,e),ir(),Z(`error`)}}}function cr(){F.muted=!F.muted,Y(),F.muted||I.start(),document.querySelectorAll(`.tool[data-do=sound]`).forEach(e=>{e.innerHTML=S(F.muted?`muted`:`loud`),e.title=F.muted?`Enable sound`:`Mute sound`,e.setAttribute(`aria-label`,e.title)}),k(F),H.at(-1)===`settings`&&X()}function $(e){if(V!==`loading`){if(U)e===`playfilm`&&U.toggle(),e===`angle`&&U.switchAngle(),e===`finishfilm`&&(U.close(),U=void 0,N.querySelector(`.hud`).hidden=!1,L.render(R,W,.5),X());else if(e===`sound`)cr();else if(e===`objective`)z.objective(R);else if(e===`dash`||e===`rewind`)z?.enabled&&(z[e]=!0);else switch(I.start(),I.click(),e){case`start`:Q(o.find(e=>!F.jobs[e.seed])??o[0]);break;case`daily`:Q(s());break;case`film`:N.querySelector(`.overlay`)?.remove(),N.querySelector(`.hud`).hidden=!0,U=new dt(N,R,L,I,F.effects),I.playing=!0,I.volume();break;case`menu`:ir();break;case`next`:Q(o[R.job.seed]??o[0]);break;case`again`:case`restart`:Q(R.job);break;case`back`:case`resume`:ar();break;case`settings`:case`jobs`:case`credits`:case`help`:case`pause`:Z(e);break;case`fullscreen`:(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>document.querySelector(`[data-do=fullscreen]`)?.remove());break;case`camera`:L.intro=0,F.follow=!F.follow,Y(),k(F);break;case`reload`:location.reload();break;default:if(e.startsWith(`job`)){Q(o[+e.slice(3)]);break}e.startsWith(`quality-`)&&(F.quality=e.slice(8)),(e===`effects`||e===`stats`||e===`follow`)&&(F[e]=!F[e]),Y(),k(F),X(),document.querySelector(`.overlay [data-do="${e}"]`)?.focus()}}}var lr=new Set([`objective`,`dash`,`rewind`]);function ur(){U?.pause(),V===`game`&&!H.length&&R.phase!==`won`&&Z(`pause`),I.volume()}N.addEventListener(`pointerdown`,e=>{let t=e.target.closest(`button[data-do]`)?.dataset.do;e.button===0&&t&&lr.has(t)&&(e.preventDefault(),$(t))}),N.addEventListener(`click`,e=>{let t=e.target,n=t.closest(`button[data-do]`);if(n){if(e.detail!==0&&lr.has(n.dataset.do))return;n.blur(),$(n.dataset.do)}else t.classList.contains(`overlay`)&&ar()}),window.addEventListener(`keydown`,e=>{if(!(e.repeat||e.metaKey||e.altKey||e.ctrlKey||V===`loading`)){if(U)e.key===`Escape`&&$(`finishfilm`),e.code===`Space`&&(e.preventDefault(),U.toggle());else{if((e.key===`Escape`||e.code===`KeyP`&&V===`game`)&&(e.preventDefault(),H.length?ar():V===`game`&&R.phase!==`won`&&Z(`pause`)),e.key===`Enter`&&!(document.activeElement instanceof HTMLButtonElement)&&(e.preventDefault(),!H.length&&V===`menu`?$(`start`):document.querySelector(`.overlay .action`)?.click()),e.key===`Tab`&&H.length){let t=[...document.querySelectorAll(`.overlay button,.overlay a`)],n=t.indexOf(document.activeElement);(e.shiftKey&&n<=0||!e.shiftKey&&n===t.length-1)&&(e.preventDefault(),t[e.shiftKey?t.length-1:0]?.focus())}e.code===`KeyC`&&V===`game`&&!H.length&&$(`camera`),e.code===`KeyM`&&cr()}}}),window.addEventListener(`blur`,ur),document.addEventListener(`visibilitychange`,()=>{document.hidden?ur():I.volume()}),document.addEventListener(`fullscreenchange`,()=>{let e=document.querySelector(`[data-do=fullscreen]`);e&&(e.innerHTML=S(document.fullscreenElement?`exit`:`fullscreen`))}),window.addEventListener(`resize`,()=>{L&&(L.resize(),U?U.redraw():V===`game`&&(L.render(R,W,.3),B.update(R,L,z,0)))}),P.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),Z(`error`)}),P.addEventListener(`webglcontextrestored`,()=>{R&&(L.setup(R.job),H=[`pause`],X())}),Y(),ir(),window.addEventListener(`load`,rr,{once:!0});export{ee as a,g as c,ne as d,_ as f,u as i,v as l,h as n,ie as o,i as p,l as r,b as s,m as t,oe as u};