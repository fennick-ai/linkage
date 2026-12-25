const L=require('../core.js');const {mk}=require('./gen.js');const fs=require('fs');
const r3=v=>Math.round(v*1000)/1000;
function round(m){m.joints.forEach(j=>{j.x=r3(j.x);j.y=r3(j.y)});return m}
function trace(m,pen,N){const sw=L.sweep(L.prep(m),N||360);return{sw,tr:L.penTrace(sw,pen)}}
function bbox(pts,pad){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;pts.forEach(p=>{x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y)});return[r3(x0-pad),r3(y0-pad),r3(x1+pad),r3(y1+pad)]}
function bestRun(tr,tol,full){const n=tr.length;let best=null;
  for(let i=0;i<n;i+=1)for(let len=20;len<n*0.8;len+=2){const a=tr[i],b=tr[(i+len)%n];const ch=Math.hypot(b.x-a.x,b.y-a.y);if(best&&ch<=best.ch)continue;let dev=0;for(let k=1;k<len;k+=2){const p=tr[(i+k)%n];dev=Math.max(dev,Math.abs((b.x-a.x)*(a.y-p.y)-(a.x-p.x)*(b.y-a.y))/ch)}if(dev<tol*ch)best={ch,i,len,a,b}}
  return best}
function allp(ref){const sw=L.sweep(L.prep(ref),90);const o=[];for(const f of sw.frames)for(let i=0;i<f.x.length;i++)o.push({x:f.x[i],y:f.y[i]});return o}
const lerp=(a,b,t)=>({x:r3(a.x+(b.x-a.x)*t),y:r3(a.y+(b.y-a.y)*t)});
function lock(m,keepJ,keepB){m.joints.forEach((j,i)=>{if(keepJ.includes(i))j.lock=true});m.bars.forEach((b,k)=>{if(keepB.includes(k))b.lock=true})}
function start(ref,keepJ,keepB){const s=L.clone(ref);s.joints=s.joints.filter((j,i)=>keepJ.includes(i)).map(j=>{const c={...j};delete c.pen;c.lock=true;return c});
  const map={};keepJ.forEach((j,i)=>map[j]=i);s.bars=ref.bars.filter((b,k)=>keepB.includes(k)).map(b=>({...b,a:map[b.a],b:map[b.b],lock:true}));return s}
const levels=[];const presets={};
function ellipsePoly(cx,cy,r,n){const p=[];for(let i=0;i<n;i++){const t=i/n*Math.PI*2;p.push({x:r3(cx+r*Math.cos(t)),y:r3(cy+r*Math.sin(t))})}return p}
// 1 circle
{const ref={joints:[{x:0,y:0,fixed:1},{x:2,y:0,pen:1}],bars:[{a:0,b:1,motor:1}]};
 levels.push({id:'circle',name:'Round and round',brief:'The simplest machine: one pin, one crank. Make the crank tip a <b>pen</b> and it draws the gold circle. Pick the <b>Pen</b> tool (E) and click a joint.',
 tip:'Joints can be pens, pins or plain. The crank is the orange bar: the motor turns it steadily.',view:[-4.5,-3.5,4.5,3.5],joints:start(ref,[0,1],[0]).joints,bars:start(ref,[0,1],[0]).bars,target:{pts:ellipsePoly(0,0,2,72),closed:true},eps:.12,par:1,maxBars:4,maxJoints:6,ref,snap:.25})}
// 2 wiper
{const m=round(mk(4,1.2,3.2,3,0.5,0.5));m.joints[4].pen=false;m.joints[3].pen=true;const ref={joints:m.joints.slice(0,4),bars:m.bars.slice(0,3)};
 const {sw,tr}=trace(ref,3,720);const pts=L.resample(tr.slice(0,sw.frames.length),false,50).map(p=>({x:r3(p.x),y:r3(p.y)}));
 const sp=start(ref,[0,1,2],[0]);
 // target = arc swept: use the trace extremes (ping-pong) -> take the arc points between min and max angle
 let a0=1e9,a1=-1e9;tr.forEach(p=>{const t=Math.atan2(p.y,p.x-4);a0=Math.min(a0,t);a1=Math.max(a1,t)});
 const arc=[];for(let i=0;i<=40;i++){const t=a0+(a1-a0)*i/40;arc.push({x:r3(4+3*Math.cos(t)),y:r3(3*Math.sin(t))})}
 levels.push({id:'wiper',name:'Wiper',brief:'The crank turns all the way round, but you want the far end to <i>swing</i> along the gold arc, like a windscreen wiper. A four-bar crank-rocker does that: a coupler bar from the crank tip to a rocker that is pinned on the right.',tip:'The rocker should be 3 long (the arc is a circle of radius 3 about the right pin). How long must the coupler be so the swing is just the right amount? Make the joint where coupler meets rocker a pen.',
 view:bbox([...allp(ref),...arc],1.4),joints:sp.joints,bars:sp.bars,target:{pts:arc,closed:false},eps:.09,par:3,maxBars:6,maxJoints:7,ref,snap:.25});presets['Crank-rocker']=ref}
// 3 bean
{const m=round(mk(4,2.43,4.44,3.56,.42,.55));const {sw,tr}=trace(m,4,720);const tgt=L.resample(tr,true,90).map(p=>({x:r3(p.x),y:r3(p.y)}));const sp=start(m,[0,1,2],[0]);
 levels.push({id:'bean',name:'Coupler curve',brief:'Hang a pen on the <i>middle</i> of the coupler bar and it no longer follows a circle. Rigid triangles let a pen sit off the bars: the path is a <b>coupler curve</b>. Match the gold closed curve.',
 tip:'There are two pins and a crank already. Add a rocker from the right pin, a coupler from the crank tip, and a third bar so the coupler becomes a triangle with the pen at its corner. The rocker is about 3.6 long and the coupler about 4.4. The pen sits roughly 40% along the coupler and a little off to one side.',
 view:bbox([...allp(m),...tgt],1.3),joints:sp.joints,bars:sp.bars,target:{pts:tgt,closed:true},eps:.12,par:5,maxBars:8,maxJoints:8,ref:m,snap:.1});presets['Four-bar + pen']=m}
// 4 straight
{const m=round(mk(4,4.864,4.799,5.277,.396,.1615));const {sw,tr}=trace(m,4,720);const r=bestRun(tr,0.003);
 const ts=lerp(r.a,r.b,.04),te=lerp(r.a,r.b,.96);const sp=start(m,[0,1,2],[0]);
 levels.push({id:'straight',name:'Straight and narrow',brief:'For a hundred years engineers wanted a straight line from pins and bars alone. Steam engines needed one. Chebyshev found a four-bar that comes remarkably close. Make the pen run along the gold line.',
 tip:'Bars are long here: coupler about 4.8, rocker about 5.3. The pen sits on the coupler, a little off its line. Nudge things in small steps (the snap button gives finer grids).',
 view:bbox([...allp(m),...tr,ts,te],1.3),joints:sp.joints,bars:sp.bars,target:{pts:[ts,te],closed:false},eps:.07,par:5,maxBars:8,maxJoints:8,ref:m,snap:.05});presets['Chebyshev lambda']=m}
// 5 eight (read params from args file)
const E=JSON.parse(fs.readFileSync(__dirname+'/eight.json'));
{const m=round(mk(E.g,E.a,E.c,E.b,E.u,E.v));const {tr}=trace(m,4,720);const tgt=L.resample(tr,true,120).map(p=>({x:r3(p.x),y:r3(p.y)}));const sp=start(m,[0,1,2],[0]);
 levels.push({id:'eight',name:'Loop the loop',brief:'Some coupler curves cross themselves. This one has a swooping loop in it. Same trick as before, different proportions: the longer the crank relative to the pins, the wilder the curve.',
 tip:'Pen near the middle of the coupler bar. Watch how the loop count changes as you slide the pen toward either end.',
 view:bbox([...allp(m),...tgt],1.3),joints:sp.joints,bars:sp.bars,target:{pts:tgt,closed:true},eps:.1,par:5,maxBars:8,maxJoints:8,ref:m,snap:.1});presets['Looped coupler']=m}
// 6 walker
{const W=JSON.parse(fs.readFileSync(__dirname+'/walker.json'));const m=round(mk(W.g,W.a,W.c,W.b,W.u,W.v));const {tr}=trace(m,4,720);const r=bestRun(tr,0.004);
 const ts=lerp(r.a,r.b,.05),te=lerp(r.a,r.b,.95);
 const sp=start(m,[0,1,2],[0]);const y=(ts.y+te.y)/2;
 // rotate nothing: floor is the line through run; require near-horizontal
 levels.push({id:'walker',name:'Walking beam',brief:'Factories slide crates along a table with a <b>walking beam</b>: a pen that rides along the table top in a dead-straight line for half a turn, then drops back and returns clear of the table. Legged robots use the very same path for a foot. The table is the brown slab: the pen may graze it but never go below.',
 tip:'Hoeken\'s linkage does this: a four-bar with the pen way out on an <i>extension</i> of the coupler, so the pen bars are long. The machine lives under the table.',
 view:bbox([...allp(m),...tr],1.3),joints:sp.joints,bars:sp.bars,target:{pts:[ts,te],closed:false},floor:r3(Math.min(ts.y,te.y)),eps:.09,par:5,maxBars:8,maxJoints:8,ref:m,snap:.1,runInfo:r});presets['Hoeken walker']=m}
// 7 peaucellier
{const Lb=5,s=1.5,t=0.8;const O={x:0,y:0,fixed:1},P={x:2,y:0,fixed:1};const C={x:2+2*Math.cos(t),y:2*Math.sin(t)};const cl=Math.hypot(C.x,C.y);const ux=C.x/cl,uy=C.y/cl;
 const h=(Lb*Lb-s*s-cl*cl)/(2*cl),c0=cl+h,w=Math.sqrt(s*s-h*h);const cen={x:ux*c0,y:uy*c0};
 const A={x:cen.x-uy*w,y:cen.y+ux*w},B={x:cen.x+uy*w,y:cen.y-ux*w},D={x:ux*(c0+h),y:uy*(c0+h),pen:1};
 const ref=round({joints:[O,P,C,A,B,D],bars:[{a:1,b:2,motor:1},{a:0,b:3},{a:0,b:4},{a:3,b:2},{a:2,b:4},{a:4,b:5},{a:5,b:3}]});
 const xline=22.75/4;const sp=start(ref,[0,1,2],[0]);
 levels.push({id:'peaucellier',name:'The inversor',brief:'In 1864 Peaucellier solved the hundred-year problem exactly. A rhombus of four short bars hangs from two long arms off a fixed pin. The corner opposite the crank traces a <b>perfectly straight line</b>. Build it. The crank pivot is as far from the arms\' pin as the circle is wide.',
 tip:'Two arms of length 5 from the left pin O to the rhombus; rhombus sides 1.5; the crank tip C is one rhombus corner and the pen is the far corner. Place the rhombus so that O, C and the pen are in a line.',
 view:bbox([...allp(ref),{x:xline,y:-3.5},{x:xline,y:3.5}],1.4),joints:sp.joints,bars:sp.bars,target:{pts:[{x:xline,y:-2.4},{x:xline,y:2.4}],closed:false},eps:.05,par:7,maxBars:10,maxJoints:9,ref,snap:.05});presets['Peaucellier inversor']=ref}
// sandbox
presets['Empty crank']={joints:[{x:0,y:0,fixed:1},{x:2,y:0}],bars:[{a:0,b:1,motor:1}]};
levels.push({id:'sandbox',sandbox:true,name:'Sandbox',brief:'No target, no limits. Load a famous linkage from the presets, or start from nothing. Draw with every pen.',view:[-8,-6,14,8],joints:[{x:0,y:0,fixed:1},{x:2,y:0}],bars:[{a:0,b:1,motor:1}],snap:.1});
fs.writeFileSync(__dirname+'/../levels.js','// generated by tools/mklevels.js\nwindow.LEVELS='+JSON.stringify(levels)+';\nwindow.PRESETS='+JSON.stringify(presets)+';\n');
// verify every ref scores 3 stars
for(const lv of levels){if(!lv.ref)continue;const e=L.evaluate(L.clone(lv.ref),lv,720);console.log(lv.id,'stars',e.stars,'cover',e.cover.toFixed(3),'bars',lv.ref.bars.length,'par',lv.par,e.best?('below '+e.best.s3.below.toFixed(3)):'')}
