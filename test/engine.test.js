const PE=require('../dist/engine.js'),fs=48000,os=2;
const R=(a,b,v)=>({k:'R',n:[a,b],v}),C=(a,b,v)=>({k:'C',n:[a,b],v}),D=(a,b,m)=>({k:'D',n:[a,b],m}),V=(a,v)=>({k:'V',n:[a],v}),I=(a,v=1e4)=>({k:'I',n:[a],v}),O=a=>({k:'O',n:[a]}),U=(m,...n)=>({k:'U',m,n}),Q=(m,...n)=>({k:'Q',m,n}),P=(id,a,w,b,v,t,tp)=>({k:'P',id,n:[a,w,b],v,t,taper:tp});
let bad=0; const ok=(n,c,x='')=>{console.log(c?'  ok ':'FAIL ',n,x);if(!c)bad++};
function run(net,f=440,amp=.1,sec=.5){const c=new PE.Circuit(net,fs*os),N=fs*os*sec|0,y=new Float64Array(N);let it=0,mx=0;const t0=process.hrtime.bigint();for(let i=0;i<N;i++){y[i]=c.step(amp*Math.sin(2*Math.PI*f*i/fs/os));it+=c.iters||0;mx=Math.max(mx,c.iters||0)}const cpu=Number(process.hrtime.bigint()-t0)/1e9/sec;const h=y.slice(N/2);let lo=Infinity,hi=-Infinity,s=0;for(const q of h){lo=Math.min(lo,q);hi=Math.max(hi,q);s+=q}s/=h.length;return{c,lo:lo-s,hi:hi-s,pp:hi-lo,cpu,it:it/N,mx,dc:c.nodeV}}
let r;
// RC alçak geçiren, fc=1592 Hz
const rc={n:3,parts:[I(1,1),R(1,2,1e4),C(2,0,1e-8),O(2)]};
r=run(rc,1591.5,1);ok('RC -3dB zaman',Math.abs(20*Math.log10(r.pp/2)+3.05)<.15,(20*Math.log10(r.pp/2)).toFixed(3));
ok('RC -3dB AC',Math.abs(r.c.ac([1591.5])[0]+3.05)<.1,r.c.ac([1591.5])[0].toFixed(3));
// RLC rezonans
r=run({n:4,parts:[I(1,1),R(1,2,1e3),{k:'L',n:[2,3],v:.1},C(3,0,1e-8),O(3)]},5033,.1);const q=Math.sqrt(.1/1e-8)/1001;ok('RLC rezonans',Math.abs(r.pp/.2/q-1)<.12,`${(r.pp/.2).toFixed(2)} beklenen ${q.toFixed(2)}`);
// Eviren op-amp x10, ±9
const inv=m=>({n:6,parts:[I(1,1),R(1,2,1e4),R(2,3,1e5),U(m,0,2,3,4,5),V(4,9),V(5,-9),O(3)]});
for(const m in PE.MODELS.U){r=run(inv(m),440,.1);ok('x10 '+m,Math.abs(r.pp-2)<.03,r.pp.toFixed(3)+' iter '+r.it.toFixed(2)+' cpu '+(r.cpu*100).toFixed(1)+'%')}
r=run(inv('TL072'),440,3);ok('TL072 kırpma ±7.5',Math.abs(r.hi-7.65)<.3&&Math.abs(r.lo+7.65)<.3,r.lo.toFixed(2)+'..'+r.hi.toFixed(2));
r=run(inv('LM741'),10000,.6);ok('LM741 slew (teorik üçgen 25 Vpp altı, 12 Vpp ideal)',r.pp>5&&r.pp<12.2,r.pp.toFixed(2));
r=run(inv('LM308'),10000,.6);ok('LM308 slew ~7.5 V/50us üst sınır 15',r.pp<15&&r.pp>3,r.pp.toFixed(2));
// Diyot kırpıcı
for(const [m,v] of [['1N4148',.6],['1N34A',.3],['LED kırmızı',1.65],['LED mavi',2.7]]){r=run({n:3,parts:[I(1,1),R(1,2,2200),D(2,0,m),D(0,2,m),O(2)]},440,5);ok('kırpma '+m,Math.abs(r.hi-v)<.2,r.hi.toFixed(2))}
// LM386
const lm=(g)=>({n:9,parts:[I(1,1),{k:'A',m:'LM386',n:[1,0,3,2,0,5,6]},V(2,9),...(g?[C(5,6,1e-5)]:[]),C(3,4,2.2e-4),R(4,0,8),O(4)]});
r=run(lm(0),1000,.01);ok('LM386 x20',Math.abs(r.pp/.02-20)<3,(r.pp/.02).toFixed(1)+' çıkış DC '+r.dc[3].toFixed(2));
r=run(lm(1),1000,.002);ok('LM386 x200',Math.abs(r.pp/.004-200)<25,(r.pp/.004).toFixed(1));
r=run(lm(1),440,.2);ok('LM386 kırpma',r.pp>6&&r.pp<14,r.pp.toFixed(2)+' cpu '+(r.cpu*100).toFixed(1));
// Fuzz Face NPN
const ff={n:10,parts:[I(1),C(1,2,2.2e-6),Q('BC108',2,3,0),R(9,3,33e3),Q('BC108',3,4,5),R(4,6,8200),R(6,9,470),V(9,9),R(5,2,1e5),P('f',0,7,5,1000,.9),C(7,0,2e-5),C(6,8,1e-8),R(8,0,5e5),O(8)]};
r=run(ff,440,.1);ok('Fuzz Face',r.c.dcOk&&r.pp>.3&&r.dc[4]>2,`Vc2=${r.dc[4].toFixed(2)} pp=${r.pp.toFixed(2)} iter=${r.it.toFixed(2)}/${r.mx} cpu ${(r.cpu*100).toFixed(1)}%`);
// JFET, MOSFET, lamba
r=run({n:6,parts:[I(1),R(1,0,1e6),{k:'J',m:'J201',n:[1,2,3]},R(2,4,22e3),R(3,0,2200),C(3,0,1e-5),V(4,9),C(2,5,1e-7),R(5,0,1e6),O(5)]},440,.02);ok('J201 yükseltici',r.pp/.04>3,'x'+(r.pp/.04).toFixed(1)+' Vd='+r.dc[2].toFixed(2));
r=run({n:7,parts:[I(1),C(1,2,1e-7),R(2,5,1e7),R(2,0,4.7e6),{k:'M',m:'BS170',n:[2,3,4]},R(3,5,4700),R(4,0,1000),V(5,9),C(4,0,1e-5),C(3,6,1e-6),R(6,0,1e5),O(6)]},440,.02);ok('BS170 yükseltici',r.pp/.04>5,'x'+(r.pp/.04).toFixed(1)+' Vd='+r.dc[3].toFixed(2));
r=run({n:7,parts:[I(1),R(1,0,1e6),{k:'T',m:'12AX7',n:[1,2,3]},R(2,4,1e5),R(3,0,1500),C(3,0,2.2e-5),V(4,250),C(2,5,2.2e-8),R(5,0,1e6),O(5)]},440,.05);ok('12AX7 kazanç ~55-65, Vp ~170',r.pp/.1>45&&r.pp/.1<70,'x'+(r.pp/.1).toFixed(1)+' Vp='+r.dc[2].toFixed(0)+' Vk='+r.dc[3].toFixed(2));
// 8 kat aşırı sürüş kararlılığı
for(const [n,net] of [['fuzz',ff],['inv',inv('LM308')],['386',lm(1)]]){r=run(net,97,5,.3);ok('aşırı sürüş '+n,isFinite(r.pp)&&r.pp<40,r.pp.toFixed(2)+' maxiter '+r.mx+' cpu '+(r.cpu*100).toFixed(0)+'%')}
// Dijital bloklar
for(const t in PE.BLOCKS){const e=new PE.Engine(fs);const p={};for(const k in PE.BLOCKS[t].p)p[k]=PE.BLOCKS[t].p[k].def;e.chain([{id:'a',rev:1,on:true,fx:{kind:'digital',blocks:[{id:'b',type:t,p,o:{type:0},code:'tanh(x*20*a)'}],lfo:[{rate:1,shape:0},{rate:1,shape:0}]}}]);
 const i=new Float32Array(128),L=new Float32Array(128),R2=new Float32Array(128);let pk=0,pe=0;const t0=process.hrtime.bigint();for(let b=0;b<1500;b++){for(let k=0;k<128;k++)i[k]=b<750?.2*Math.sin(2*Math.PI*220*(b*128+k)/fs):0;e.run(i,i,L,R2,128);let m=0;for(const x of L)m=Math.max(m,Math.abs(x));if(b<750)pk=Math.max(pk,m);if(b>1450)pe=Math.max(pe,m)}
 ok('blok '+t,!e.err&&pk>.05&&pk<1&&pe<.1,`tepe ${pk.toFixed(2)} son ${pe.toFixed(4)} cpu ${(Number(process.hrtime.bigint()-t0)/1e9/4*100).toFixed(1)}%`)}
// uç değerlerde kararlılık
for(const t in PE.BLOCKS)for(const w of['min','max']){const p={};for(const k in PE.BLOCKS[t].p)p[k]=PE.BLOCKS[t].p[k][w];const e=new PE.Engine(fs);e.chain([{id:'a',rev:1,on:true,fx:{kind:'digital',blocks:[{id:'b',type:t,p,o:{type:0},code:'x*8*a+y*b'}]}}]);const i=new Float32Array(128),L=new Float32Array(128),R2=new Float32Array(128);let fin=true;for(let b=0;b<1200;b++){for(let k=0;k<128;k++)i[k]=.5*Math.sin(.03*(b*128+k));e.run(i,i,L,R2,128);for(const x of L)if(!isFinite(x)||Math.abs(x)>1)fin=false}if(!fin||e.err)ok(`uç ${t} ${w}`,false,JSON.stringify(e.err))}
for(const s of ['x.constructor','x=1','window','a["b"]','(()=>1)()','x;1','`a`'])ok('formül reddi '+s,(()=>{try{PE.compile(s);return false}catch(e){return true}})());
ok('formül kabul',PE.compile('x>0 ? tanh(x*10*a) : x*0.5')(1,0,0,.5,0,0)>.99);
console.log(bad?bad+' HATA':'hepsi geçti');process.exit(bad?1:0);
