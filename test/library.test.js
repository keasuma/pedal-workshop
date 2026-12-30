global.PE=require('../dist/engine.js');global.SCH=require('../src/netlist.js');const LIB=require('../src/library.js');let bad=0;
for(const [v,x] of [['4k7',4700],['47n',47e-9],['2.2u',2.2e-6],['1M',1e6],['0,022u',22e-9],['100',100],['4u7',4.7e-6],['-9',-9],['abc',NaN]]){const g=SCH.val(v);if(!(Math.abs(g-x)<1e-9*Math.abs(x)+1e-18||(isNaN(x)&&isNaN(g)))){console.log('FAIL val',v,g);bad++}}
LIB.CIR.forEach((c,i)=>{const p=LIB.circuit(i),r=SCH.netlist(p.sch);let s=c[0].padEnd(16)+' düğüm '+r.net.n+' uyarı '+JSON.stringify(r.msgs.map(m=>m.m));
 for(const w of p.sch.wires)if(w[0]!==w[2]&&w[1]!==w[3]){console.log('eğik',c[0],w);bad++}
 if(c[2].parts.length>2){const q=new PE.Circuit(r.net,96000);const f=[82,330,1000,4000,12000];const ac=q.ac(f).map(x=>x.toFixed(0));let lo=9e9,hi=-9e9,it=0,mx=0,n=96000,over=0;const t=process.hrtime.bigint();for(let k=0;k<n;k++){const y=q.step(.15*Math.sin(2*Math.PI*220*k/96000));it+=q.iters;mx=Math.max(mx,q.iters);if(q.iters>=40)over++;if(k>n/2){lo=Math.min(lo,y);hi=Math.max(hi,y)}}
 const cpu=Number(process.hrtime.bigint()-t)/1e7;s+=` | np ${q.np} ns ${q.ns} dc ${q.dcOk} AC ${ac} dB | ${lo.toFixed(2)}..${hi.toFixed(2)} V | iter ${(it/n).toFixed(2)}/${mx} (${over}) cpu ${cpu.toFixed(0)}%`;if(!q.dcOk||r.msgs.length||!(hi-lo>.05)||over>20)bad++,s='!! '+s}
 console.log(s)});
LIB.DIG.forEach((c,i)=>{const p=LIB.digital(i);const e=new PE.Engine(48000);e.chain([{id:1,rev:'1',on:true,fx:p,trim:0}]);const x=new Float32Array(128),L=new Float32Array(128),R=new Float32Array(128);let m=0;for(let b=0;b<800;b++){for(let k=0;k<128;k++)x[k]=.2*Math.sin((b*128+k)*.03);e.run(x,x,L,R,128);for(const y of L)m=Math.max(m,Math.abs(y))}if(e.err||!(m>.03)){bad++;console.log('!!',c[0],e.err)}});
console.log(bad?bad+' HATA':'hepsi geçti');process.exit(bad?1:0)
