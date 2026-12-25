const L=require('../core.js');const {mk}=require('./gen.js');const fs=require('fs');
let out=[];let tries=0;
while(out.length<16&&tries<20000){tries++;const a=1+Math.random()*1.6,c=2.5+Math.random()*2.5,b=2.5+Math.random()*2.5,u=.3+Math.random()*.5,v=.4+Math.random()*1.0;
 const m=mk(4,a,c,b,u,v);if(!m)continue;const sw=L.sweep(L.prep(m),180);if(!sw.ok||!sw.full)continue;const tr=L.penTrace(sw,4);
 const xs=tr.map(p=>p.x),ys=tr.map(p=>p.y);const w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);if(w/h<.7||w/h>1.7||w<2)continue;
 out.push({p:[a,c,b,u,v],tr})}
let svg='<html><body style="background:#111;color:#fff;margin:0">';out.forEach((o,i)=>{const xs=o.tr.map(p=>p.x),ys=o.tr.map(p=>p.y);const x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,h=Math.max(...ys)-y0;const s=150/Math.max(w,h);
 svg+='<div style="display:inline-block;width:200px;height:200px;position:relative"><svg width=200 height=200><polyline fill=none stroke=#5fe0a0 stroke-width=2 points="'+o.tr.map(p=>(25+(p.x-x0)*s)+','+(175-(p.y-y0)*s)).join(' ')+'"/></svg><span style="position:absolute;top:0;left:4px;font:11px monospace">#'+i+' '+o.p.map(v=>v.toFixed(2)).join(',')+'</span></div>'});
fs.writeFileSync('/tmp/cands.html',svg);
