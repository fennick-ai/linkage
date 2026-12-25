// find reference 4-bars for levels. usage: node gen.js walker|straight|eight
const L=require('../core.js');
const kind=process.argv[2];const iters=+process.argv[3]||20000;
function mk(g,a,c,b,u,v,t,sg){t=t||1.0;sg=sg||1;
  const B={x:a*Math.cos(t),y:a*Math.sin(t)};
  const dx=g-B.x,dy=-B.y,d=Math.hypot(dx,dy);if(d>c+b||d<Math.abs(c-b)||d===0)return null;
  const al=(c*c-b*b+d*d)/(2*d),h2=c*c-al*al;if(h2<0)return null;const h=sg*Math.sqrt(h2);
  const C={x:B.x+al*dx/d-h*dy/d,y:B.y+al*dy/d+h*dx/d};
  const ex=(C.x-B.x)/c,ey=(C.y-B.y)/c;
  const T={x:B.x+ex*u*c-ey*v*c,y:B.y+ey*u*c+ex*v*c,pen:1};
  return{joints:[{x:0,y:0,fixed:1},{x:g,y:0,fixed:1},B,C,T],bars:[{a:0,b:2,motor:1},{a:2,b:3},{a:1,b:3},{a:2,b:4},{a:3,b:4}]}}
module.exports={mk};
if(require.main!==module)return;
function bestRun(tr,tol){const n=tr.length;let best=null;
  for(let i=0;i<n;i+=3)for(let len=30;len<n*0.7;len+=6){const a=tr[i],b=tr[(i+len)%n];const ch=Math.hypot(b.x-a.x,b.y-a.y);if(best&&ch<=best.ch)continue;let dev=0;for(let k=1;k<len;k+=3){const p=tr[(i+k)%n];dev=Math.max(dev,Math.abs((b.x-a.x)*(a.y-p.y)-(a.x-p.x)*(b.y-a.y))/ch)}if(dev<tol*ch)best={ch,i,len,a,b}}
  return best}
function selfX(tr){let cnt=0,info=null;const n=tr.length;
  for(let i=0;i<n-1;i++)for(let j=i+2;j<n-1;j++){if(i===0&&j===n-2)continue;const p=tr[i],q=tr[i+1],r=tr[j],s=tr[j+1];
    const d=(q.x-p.x)*(s.y-r.y)-(q.y-p.y)*(s.x-r.x);if(!d)continue;const t=((r.x-p.x)*(s.y-r.y)-(r.y-p.y)*(s.x-r.x))/d,u=((r.x-p.x)*(q.y-p.y)-(r.y-p.y)*(q.x-p.x))/d;
    if(t>=0&&t<=1&&u>=0&&u<=1){cnt++;info=[i,j]}}
  if(cnt!==1)return null;const [i,j]=info;const area=pts=>{let s=0;for(let k=0;k<pts.length;k++){const a=pts[k],b=pts[(k+1)%pts.length];s+=a.x*b.y-b.x*a.y}return Math.abs(s/2)};
  const A1=area(tr.slice(i+1,j+1)),A2=area(tr.slice(j+1).concat(tr.slice(0,i+1)));return Math.min(A1,A2)/Math.max(A1,A2)*Math.sqrt(A1+A2)}
let best=-1;
for(let it=0;it<iters;it++){
  const g=4,a=0.8+Math.random()*3,c=1.5+Math.random()*5,b=1.5+Math.random()*5,u=kind==='walker'?Math.random()*2.4:Math.random(),v=Math.random()*0.8-0.4;
  const sg=Math.random()<.5?1:-1;const m=mk(g,a,c,b,u,v,1+(sg<0?-2:0)*Math.random()*0.5,sg);if(!m)continue;const sw=L.sweep(L.prep(m),180);if(!sw.ok||!sw.full)continue;
  const tr=L.penTrace(sw,4);let sc=-1,extra={};
  if(kind==='walker'){const r=bestRun(tr,0.004);if(!r)continue;
    // run must be the lowest part: all trace above chord line - tol
    const ymin=Math.min(...tr.map(p=>p.y));let ok=true;const ang=Math.atan2(r.b.y-r.a.y,r.b.x-r.a.x);if(Math.abs(ang)>0.35&&Math.abs(Math.abs(ang)-Math.PI)>0.35)continue;
    const size=Math.max(...tr.map(p=>p.x))-Math.min(...tr.map(p=>p.x));const lift=Math.max(...tr.map(p=>p.y))-ymin;
    let below=0;for(const p of tr){const dd=((r.b.x-r.a.x)*(r.a.y-p.y)-(r.a.x-p.x)*(r.b.y-r.a.y))/r.ch;const side=-dd; /* signed */ below=Math.min(below,0)}
    // require lowest point near the run
    const runYs=[];for(let k=0;k<r.len;k++)runYs.push(tr[(r.i+k)%tr.length].y);const ry=Math.max(...runYs);if(ry-ymin>0.06*r.ch)continue;
    if(lift<0.25*r.ch)continue;if(Math.max(...tr.map(p=>p.y))>-0.3)continue;sc=r.ch/(size)+ (lift>0.3*r.ch?.2:0);extra={run:r.ch,lift}}
  else if(kind==='straight'){const r=bestRun(tr,0.003);if(!r)continue;sc=r.ch;extra={ch:r.ch}}
  else if(kind==='eight'){const s=selfX(tr);if(s==null)continue;sc=s}
  if(sc>best){best=sc;console.log(JSON.stringify({g,a,c,b,u,v,sc,extra,t:Math.atan2(m.joints[2].y,m.joints[2].x),sg}))}}
