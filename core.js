// Linkage core: planar bar mechanisms solved by Gauss-Newton continuation.
// Mechanism: {joints:[{x,y,fixed,pen,lock}], bars:[{a,b,motor,lock}]}. Bar lengths are the rest layout distances.
(function(root){
const L={};
const TAU=Math.PI*2;
L.clone=m=>JSON.parse(JSON.stringify(m));
L.dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
L.barLen=(m,b)=>L.dist(m.joints[b.a],m.joints[b.b]);
L.motorOf=m=>{for(const b of m.bars)if(b.motor){let p=m.joints[b.a].fixed?b.a:(m.joints[b.b].fixed?b.b:-1);if(p<0)return null;return{bar:b,pivot:p,tip:p===b.a?b.b:b.a}}return null};
L.dof=m=>{const mo=L.motorOf(m);let free=0;m.joints.forEach((j,i)=>{if(!j.fixed&&!(mo&&mo.tip===i))free++});let nb=0;for(const b of m.bars)if(!b.motor)nb++;return 2*free-nb};
function solveLin(A,b,n){
  for(let c=0;c<n;c++){let p=c,mx=Math.abs(A[c][c]);for(let r=c+1;r<n;r++){const v=Math.abs(A[r][c]);if(v>mx){mx=v;p=r}}
    if(mx<1e-14)return false;if(p!==c){[A[p],A[c]]=[A[c],A[p]];[b[p],b[c]]=[b[c],b[p]]}
    for(let r=c+1;r<n;r++){const f=A[r][c]/A[c][c];if(f){for(let k=c;k<n;k++)A[r][k]-=f*A[c][k];b[r]-=f*b[c]}}}
  for(let r=n-1;r>=0;r--){let s=b[r];for(let k=r+1;k<n;k++)s-=A[r][k]*b[k];b[r]=s/A[r][r]}return true}
L.prep=function(m){
  const mo=L.motorOf(m);const nj=m.joints.length;
  const fixed=m.joints.map(j=>!!j.fixed);
  const driven=mo?mo.tip:-1;
  const idx=new Array(nj).fill(-1);let nv=0;const fv=[];
  for(let i=0;i<nj;i++)if(!fixed[i]&&i!==driven){idx[i]=nv;fv.push(i);nv++}
  const bars=[];for(const b of m.bars)if(!b.motor)bars.push({a:b.a,b:b.b,len:L.barLen(m,b)});
  const cl=mo?L.barLen(m,mo.bar):0;
  return{m,mo,nj,idx,nv:nv*2,fv,bars,driven,
    x0:m.joints.map(j=>j.x),y0:m.joints.map(j=>j.y),crankLen:cl,
    th0:mo?Math.atan2(m.joints[mo.tip].y-m.joints[mo.pivot].y,m.joints[mo.tip].x-m.joints[mo.pivot].x):0,
    minLen:Math.min(...bars.map(b=>b.len),cl||1e9,1e9)}};
L.initState=P=>({x:Float64Array.from(P.x0),y:Float64Array.from(P.y0)});
function residual(P,S,r){let mx=0;for(let k=0;k<P.bars.length;k++){const b=P.bars[k];const d=Math.hypot(S.x[b.a]-S.x[b.b],S.y[b.a]-S.y[b.b])-b.len;r[k]=d;if(Math.abs(d)>mx)mx=Math.abs(d)}return mx}
L.solveAt=function(P,S,th){
  if(P.mo){const pv=P.mo.pivot,t=P.driven;S.x[t]=S.x[pv]+P.crankLen*Math.cos(th);S.y[t]=S.y[pv]+P.crankLen*Math.sin(th)}
  const nb=P.bars.length,n=P.nv;const r=new Float64Array(nb);let cur=residual(P,S,r);if(n===0)return cur<1e-9;
  let lam=1e-9;
  for(let it=0;it<60;it++){
    if(cur<1e-11)return true;
    const A=[];for(let i=0;i<n;i++)A.push(new Float64Array(n));const g=new Float64Array(n);
    for(let k=0;k<nb;k++){const b=P.bars[k];const dx=S.x[b.a]-S.x[b.b],dy=S.y[b.a]-S.y[b.b];const d=Math.hypot(dx,dy)||1e-12;const ux=dx/d,uy=dy/d;
      const ia=P.idx[b.a],ib=P.idx[b.b];const ent=[];
      if(ia>=0){ent.push([2*ia,ux],[2*ia+1,uy])}if(ib>=0){ent.push([2*ib,-ux],[2*ib+1,-uy])}
      for(const [i,vi] of ent){g[i]+=vi*r[k];for(const [j,vj] of ent)A[i][j]+=vi*vj}}
    let ok=false;const sx=Float64Array.from(S.x),sy=Float64Array.from(S.y);
    for(let tries=0;tries<8;tries++){
      const M=A.map(row=>Array.from(row));for(let i=0;i<n;i++)M[i][i]+=lam;const rhs=Array.from(g,v=>-v);
      if(!solveLin(M,rhs,n)){lam*=100;continue}
      for(const j of P.fv){const q=P.idx[j];S.x[j]=sx[j]+rhs[2*q];S.y[j]=sy[j]+rhs[2*q+1]}
      const nr=residual(P,S,r);
      if(nr<cur||nr<1e-11){cur=nr;lam=Math.max(lam/5,1e-12);ok=true;break}
      S.x.set(sx);S.y.set(sy);residual(P,S,r);lam*=10}
    if(!ok)break}
  return cur<1e-8};
function maxDisp(P,S,T){let m=0;for(const j of P.fv){const d=Math.hypot(S.x[j]-T.x[j],S.y[j]-T.y[j]);if(d>m)m=d}return m}
function copyS(S){return{x:Float64Array.from(S.x),y:Float64Array.from(S.y)}}
function setS(D,S){D.x.set(S.x);D.y.set(S.y)}
L.advance=function(P,S,a0,a1,depth){
  depth=depth||0;const keep=copyS(S);
  const ok=L.solveAt(P,S,a1);
  const lim=Math.max(0.3*P.minLen,0.02);
  if(ok&&maxDisp(P,S,keep)<=lim)return true;
  setS(S,keep);
  if(depth>=9)return false;
  const mid=(a0+a1)/2;
  if(!L.advance(P,S,a0,mid,depth+1))return false;
  return L.advance(P,S,mid,a1,depth+1)};
function limitAngle(P,S,a0,a1){let lo=a0,hi=a1;const base=copyS(S);
  for(let i=0;i<18;i++){const mid=(lo+hi)/2;const T=copyS(base);if(L.advance(P,T,lo,mid)){lo=mid;setS(base,T)}else hi=mid}
  setS(S,base);return lo}
L.sweep=function(P,N){
  N=N||720;const S=L.initState(P);
  const out={P,full:false,frames:[],angles:[],ok:true,dof:L.dof(P.m)};
  if(!P.mo){out.ok=false;out.err='no motor';return out}
  if(!L.solveAt(P,S,P.th0)){out.ok=false;out.err='cannot assemble';return out}
  const snap=()=>({x:Float64Array.from(S.x),y:Float64Array.from(S.y)});
  const step=TAU/N;
  const S0=snap();
  let fw=[{a:P.th0,s:snap()}];let a=P.th0,full=true;
  for(let i=1;i<=N;i++){const na=P.th0+i*step;if(L.advance(P,S,a,na)){fw.push({a:na,s:snap()});a=na}else{full=false;const lim=limitAngle(P,S,a,na);fw.push({a:lim,s:snap()});break}}
  if(full){out.full=true;out.frames=fw.map(f=>f.s);out.angles=fw.map(f=>f.a);return out}
  setS(S,S0);
  let bw=[];a=P.th0;
  for(let i=1;i<=N;i++){const na=P.th0-i*step;if(L.advance(P,S,a,na)){bw.push({a:na,s:snap()});a=na}else{const lim=limitAngle(P,S,a,na);bw.push({a:lim,s:snap()});break}}
  const seq=bw.reverse().concat(fw);
  out.frames=seq.map(f=>f.s);out.angles=seq.map(f=>f.a);out.lim=[seq[0].a,seq[seq.length-1].a];return out};
L.penTrace=function(sw,j){const t=[];for(const f of sw.frames)t.push({x:f.x[j],y:f.y[j]});return t};
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay;const l2=dx*dx+dy*dy;let t=l2?((px-ax)*dx+(py-ay)*dy)/l2:0;t=t<0?0:t>1?1:t;return Math.hypot(px-ax-t*dx,py-ay-t*dy)}
function distPoly(p,poly,closed){let m=1e9;const n=poly.length;for(let i=0;i<n-(closed?0:1);i++){const a=poly[i],b=poly[(i+1)%n];const d=segDist(p.x,p.y,a.x,a.y,b.x,b.y);if(d<m)m=d}return m}
L.resample=function(poly,closed,M){const pts=closed?poly.concat([poly[0]]):poly;const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+L.dist(pts[i],pts[i-1]));const tot=cum[cum.length-1];const out=[];let k=0;
  for(let i=0;i<M;i++){const s=closed?tot*i/M:tot*i/(M-1);while(k<pts.length-2&&cum[k+1]<s)k++;const f=(s-cum[k])/((cum[k+1]-cum[k])||1);out.push({x:pts[k].x+(pts[k+1].x-pts[k].x)*f,y:pts[k].y+(pts[k+1].y-pts[k].y)*f})}return out};
L.score=function(trace,target,eps,floor,ring){
  const T=L.resample(target.pts,!!target.closed,240);const n=trace.length;
  if(n<2)return{cover:0,dev:0,run:null,below:0};
  const good=trace.map(p=>distPoly(p,target.pts,!!target.closed)<=eps);
  let below=0;if(floor!=null)for(const p of trace)below=Math.max(below,floor-p.y);
  let best=0,bs=-1;const cnt=ring?n*2:n;let cur=0,cs=0;
  for(let i=0;i<cnt;i++){const g=good[i%n];if(g){if(cur===0)cs=i;cur++;if(cur>best&&cur<=n){best=cur;bs=cs}}else cur=0}
  if(best===0)return{cover:0,dev:0,run:null,below};
  const run=[];for(let i=0;i<best;i++)run.push(trace[(bs+i)%n]);
  let hit=0;for(const t of T){const d=run.length>1?distPoly(t,run,false):L.dist(t,run[0]);if(d<=eps)hit++}
  let dev=0;for(const p of run)dev+=distPoly(p,target.pts,!!target.closed)**2;dev=Math.sqrt(dev/run.length);
  return{cover:hit/T.length,dev,run:[bs%n,best],below}};
L.evaluate=function(m,lv,N){
  const P=L.prep(m);const sw=L.sweep(P,N||720);const res={sweep:sw,bars:m.bars.length,stars:0,cover:0,best:null,dof:sw.dof};
  if(!sw.ok)return res;
  const pens=[];m.joints.forEach((j,i)=>{if(j.pen)pens.push(i)});
  const e=lv.eps;let bestScore=-1;
  for(const pj of pens){const tr=L.penTrace(sw,pj);
    const s1=L.score(tr,lv.target,e*2.5,lv.floor,sw.full),s2=L.score(tr,lv.target,e*1.5,lv.floor,sw.full),s3=L.score(tr,lv.target,e,lv.floor,sw.full);
    const fl=x=>lv.floor==null||x.below<=e*1.5;
    let st=0;if(s1.cover>=.85&&fl(s1))st=1;if(st>=1&&s2.cover>=.97&&fl(s2))st=2;if(st>=2&&s3.cover>=.99&&fl(s3))st=3;
    const sc=s3.cover+s2.cover*.5+s1.cover*.25+st*10;
    if(sc>bestScore){bestScore=sc;res.best={pen:pj,s1,s2,s3,trace:tr,stars:st};res.cover=s3.cover;res.stars=st}}
  if(res.stars===3&&lv.par&&m.bars.length>lv.par){res.stars=2;res.overPar=true}
  return res};
L.addJoint=(m,x,y)=>{m.joints.push({x,y});return m.joints.length-1};
L.addBar=(m,a,b)=>{if(a===b)return -1;if(m.bars.some(k=>(k.a===a&&k.b===b)||(k.a===b&&k.b===a)))return -1;if(m.joints[a].fixed&&m.joints[b].fixed)return -1;m.bars.push({a,b});return m.bars.length-1};
L.removeJoint=(m,i)=>{m.bars=m.bars.filter(b=>b.a!==i&&b.b!==i);m.bars.forEach(b=>{if(b.a>i)b.a--;if(b.b>i)b.b--});m.joints.splice(i,1)};
L.removeBar=(m,k)=>{m.bars.splice(k,1)};
L.setMotor=(m,k)=>{const b=m.bars[k];if(!(m.joints[b.a].fixed||m.joints[b.b].fixed))return false;m.bars.forEach(x=>delete x.motor);b.motor=true;return true};
if(typeof module!=='undefined')module.exports=L;else root.Linkage=L;
})(this);
