/* Yerleşimin elektriksel bağlantısını, üretim kodundan bağımsız olarak şemayla karşılaştırır */
global.PE=require('../dist/engine.js');global.SCH=require('../src/netlist.js');const LIB=require('../src/library.js'),Y=require('../src/yapim.js');let bad=0;const fail=(...a)=>{console.log('FAIL',...a);bad++};
const same=nl=>{const v={},al={};for(const p of nl.net.parts)if(p.k==='V'){if(p.v in v)al[p.n[0]]=v[p.v];else v[p.v]=p.n[0]}return x=>al[x]??x};
LIB.CIR.forEach((c,i)=>{if(c[2].parts.length<3)return;const sch=LIB.circuit(i).sch,nl=SCH.netlist(sch),A=same(nl),t=Date.now(),b=Y.bom(sch,nl);if(!b.rows.length)fail(c[0],'liste boş');
 for(const sd of [1,2]){const l=Y.layout(sch,nl,sd),ms=Date.now()-t,hole=new Map(),up={},f=a=>{while(up[a]!==a)a=up[a];return a},K=q=>q+'',body=new Map();
 l.parts.forEach((p,j)=>{const g=Y.geo(p);g.p.forEach((q,k)=>{const h=K(q);if(q[0]<0||q[1]<0||q[0]>=l.w||q[1]>=l.h)fail(c[0],'plaket dışı',p.ref);if(hole.has(h))fail(c[0],'iki bacak aynı delikte',h);hole.set(h,[p,k])});for(let y=g.b[1];y<=g.b[3];y++)for(let x=g.b[0];x<=g.b[2];x++){const h=x+','+y;if(body.has(h))fail(c[0],'parçalar üst üste',p.ref,body.get(h));body.set(h,p.ref)}});
 const add=h=>{if(!(h in up))up[h]=h};for(const h of hole.keys())add(h);for(const [a,b] of l.tr){if(Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])!==1)fail(c[0],'komşu olmayan yol');add(K(a));add(K(b));up[f(K(a))]=f(K(b))}for(const [a,b] of l.jump){if(!hole.has(K(a))||!hole.has(K(b)))fail(c[0],'tel bacağa gitmiyor');up[f(K(a))]=f(K(b))}
 // şemadaki her bacak çifti: aynı düğüm <=> plakette bağlı
 const by=new Map();for(const [h,[p,k]] of hole){const n=p.pins[k].net;if(n<0){continue}const r=f(h);if(by.has('n'+n)&&by.get('n'+n)!==r)fail(c[0],'kopuk düğüm',n,p.ref);by.set('n'+n,r);if(by.has('r'+r)&&by.get('r'+r)!==n)fail(c[0],'kısa devre',n,by.get('r'+r));by.set('r'+r,n)}
 // parçaların uçları gerçekten net listesindekiler mi (iki uçlular ve entegreler)
 for(const q0 of nl.net.parts){const q={...q0,n:q0.n.map(A)};const nm=sch.parts.find(p=>p.id===q.id)?.name,p=l.parts.find(p=>p.ref.split('+').includes(nm));if(!nm||q.k==='V')continue;if(!p){fail(c[0],'eksik parça',nm);continue}
  if('RCLD'.includes(q.k)&&[...q.n].sort()+''!==p.pins.map(x=>x.net).sort()+'')fail(c[0],'uç',nm);if(q.k==='D'&&p.pins[0].net!==q.n[0])fail(c[0],'diyot yönü',nm);
  if('QJM'.includes(q.k)){const L=q.k==='Q'?'BCE':'GDS';[...L].forEach((ch,z)=>{if(p.pins.find(x=>x.lab===ch).net!==q.n[z])fail(c[0],'transistör',nm,ch)})}
  if(q.k==='U'){const S=new Set(p.pins.map(x=>x.net));if(!q.n.every(x=>S.has(x)))fail(c[0],'op-amp',nm)}}
 if(sd===1){require('fs').mkdirSync('/tmp/yap',{recursive:true});require('fs').writeFileSync(`/tmp/yap/${i}.html`,Y.page(c[0],b,l))}
 console.log(`  ok  ${c[0]}: ${l.parts.length} parça, ${l.w}x${l.h}, yol ${l.tr.length}, tel ${l.jump.length}, ${ms} ms`)}});
// bilinen bacaklar: Tube Screamer JRC4558
{const sch=LIB.circuit(0).sch,nl=SCH.netlist(sch),l=Y.parts(sch,nl).parts,ic=l.find(p=>p.val==='JRC4558'),us=nl.net.parts.filter(p=>p.k==='U'),P=n=>ic.pins[n-1].net,[a,b]=us.map(u=>u.n.map(same(nl)));if(l.filter(p=>p.val==='JRC4558').length!==1)fail('çiftli op-amp tek kılıfa girmeli');if(P(3)!==a[0]||P(2)!==a[1]||P(1)!==a[2]||P(5)!==b[0]||P(6)!==b[1]||P(7)!==b[2]||P(8)!==a[3]||P(4)!==a[4])fail('4558 bacakları');const w=ic.pins.map(p=>[p.x,p.y]+'');if(w[0]!=='0,3'||w[3]!=='3,3'||w[4]!=='3,0'||w[7]!=='0,0')fail('DIP8 geometrisi')}
console.log(bad?bad+' HATA':'hepsi geçti');process.exit(bad?1:0);
