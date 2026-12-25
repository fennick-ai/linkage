const L=require('../core.js');
let m={joints:[{x:0,y:0,fixed:1},{x:4,y:0,fixed:1},{x:1,y:0},{x:3,y:2,pen:1}],bars:[{a:0,b:2,motor:1},{a:2,b:3},{a:1,b:3}]};
let sw=L.sweep(L.prep(m),360);console.log('4bar full',sw.full,'frames',sw.frames.length,'dof',sw.dof,sw.lim&&sw.lim.map(x=>x*57.3));
// Peaucellier-Lipkin
const O={x:0,y:0,fixed:1},Pp={x:2,y:0,fixed:1};
const t=0.8,C={x:2+2*Math.cos(t),y:2*Math.sin(t)};const cl=Math.hypot(C.x,C.y);const ux=C.x/cl,uy=C.y/cl,Lb=5,s=1.5;
const h=(Lb*Lb-s*s-cl*cl)/(2*cl),c0=cl+h,w=Math.sqrt(s*s-h*h);
const cen={x:ux*c0,y:uy*c0};const A={x:cen.x-uy*w,y:cen.y+ux*w},B={x:cen.x+uy*w,y:cen.y-ux*w},D={x:ux*(c0+h),y:uy*(c0+h)};
const pm={joints:[O,Pp,C,A,B,{...D,pen:1}],bars:[{a:1,b:2,motor:1},{a:0,b:3},{a:0,b:4},{a:3,b:2},{a:2,b:4},{a:4,b:5},{a:5,b:3}]};
const sp=L.sweep(L.prep(pm),720);console.log('PL full',sp.full,sp.frames.length,sp.dof,sp.lim&&sp.lim.map(x=>x*57.3));
const tr=L.penTrace(sp,5);console.log('pen x',Math.min(...tr.map(p=>p.x)),Math.max(...tr.map(p=>p.x)),'y',Math.min(...tr.map(p=>p.y)),Math.max(...tr.map(p=>p.y)));
let t0=Date.now();for(let i=0;i<20;i++)L.sweep(L.prep(pm),360);console.log('ms/sweep360',(Date.now()-t0)/20);
const P=L.prep(pm);const S=L.initState(P);console.log(P.nv,P.bars.length,P.th0,P.crankLen,L.solveAt(P,S,P.th0),S.x[5]);
console.log(L.solveAt(P,S,P.th0+0.01),P.fv, JSON.stringify(pm.joints.map(j=>[+j.x.toFixed(3),+j.y.toFixed(3)])));
