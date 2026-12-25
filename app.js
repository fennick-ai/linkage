(function(){
const L=Linkage,$=id=>document.getElementById(id);
const cv=$('cv'),ctx=cv.getContext('2d');
let lvIdx=0,lv=null,mech=null,tool='move',ev=null,sw=null,playing=true,phase=0,speed=1,W=1,H=1,dpr=1,view={s:40,ox:0,oy:0};
let sel=-1,drag=null,hover=null,barFrom=-1,pointer=null,solved={},snd=true,showSol=false;
const SAVE='linkage.v1';let save={};try{save=JSON.parse(localStorage.getItem(SAVE)||'{}')}catch(e){}
const store=()=>{try{localStorage.setItem(SAVE,JSON.stringify(save))}catch(e){}};
const LV=window.LEVELS;
// ---------- audio ----------
let AC=null;function tone(f,d,t,v){if(!snd)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.type=t||'triangle';o.frequency.value=f;g.gain.value=v||.06;g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+d)}catch(e){}}
const click=()=>tone(520,.07,'square',.03),pop=()=>tone(300,.09,'triangle',.05),chime=n=>{[0,1,2].slice(0,n).forEach((i,k)=>setTimeout(()=>tone(523*Math.pow(1.26,i)*(1),.4,'triangle',.07),k*150))};
// ---------- level / tabs ----------
function tabs(){const t=$('tabs');t.innerHTML='';LV.forEach((l,i)=>{const b=document.createElement('button');b.className=i===lvIdx?'cur':'';const st=(save['s'+l.id]||0);b.innerHTML=(l.sandbox?'∞':i+1)+'<span class="s">'+(l.sandbox?'':'★'.repeat(st)+'·'.repeat(3-st))+'</span>';b.title=l.name;b.onclick=()=>loadLevel(i);t.appendChild(b)});
  const b=document.createElement('button');b.textContent='?';b.title='how it works';b.onclick=()=>{$('learn').classList.toggle('hide');$('main').classList.toggle('hide');if(!$('learn').classList.contains('hide'))renderLearn()};t.appendChild(b);
  let tot=0;LV.forEach(l=>tot+=save['s'+l.id]||0);$('stars').textContent='★ '+tot+' / '+(LV.filter(l=>!l.sandbox).length*3)}
function loadLevel(i,fresh){
  lvIdx=i;lv=LV[i];snapStep=lv.snap||0.25;$('learn').classList.add('hide');$('main').classList.remove('hide');
  const sv=!fresh&&save['m'+lv.id];mech=sv?JSON.parse(JSON.stringify(sv)):L.clone({joints:lv.joints,bars:lv.bars});
  $('lvname').textContent=(lv.sandbox?'':(i+1)+'. ')+lv.name;$('brief').innerHTML=lv.brief;
  sel=-1;barFrom=-1;showSol=false;phase=0;fit();tabs();toolbar();refresh(true);$('flash').classList.remove('on')}
function persist(){if(showSol)return;save['m'+lv.id]=mech;store()}
// ---------- view ----------
function fit(){const r=cv.getBoundingClientRect();dpr=window.devicePixelRatio||1;W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;
  const v=lv.view;const s=Math.min(W/(v[2]-v[0]),H/(v[3]-v[1]));view.s=s;view.ox=W/2-s*(v[0]+v[2])/2;view.oy=H/2+s*(v[1]+v[3])/2}
const sx=x=>view.ox+x*view.s,sy=y=>view.oy-y*view.s,wx=px=>(px-view.ox)/view.s,wy=py=>(view.oy-py)/view.s;
window.addEventListener('resize',()=>{if(lv){fit()}});
// ---------- evaluation ----------
function refresh(final){
  if(lv.target){ev=L.evaluate(mech,lv,final?720:240);sw=ev.sweep}
  else{const P=L.prep(mech);sw=L.sweep(P,final?720:240);ev={sweep:sw,stars:0,cover:0,bars:mech.bars.length,dof:sw.dof,best:null};
    ev.traces=[];mech.joints.forEach((j,i)=>{if(j.pen&&sw.ok)ev.traces.push(L.penTrace(sw,i))})}
  if(final&&lv.target&&!showSol)checkWin();
  panel();status()}
function checkWin(){
  const old=save['s'+lv.id]||0;if(ev.stars>old){save['s'+lv.id]=ev.stars;store();tabs();chime(ev.stars);
    const f=$('flash');f.textContent=['','Close enough ★','Good ★★','Clean ★★★'][ev.stars]+(ev.stars<3&&ev.overPar?'  (fewer bars for ★★★)':'');f.classList.add('on');setTimeout(()=>f.classList.remove('on'),1800)}
  persist()}
function status(){const m=$('msg');let t='';
  if(!sw.ok)t=sw.err==='no motor'?'No motor yet: pick the Motor tool and click a bar attached to a pin.':'The linkage can\'t assemble in this layout.';
  else if(!sw.full)t='Crank locks up — it rocks between '+Math.round(((sw.lim[1]-sw.lim[0])*180/Math.PI))+'° of travel.';
  else if(sw.dof>0)t='Floppy: '+sw.dof+' degree'+(sw.dof>1?'s':'')+' of freedom too many — add bars (triangles are rigid).';
  else if(sw.dof<0)t='Over-braced by '+(-sw.dof)+' — only works if the lengths agree exactly.';
  m.textContent=t}
// ---------- panel ----------
function panel(){const p=$('panel');let h='';
  if(lv.target){const b=ev.best;const c=b?b.s3.cover:0;const pc=Math.round(c*100);
    h+='<h3>Match</h3><div class="meter"><i style="width:'+pc+'%"></i></div>';
    h+='<div class="stat"><span>Pen on target (±'+lv.eps+')</span><b class="'+(c>=.99?'good':c>.8?'warn':'')+'">'+pc+'%</b></div>';
    h+='<div class="stat"><span>Stars</span><b style="color:#f7c948">'+'★'.repeat(ev.stars)+'<span style="opacity:.3">'+'★'.repeat(3-ev.stars)+'</span></b></div>';
    if(b&&lv.floor!=null)h+='<div class="stat"><span>Pen below table</span><b class="'+(b.s3.below>lv.eps*1.5?'bad':'good')+'">'+(b.s3.below>0?b.s3.below.toFixed(2):'never')+'</b></div>';
    h+='<div class="stat"><span>Rms deviation on run</span><b>'+(b&&b.s3.run?b.s3.dev.toFixed(3):'—')+'</b></div>';
    h+='<div class="dim">★ ≥85% at ±'+(lv.eps*2.5).toFixed(2)+' · ★★ ≥97% at ±'+(lv.eps*1.5).toFixed(2)+' · ★★★ ≥99% at ±'+lv.eps+(lv.par?' and ≤ '+lv.par+' bars':'')+'</div>'}
  h+='<h3>Parts</h3>';
  const nf=mech.joints.filter(j=>j.fixed).length,np=mech.joints.filter(j=>j.pen).length;
  h+='<div class="stat"><span>Bars</span><b class="'+(lv.maxBars&&mech.bars.length>lv.maxBars?'bad':'')+'">'+mech.bars.length+(lv.maxBars?' / '+lv.maxBars:'')+'</b></div>';
  h+='<div class="stat"><span>Joints</span><b>'+mech.joints.length+(lv.maxJoints?' / '+lv.maxJoints:'')+'</b></div>';
  h+='<div class="stat"><span>Pins / pens</span><b>'+nf+' / '+np+'</b></div>';
  h+='<div class="stat"><span>Freedom (Grübler)</span><b class="'+(ev.dof===0?'good':'warn')+'">'+ev.dof+'</b></div>';
  if(sw&&sw.ok)h+='<div class="stat"><span>Crank</span><b>'+(sw.full?'turns fully':'rocks')+'</b></div>';
  h+='<h3>Grid</h3><div class="row"><label class="dim">snap <select id="snp">'+[[0.5,'0.5'],[0.25,'0.25'],[0.1,'0.1'],[0.05,'0.05'],[0,'free']].map(a=>'<option value="'+a[0]+'"'+(a[0]===snapStep?' selected':'')+'>'+a[1]+'</option>').join('')+'</select></label></div>';
  h+='<h3>Run</h3><div class="row"><button class="btn" id="bplay">'+(playing?'Pause':'Play')+'</button><label class="dim">speed <input type="range" id="spd" min="0.2" max="3" step="0.1" value="'+speed+'"></label></div>';
  h+='<div class="row"><button class="btn" id="breset">Reset level</button>'+(lv.ref?'<button class="btn" id="bsol">'+(showSol?'Back to mine':'Show a solution')+'</button>':'')+'</div>';
  if(lv.sandbox)h+='<h3>Presets</h3><div>'+Object.keys(window.PRESETS).map(k=>'<button class="btn pre" data-pre="'+k+'">'+k+'</button>').join('')+'</div>';
  if(lv.tip)h+='<h3>Tip</h3><p class="dim">'+lv.tip+'</p>';
  p.innerHTML=h;
  $('snp').onchange=e=>{snapStep=+e.target.value};
  $('bplay').onclick=()=>{playing=!playing;panel()};$('spd').oninput=e=>{speed=+e.target.value};
  $('breset').onclick=()=>{if(confirm('Reset this level to its starting parts?')){delete save['m'+lv.id];store();loadLevel(lvIdx,true)}};
  if(lv.ref)$('bsol').onclick=()=>{if(!showSol){showSol=true;persist();mech=L.clone(lv.ref);}else{showSol=false;mech=save['m'+lv.id]?JSON.parse(JSON.stringify(save['m'+lv.id])):L.clone({joints:lv.joints,bars:lv.bars})}sel=-1;refresh(true)};
  p.querySelectorAll('[data-pre]').forEach(b=>b.onclick=()=>{mech=L.clone(window.PRESETS[b.dataset.pre]);fit();sel=-1;refresh(true)});
}
function toolbar(){const T=[['move','Move','V'],['joint','Joint','J'],['bar','Bar','B'],['pin','Pin','P'],['pen','Pen','E'],['motor','Motor','M'],['erase','Erase','X']];
  const t=$('tools');t.innerHTML='';T.forEach(([k,n,key])=>{const b=document.createElement('button');b.textContent=n;b.title=n+' ('+key+')';b.className=tool===k?'cur':'';b.onclick=()=>{tool=k;barFrom=-1;toolbar()};t.appendChild(b)});
  const sp=document.createElement('span');sp.className='sp';t.appendChild(sp);
  const h=document.createElement('span');h.className='dim';h.id='thint';h.textContent=hints[tool];t.appendChild(h)}
const hints={move:'Drag a joint. Bar lengths follow the layout.',joint:'Click empty space to place a joint (grid-snapped; hold Shift for free).',bar:'Drag from one joint to another.',pin:'Click a joint to pin it to the ground (or unpin).',pen:'Click a joint to make it a pen.',motor:'Click a bar that touches a pin: it becomes the crank.',erase:'Click a joint or bar to remove it.'};
document.addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();const m={v:'move',j:'joint',b:'bar',p:'pin',e:'pen',m:'motor',x:'erase'};if(m[k]){tool=m[k];barFrom=-1;toolbar()}if(k===' '){playing=!playing;panel();e.preventDefault()}});
// ---------- pointer ----------
let snapStep=0.25;const snapV=(v,free)=>(free||!snapStep)?v:Math.round(v/snapStep)*snapStep;
function pos(e){const r=cv.getBoundingClientRect();return{px:e.clientX-r.left,py:e.clientY-r.top}}
function hitJoint(px,py){let best=-1,bd=16;mech.joints.forEach((j,i)=>{const d=Math.hypot(sx(j.x)-px,sy(j.y)-py);if(d<bd){bd=d;best=i}});return best}
function hitBar(px,py){let best=-1,bd=9;mech.bars.forEach((b,k)=>{const A=mech.joints[b.a],B=mech.joints[b.b];const ax=sx(A.x),ay=sy(A.y),bx=sx(B.x),by=sy(B.y);const dx=bx-ax,dy=by-ay;const l2=dx*dx+dy*dy;let t=l2?((px-ax)*dx+(py-ay)*dy)/l2:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(px-ax-t*dx,py-ay-t*dy);if(d<bd){bd=d;best=k}});return best}
const edited=()=>{persist();refresh(true)};
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);const {px,py}=pos(e);pointer={px,py};const j=hitJoint(px,py);
  if(showSol&&e.button===0&&!(tool==='move'&&j<0)){flashMsg('You are looking at a solution. Press "Back to mine" to keep building.');return}
  if(e.button===2||e.button===1){drag={pan:true,px,py,ox:view.ox,oy:view.oy};return}
  if(tool==='move'){if(j>=0&&!mech.joints[j].lock){drag={j,moved:false,sx:mech.joints[j].x,sy:mech.joints[j].y};sel=j}else if(j<0){drag={pan:true,px,py,ox:view.ox,oy:view.oy}}}
  else if(tool==='joint'){if(j<0){if(lv.maxJoints&&mech.joints.length>=lv.maxJoints){flashMsg('Joint limit reached');return}L.addJoint(mech,snapV(wx(px),e.shiftKey),snapV(wy(py),e.shiftKey));pop();edited()}}
  else if(tool==='bar'){if(j>=0){drag={bar:true,from:j,px,py}}}
  else if(tool==='pin'){if(j>=0){const J=mech.joints[j];if(J.lock){flashMsg('That pin is part of the machine');return}J.fixed=!J.fixed;if(J.fixed)mech.bars.forEach(b=>{if(b.motor&&(b.a===j||b.b===j)){}});click();edited()}}
  else if(tool==='pen'){if(j>=0){const J=mech.joints[j];J.pen=!J.pen;click();edited()}}
  else if(tool==='motor'){const k=hitBar(px,py);if(k>=0){if(L.setMotor(mech,k)){click();edited()}else flashMsg('The crank must touch a pin')}}
  else if(tool==='erase'){if(j>=0){if(mech.joints[j].lock){flashMsg('Part of the machine');return}L.removeJoint(mech,j);pop();edited()}else{const k=hitBar(px,py);if(k>=0){if(mech.bars[k].lock){flashMsg('Part of the machine');return}L.removeBar(mech,k);pop();edited()}}}
});
cv.addEventListener('pointermove',e=>{const {px,py}=pos(e);pointer={px,py};hover=hitJoint(px,py);
  if(!drag)return;
  if(drag.pan){view.ox=drag.ox+px-drag.px;view.oy=drag.oy+py-drag.py;return}
  if(drag.j!==undefined){const J=mech.joints[drag.j];const nx=snapV(wx(px),e.shiftKey),ny=snapV(wy(py),e.shiftKey);if(nx!==J.x||ny!==J.y){J.x=nx;J.y=ny;drag.moved=true;refresh(false)}}
});
cv.addEventListener('pointerup',e=>{if(!drag)return;const {px,py}=pos(e);
  if(drag.j!==undefined&&drag.moved){edited()}
  if(drag.bar){const j=hitJoint(px,py);if(j>=0&&j!==drag.from){if(lv.maxBars&&mech.bars.length>=lv.maxBars)flashMsg('Bar limit reached');else{const r=L.addBar(mech,drag.from,j);if(r<0)flashMsg('Can\'t join those (already joined, or both pinned)');else{click();edited()}}}}
  drag=null});
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();const {px,py}=pos(e);const f=Math.exp(-e.deltaY*0.0015);const wxp=wx(px),wyp=wy(py);view.s*=f;view.ox=px-wxp*view.s;view.oy=py+wyp*view.s},{passive:false});
let msgT=0;function flashMsg(t){$('msg').textContent=t;clearTimeout(msgT);msgT=setTimeout(status,1800)}
// ---------- drawing ----------
function frameAt(ph){ // returns {x,y} arrays at phase ph in [0,1)
  if(!sw||!sw.ok)return null;const F=sw.frames,n=F.length;
  let f;if(sw.full)f=ph*(n-1);else{const q=ph*2;f=(q<1?q:2-q)*(n-1)}
  const i=Math.min(n-2,Math.floor(f)),t=f-i;if(n<2)return F[0];
  const a=F[i],b=F[i+1],x=new Float64Array(a.x.length),y=new Float64Array(a.x.length);for(let k=0;k<x.length;k++){x[k]=a.x[k]+(b.x[k]-a.x[k])*t;y[k]=a.y[k]+(b.y[k]-a.y[k])*t}return{x,y}}
function poly(pts,close){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(sx(p.x),sy(p.y)):ctx.moveTo(sx(p.x),sy(p.y)));if(close)ctx.closePath()}
function draw(t){
  requestAnimationFrame(draw);if(!lv)return;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
  // grid
  ctx.lineWidth=1;const g=1;const x0=Math.floor(wx(0)),x1=Math.ceil(wx(W)),y1=Math.floor(wy(H)),y0=Math.ceil(wy(0));
  for(let x=x0;x<=x1;x++){ctx.strokeStyle=x%5===0?'#1c2c4b':'#121e35';ctx.beginPath();ctx.moveTo(sx(x),0);ctx.lineTo(sx(x),H);ctx.stroke()}
  for(let y=y1;y<=y0;y++){ctx.strokeStyle=y%5===0?'#1c2c4b':'#121e35';ctx.beginPath();ctx.moveTo(0,sy(y));ctx.lineTo(W,sy(y));ctx.stroke()}
  if(lv.floor!=null){ctx.strokeStyle='#8a6a3a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,sy(lv.floor));ctx.lineTo(W,sy(lv.floor));ctx.stroke();ctx.fillStyle='#2a2216';ctx.fillRect(0,sy(lv.floor)+1,W,9);ctx.strokeStyle='#4b3b22';ctx.lineWidth=1;for(let x=0;x<W;x+=14){ctx.beginPath();ctx.moveTo(x,sy(lv.floor)+10);ctx.lineTo(x+7,sy(lv.floor)+1);ctx.stroke()}}
  // target
  if(lv.target){ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='rgba(247,201,72,.13)';ctx.lineWidth=2*lv.eps*view.s;poly(lv.target.pts,lv.target.closed);ctx.stroke();
    ctx.strokeStyle='#f7c948';ctx.lineWidth=1.5;ctx.setLineDash([6,5]);poly(lv.target.pts,lv.target.closed);ctx.stroke();ctx.setLineDash([])}
  // traces
  const traces=[];if(ev){if(ev.best&&ev.best.trace)traces.push(ev.best.trace);if(ev.traces)traces.push(...ev.traces)}
  if(sw&&sw.ok&&lv.target&&ev.best&&ev.best.trace){/* other pens too */mech.joints.forEach((j,i)=>{if(j.pen&&i!==ev.best.pen)traces.push(L.penTrace(sw,i))})}
  for(const tr of traces){ctx.strokeStyle='rgba(95,224,160,.8)';ctx.lineWidth=2;poly(tr,sw.full);ctx.stroke()}
  if(ev&&ev.best&&ev.best.s3.run){const r=ev.best.s3.run,tr=ev.best.trace;const pts=[];for(let i=0;i<r[1];i++)pts.push(tr[(r[0]+i)%tr.length]);ctx.strokeStyle='#ffffff';ctx.lineWidth=3;ctx.globalAlpha=.9;poly(pts,false);ctx.stroke();ctx.globalAlpha=1}
  // mechanism
  if(playing&&!drag&&sw&&sw.ok){phase=(phase+0.0035*speed)%1}
  let S=(drag&&drag.j!==undefined)||!playing&&false?null:frameAt(phase);
  if(drag&&drag.j!==undefined)S=null;
  const px=i=>S?S.x[i]:mech.joints[i].x,py=i=>S?S.y[i]:mech.joints[i].y;
  const mo=L.motorOf(mech);
  mech.bars.forEach((b,k)=>{const ax=sx(px(b.a)),ay=sy(py(b.a)),bx=sx(px(b.b)),by=sy(py(b.b));
    ctx.lineCap='round';ctx.strokeStyle='#0a1426';ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
    ctx.strokeStyle=b.motor?'#ff9d4a':(b.lock?'#7790b8':'#6fb7f2');ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,.25)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(ax,ay-1);ctx.lineTo(bx,by-1);ctx.stroke()});
  // fill rigid triangles lightly
  mech.joints.forEach((j,i)=>{const X=sx(px(i)),Y=sy(py(i));
    if(j.fixed){ctx.fillStyle='#2b3b5c';ctx.strokeStyle='#9bb7e0';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(X-12,Y+19);ctx.lineTo(X+12,Y+19);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.strokeStyle='#5d759f';ctx.lineWidth=1;for(let k=-12;k<=12;k+=6){ctx.beginPath();ctx.moveTo(X+k,Y+19);ctx.lineTo(X+k-5,Y+25);ctx.stroke()}}
    ctx.fillStyle=j.pen?'#5fe0a0':(j.fixed?'#c8d9f2':'#eaf3ff');ctx.strokeStyle='#08101d';ctx.lineWidth=2;ctx.beginPath();ctx.arc(X,Y,j.pen?7:5.5,0,7);ctx.fill();ctx.stroke();
    if(j.pen){ctx.strokeStyle='#5fe0a0';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(X,Y,11,0,7);ctx.stroke()}
    if(i===hover&&!S||(drag&&drag.j===i)){ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(X,Y,13,0,7);ctx.stroke()}
    if(i===barFrom){ctx.strokeStyle='#ff9d4a';ctx.beginPath();ctx.arc(X,Y,13,0,7);ctx.stroke()}});
  // crank arrow
  if(mo){const pv=mech.joints[mo.pivot];const r=Math.max(14,Math.min(26,L.barLen(mech,mo.bar)*view.s*0.28));ctx.strokeStyle='#ff9d4a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(sx(px(mo.pivot)),sy(py(mo.pivot)),r,-2.4,0.6);ctx.stroke();const ax=sx(px(mo.pivot))+r*Math.cos(0.6),ay=sy(py(mo.pivot))+r*Math.sin(0.6);ctx.fillStyle='#ff9d4a';ctx.beginPath();ctx.moveTo(ax+4,ay-5);ctx.lineTo(ax+5,ay+5);ctx.lineTo(ax-5,ay+2);ctx.fill()}
  // drag bar preview
  if(drag&&drag.bar&&pointer){const J=mech.joints[drag.from];ctx.strokeStyle='#ff9d4a';ctx.setLineDash([4,4]);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(sx(J.x),sy(J.y));ctx.lineTo(pointer.px,pointer.py);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#ff9d4a';ctx.font='12px system-ui';ctx.fillText(Math.hypot(wx(pointer.px)-J.x,wy(pointer.py)-J.y).toFixed(2),pointer.px+10,pointer.py-8)}
  // length labels in bar tool
  if(tool==='bar'||tool==='move'&&hover!=null&&hover>=0){ctx.fillStyle='#7f94b5';ctx.font='11px system-ui';mech.bars.forEach(b=>{const A=mech.joints[b.a],B=mech.joints[b.b];ctx.fillText(L.barLen(mech,b).toFixed(2),(sx(A.x)+sx(B.x))/2+6,(sy(A.y)+sy(B.y))/2-6)})}
}
// ---------- learn ----------
function renderLearn(){$('learn').innerHTML='<h2>How it works</h2><p>A linkage is rigid <b>bars</b> joined by free-turning <b>joints</b>, with some joints <b>pinned</b> to the ground. One bar is the <b>motor</b>: it turns steadily about its pin. Everything else follows. Any joint can be a <b>pen</b>, and the curve it draws is a <i>coupler curve</i>.</p><h3>Counting freedom</h3><p>Each free joint has two degrees of freedom and each bar removes one (Grübler). A mechanism you can drive with one motor needs <b>2 × (free joints) − (bars) = 0</b>. A triangle of three bars is rigid; a square of four is floppy. That is why the panel shows a freedom count, and why braced shapes are all triangles.</p><h3>Locking up</h3><p>If the crank can\'t go all the way round (a bar is too short to reach, or the machine jams at a dead point) the solver finds the two limits and the mechanism rocks between them. Grashof\'s rule says a four-bar has a fully rotating crank when shortest + longest ≤ the other two.</p><h3>Straight lines from circles</h3><p>For a century nobody could draw an exact straight line with only pins and bars. In 1864 Peaucellier found an inversor: a rhombus of four equal bars hung from a point by two longer bars turns a circle through the fixed point into a perfect straight line. Chebyshev\'s lambda and Watt\'s linkage get within a hair, using fewer bars.</p><h3>Walking</h3><p>A walking machine needs a foot that goes along the ground in a straight line for half a turn and lifts clear for the other half. Theo Jansen\'s famous strandbeest legs are thirteen carefully tuned bar lengths that do just that.</p><h3>Scoring</h3><p>The trace is checked as it is: the longest unbroken stretch of the pen\'s path that stays within the tolerance band of the target (shown pale gold) must cover the target. Fewer bars earns the third star.</p><p class="dim">Controls: scroll to zoom, drag empty space to pan, V J B P E M X pick tools, space pauses, Shift disables grid snapping.</p>'}
// ---------- start ----------
function toast(){}
$('snd').onclick=()=>{snd=!snd;$('snd').style.opacity=snd?1:.4};
$('go').onclick=()=>{$('title').classList.add('hide');tone(440,.1);try{localStorage.setItem('linkage.seen','1')}catch(e){}};
if(localStorage.getItem('linkage.seen'))$('title').classList.add('hide');
window.__L={sx,sy,lv:()=>lv,get mech(){return mech},get ev(){return ev},loadLevel,refresh,get save(){return save}};
const q=new URLSearchParams(location.search);const start=+(q.get('l')||save.last||0);
loadLevel(Math.min(start,LV.length-1));fit();requestAnimationFrame(draw);
window.addEventListener('beforeunload',()=>{save.last=lvIdx;store()});
})();
