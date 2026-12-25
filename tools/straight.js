// search 4-bar coupler-point straight stretches
const L=require('../core.js');
function mk(g,a,c,b,u,v){ // pivots A(0,0),D(g,0); crank a; coupler c; rocker b; tracer at (u along BC, v perp)
  // place B at angle 0.0?? choose by assembling numerically: B=(a cos t, a sin t)
  const t=1.0;const B={x:a*Math.cos(t),y:a*Math.sin(t)};
  // C: |BC|=c, |DC|=b
  const dx=g-B.x,dy=-B.y,d=Math.hypot(dx,dy);if(d>c+b||d<Math.abs(c-b)||d===0)return null;
  const al=(c*c-b*b+d*d)/(2*d),h2=c*c-al*al;if(h2<0)return null;const h=Math.sqrt(h2);
  const C={x:B.x+al*dx/d-h*dy/d,y:B.y+al*dy/d+h*dx/d};
  const ex=(C.x-B.x)/c,ey=(C.y-B.y)/c;
  const T={x:B.x+ex*u*c-ey*v*c,y:B.y+ey*u*c+ex*v*c,pen:1};
  return{joints:[{x:0,y:0,fixed:1},{x:g,y:0,fixed:1},B,C,T],bars:[{a:0,b:2,motor:1},{a:2,b:3},{a:1,b:3},{a:2,b:4},{a:3,b:4}]}}
function straight(tr,full){ // best (chord length) of window with max dev < 0.002*chord
  const n=tr.length;let best=0;const M=full?n*2:n;
  for(let i=0;i<n;i++)for(let len=20;len<n*0.6;len+=10){const a=tr[i],b=tr[(i+len)%n];if(!full&&i+len>=n)break;const ch=Math.hypot(b.x-a.x,b.y-a.y);if(ch<best)continue;let dev=0;for(let k=1;k<len;k+=4){const p=tr[(i+k)%n];dev=Math.max(dev,Math.abs((b.x-a.x)*(a.y-p.y)-(a.x-p.x)*(b.y-a.y))/ch)}if(dev<0.004*ch)best=ch}
  return best}
let best=0,bm=null;
for(let it=0;it<30000;it++){
  const g=4,a=1+Math.random()*4,c=1+Math.random()*5,b=1+Math.random()*5,u=Math.random(),v=Math.random()*0.6-0.3;
  const m=mk(g,a,c,b,u,v);if(!m)continue;const sw=L.sweep(L.prep(m),180);if(!sw.ok||!sw.full)continue;
  const tr=L.penTrace(sw,4);const s=straight(tr,true)/ (Math.max(...tr.map(p=>p.x))-Math.min(...tr.map(p=>p.x))+Math.max(...tr.map(p=>p.y))-Math.min(...tr.map(p=>p.y)));
  const sc=straight(tr,true);
  if(sc>best){best=sc;bm={g,a,c,b,u,v,sc};console.log(JSON.stringify(bm))}}
