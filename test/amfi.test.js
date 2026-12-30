/* 1.7.0 amfileri: node test/amfi.test.js (önce derle) */
global.PE = require('../dist/engine.js'); global.SCH = require('../src/netlist.js'); const L = require('../src/library.js'); let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); };
/* Ton katı formülü, devrenin bağımsız düğüm çözümüyle karşılaştırılır */
const cx=(a,b)=>[a,b],add=(p,q)=>[p[0]+q[0],p[1]+q[1]],mul=(p,q)=>[p[0]*q[0]-p[1]*q[1],p[0]*q[1]+p[1]*q[0]],div=(p,q)=>{const d=q[0]**2+q[1]**2;return[(p[0]*q[0]+p[1]*q[1])/d,(p[1]*q[0]-p[0]*q[1])/d]};
function sol(A,b){const n=b.length;for(let i=0;i<n;i++){let p=i;for(let j=i;j<n;j++)if(Math.hypot(...A[j][i])>Math.hypot(...A[p][i]))p=j;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];for(let j=0;j<n;j++)if(j!==i){const f=div(A[j][i],A[i][i]);for(let k=0;k<n;k++)A[j][k]=add(A[j][k],mul([-f[0],-f[1]],A[i][k]));b[j]=add(b[j],mul([-f[0],-f[1]],b[i]))}}return b.map((v,i)=>div(v,A[i][i]))}
let mx=0;for(let ty=0;ty<4;ty++)for(const l of[.1,.5,.9])for(const m of[.1,.5,.9])for(const t of[.1,.5,.9])for(const f of[80,300,1000,5000]){const[R1,R2,R3,R4,C1,C2,C3]=PE.STACK[ty],w=2*Math.PI*f,lb=Math.exp((l-1)*3.4),N=6;
// 0:in(kaynak) ; düğümler: a=tiz pot üst, o=çıkış(orta uç), b=tiz alt/bas üst(C2), d=R4 sonrası, e=bas alt/orta üst , g=orta uç(C3)
const A=Array.from({length:N},()=>Array.from({length:N},()=>[0,0])),b=Array.from({length:N},()=>[0,0]);const br=(i,j,y)=>{for(const[p,q]of[[i,j],[j,i]])if(p>=0){A[p][p]=add(A[p][p],y);if(q>=0)A[p][q]=add(A[p][q],[-y[0],-y[1]]);if(q===-2)b[p]=add(b[p],y)}};const r=x=>[1/x,0],c=x=>[0,w*x];
br(-2,0,c(C1));br(0,1,r(R1*(1-t)));br(1,2,r(R1*t));br(-2,3,r(R4));br(3,2,c(C2));br(2,4,r(R2*lb));br(4,5,r(R3*(1-m)));br(5,-1,r(R3*m));br(3,5,c(C3));
const v=Math.hypot(...sol(A,b)[1]),g=PE.stackMag(PE.stackS(ty,l,m,t),f);mx=Math.max(mx,Math.abs(20*Math.log10(v/g)))}
ok('ton katı devreyle aynı', mx < 1e-6, mx);
const fs = 48000, N = fs * 2, x = new Float32Array(N); for (const [t0, f] of [[0, 110], [.4, 165], [.8, 247], [1.2, 82]]) for (let i = t0 * fs | 0; i < N; i++) { const t = i / fs - t0; for (let h = 1; h < 9; h++) x[i] += .09 * Math.sin(2 * Math.PI * f * h * t + h) / h ** 1.3 * Math.exp(-t * (1.2 + h * .5)); }
const rms = a => 10 * Math.log10(a.reduce((s, v) => s + v * v, 0) / a.length + 1e-12), run = p => { const e = new PE.Engine(fs), o = [new Float32Array(N), new Float32Array(N)]; e.chain([{ id: 1, rev: '1', on: true, fx: p, trim: 0 }]); for (let b = 0; b < N; b += 128) { const a = x.subarray(b, b + 128); e.run(a, a, o[0].subarray(b, b + 128), o[1].subarray(b, b + 128), 128); } return { o, err: e.err }; };
for (const n of ['Tweed Combo', 'Class A Combo', 'Twin Clean', 'Hot Rod Lead', 'Jazz Amp', 'Rectifier Head', 'Doom Stack', 'Acoustic Amp', 'Stereo Amp']) {
  const i = L.DIG.findIndex(d => d[0] === n), r = run(L.digital(i)), g = rms(r.o[0]) - rms(x), g2 = rms(r.o[1]) - rms(x); ok(n + ' seviye', !r.err && g > -2 && g < 7 && g2 > -2 && g2 < 7, g.toFixed(1) + ' / ' + g2.toFixed(1) + ' dB');
  for (const v of [0, 1]) { const p = L.digital(i); p.blocks.forEach(b => b.pin.forEach(k => b.p[k] = PE.denorm(PE.dial(b, k), v))); const q = run(p); ok(n + (v ? ' düğmeler sonda' : ' düğmeler başta'), !q.err && q.o.every(a => a.every(v => Math.abs(v) <= 1))); }
}
const p = L.digital(L.DIG.findIndex(d => d[0] === 'Stereo Amp')); ok('sol ve sağ kol eşit gecikir', new PE.Digital(p, fs, 2).lat === 62, new PE.Digital(p, fs, 2).lat); p.blocks.find(b => b.ad?.gain === 'Right').p.gain = -36; const q = run(p); ok('Sağ düğmesi yalnız sağı kısar', rms(q.o[1]) < rms(q.o[0]) - 25, (rms(q.o[1]) - rms(q.o[0])).toFixed(0) + ' dB');
console.log(bad ? bad + ' HATA' : 'hepsi geçti'); process.exit(bad ? 1 : 0);
