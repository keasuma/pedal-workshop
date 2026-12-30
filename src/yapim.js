/* Şemadan yapım çıktısı: malzeme listesi ve delikli plaket (2.54 mm) yerleşimi */
const YAPIM = (() => {
'use strict';
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), { val, KIND } = SCH;
const setOf = s => new Set(s.split(' '));
/* Bacak sıraları: düz yüz sana bakarken soldan sağa. Listede olmayanlar için uyarı verilir. */
const EBC = setOf('2N3903 2N5210 2N5550 2N5086 MPSA06 MPSA42 MPSA56 MPSA92 MPSA14 MPSA64 S9014 S9015 S8050 S8550 2N3904 2N3906 2N5088 2N5089 2N5087 2N4401 2N4403 2N2222 MPSA18 MPSA13 2N5551 2N5401'), CBE = setOf('BC546 BC548 BC549B BC556 BC558 BC560C BC239C BC307 BC517 BC547 BC549C BC550C BC337 BC557 BC559C BC327'), ECB = setOf('2SC1815 2SA1015 2SC2240'), ECB126 = setOf('BD135 BD137 BD136 BD138 MJE340 MJE350 BD139 BD140'), BCE = setOf('BD241C BD242C MJE15030 MJE15031 TIP35C TIP36C TIP142 TIP147 MJE3055T MJE2955T TIP31C TIP41C TIP32C TIP42C TIP122 TIP127 TIP3055 MJL3281A MJL1302A 2SC5200 2SA1943'), TO3 = setOf('2N3055 MJ2955 AD149 MJ15003 MJ15004 MJ15024 MJ15025 AD161 AD162'), TO3M = setOf('2SK134 2SJ49');
const DSG = setOf('J201 2N5457 2N5458 2N5459 2N5484 2N5485 MPF102 J111 J112 J113');
const SINGLE = setOf('TL061 TL081 LF351 LF355 LF411 LM301A OPA134 OPA604 OPA827 OPA828 AD711 AD743 OP176 SSM2131 LT1028 LME49710 TL071 NE5534 OP27 OP07 OPA627 AD797 LT1115 LF356 LM741 LM308 LM318 CA3140'), QUAD = setOf('TL064 TL084 LF347 LM837 MC33079 LM2902 TLC274 TLC2274 TL074 LM348 LM324'), SMD = setOf('OPA1602 OPA1662 OPA1678 OPA1688 OPA828 AD8599 AD8620 OPA1612 OPA1642 OPA1656 TL072H');
const units = m => SINGLE.has(m) ? 1 : QUAD.has(m) ? 4 : 2;
/* Birim başına [+, −, çıkış], sonra V+, V− */
const PK = { 1: { n: 8, u: [[3, 2, 6]], p: 7, m: 4 }, 2: { n: 8, u: [[3, 2, 1], [5, 6, 7]], p: 8, m: 4 }, 4: { n: 14, u: [[3, 2, 1], [5, 6, 7], [10, 9, 8], [12, 13, 14]], p: 4, m: 11 } };
const INV = { CD4049UBE: { n: 16, u: [[3, 2], [5, 4], [7, 6], [9, 10], [11, 12], [14, 15]], p: 1, m: 8 }, CD4069UB: { n: 14, u: [[1, 2], [3, 4], [5, 6], [9, 8], [11, 10], [13, 12]], p: 14, m: 7 } };
const PENTA = setOf('TDA2030A TDA2040 TDA2050 LM1875 LM675 TDA2003');
const eng = v => { const a = Math.abs(v); for (const [m, s] of [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']]) if (a >= m * 0.9999) return (+(v / m).toPrecision(3) + s); return String(v); };
const elko = v => v >= 0.99e-6;
const dip = (n, at) => { const h = n / 2, pins = []; for (let i = 1; i <= n; i++) pins.push({ x: i <= h ? i - 1 : n - i, y: i <= h ? 3 : 0, net: at[i] ?? -1, lab: String(i) }); return { pins, box: [0, 0, h - 1, 3], shape: 'dip' }; };
const row = (labs, nets, h = 2, shape = 'to92') => ({ pins: labs.map((l, i) => ({ x: i, y: 0, net: nets[i], lab: l })), box: [0, h > 1 ? -(h - 1) : 0, labs.length - 1, 0], shape });

/* Şemadaki sembolleri gerçek parçalara çevirir. off: plaket dışında kalan, telle bağlanan parça */
function parts(sch, nl) {
  const name = Object.fromEntries(sch.parts.map(p => [p.id, p.name || ''])), src = Object.fromEntries(sch.parts.map(p => [p.id, p])), out = [], warn = new Set(); let nodeV = null, free = nl.net.n; try { nodeV = new PE.Circuit(nl.net, 48000).nodeV; } catch (e) {}
  const al = {}, vn = {}; for (const p of nl.net.parts) if (p.k === 'V') { if (p.v in vn) al[p.n[0]] = vn[p.v]; else vn[p.v] = p.n[0]; } // aynı gerilimdeki beslemeler tek hattır
  const P = nl.net.parts.filter(p => !(p.k === 'V' && p.n[0] in al)).map(p => ({ ...p, n: p.n.map(x => al[x] ?? x) })), vs = P.filter(p => p.k === 'V'), hi = vs.filter(p => p.v > 0).sort((a, b) => b.v - a.v)[0], V = n => nodeV ? nodeV[n] || 0 : 0, add = o => { out.push(o); return o; }, two = (q, span, x = {}) => ({ pins: [{ x: 0, y: 0, net: q[0] }, { x: span, y: 0, net: q[1] }], box: [0, 0, span, 0], shape: 'res', ...x });
  const pads = (ref, val_, labs, nets, k) => add({ ref, val: val_, k, off: 1, pins: labs.map((l, i) => ({ x: i, y: 0, net: nets[i], lab: l })), box: [0, 0, labs.length - 1, 0], shape: 'pad' });
  const ics = {}, vb = (() => { const q = sch.parts.find(p => p.k === 'N'); return q ? nl.at(q.x, q.y) : -1; })(); let nd = 0;
  const dec = (a, b) => { nd++; add({ ref: 'Cb' + nd, val: '100nF', k: 'C', v: 1e-7, sug: 1, ...two([a, b], 2, { shape: 'cap' }) }); };
  for (const p of P) {
    const n = p.n, ref = name[p.id], m = p.m, W = s => warn.add(s);
    switch (p.k) {
      case 'R': { const pw = Math.pow(V(n[0]) - V(n[1]), 2) / p.v; add({ ref, val: eng(p.v) + 'Ω', k: 'R', v: p.v, pw: p.v <= 10.5 ? 1 : pw > 0.12 ? pw * 2 : 0.25, ...two(n, 4) }); break; }
      case 'C': if (elko(p.v)) { const [a, b] = V(n[0]) >= V(n[1]) ? n : [n[1], n[0]], big = p.v > 0.9e-4; add({ ref, val: eng(p.v) + 'F', k: 'E', v: p.v, pins: [{ x: 0, y: 0, net: a, lab: '+' }, { x: 1, y: 0, net: b, lab: '−' }], box: big ? [-1, -1, 2, 1] : [0, -1, 1, 1], shape: 'elko' }); if (nodeV && Math.abs(V(n[0]) - V(n[1])) < 0.05) W(`${ref}: iki ucunda da gerilim farkı yok; kutupsuz (bipolar) ya da film kapasitör daha doğru olur.`); } else add({ ref, val: eng(p.v) + 'F', k: 'C', v: p.v, ...two(n, 2, { shape: 'cap' }) }); break;
      case 'L': add({ ref, val: eng(p.v) + 'H', k: 'L', v: p.v, ...two(n, 3) }); break;
      case 'D': { const led = /LED/.test(m), o = add({ ref, val: m, k: 'D', ...(led ? { pins: [{ x: 0, y: 0, net: n[0], lab: 'A' }, { x: 1, y: 0, net: n[1], lab: 'K' }], box: [0, -1, 1, 0], shape: 'led' } : two(n, 4, { shape: 'dio' })) }); if (!led) { o.pins[0].lab = 'A'; o.pins[1].lab = 'K'; } break; }
      case 'Q': case 'J': case 'M': {
        const T = p.k === 'Q' ? { B: n[0], C: n[1], E: n[2] } : { G: n[0], D: n[1], S: n[2] }; let o = null, sh = 'to92', kn = true;
        if (p.k === 'Q') { if (TO3.has(m)) { pads(ref, m, ['B', 'C', 'E'], n, 'Q'); W(`${ref} (${m}) metal güç kılıfıdır; soğutucuya vidalanır, plakete telle bağlanır.`); break; } o = EBC.has(m) ? 'EBC' : CBE.has(m) ? 'CBE' : ECB.has(m) ? 'ECB' : ECB126.has(m) ? (sh = 'to220', 'ECB') : BCE.has(m) ? (sh = 'to220', 'BCE') : (kn = false, 'EBC'); }
        else if (p.k === 'M' && TO3M.has(m)) { pads(ref, m, ['G', 'D', 'S'], n, 'M'); W(`${ref} (${m}) metal güç kılıfıdır; soğutucuya vidalanır, plakete telle bağlanır.`); break; } else if (p.k === 'J') o = DSG.has(m) ? 'DSG' : m === '2SK30A' ? 'SGD' : m === '2SK170' ? 'DGS' : (kn = false, 'DSG'); else o = m === 'BS170' ? 'DGS' : m === '2N7000' ? 'SGD' : /^IR[FL]/.test(m) ? (sh = 'to220', 'GDS') : /^2S/.test(m) ? (sh = 'to220', 'GSD') : (kn = false, 'DGS');
        if (!kn) W(`${ref} (${m}): bacak sırası doğrulanmadı. Yerleşimdeki harflere göre doğru bacağı tak, sırayı veri sayfasından al.`); if (sh === 'to220') W(`${ref} (${m}) ısınabilir; soğutucu tak.`);
        add({ ref, val: m, k: p.k, ...row([...o], [...o].map(c => T[c]), 2, sh) }); break;
      }
      case 'U': case 'Z': { const key = p.k + m + '|' + (p.k === 'U' ? n[3] + '|' + n[4] : n[2] + '|' + n[3]), d = p.k === 'U' ? PK[units(m)] : INV[m]; let g = ics[key]; if (!g || g.un.length >= d.u.length) g = ics[key] = { k: p.k, m, d, un: [], all: g ? g.all : [] }, g.all.push(g); g.un.push([p, ref]); break; }
      case 'A': { add({ ref, val: m, k: 'IC', ...dip(8, { 1: n[5], 2: n[1], 3: n[0], 4: n[4], 5: n[2], 6: n[3], 7: free++, 8: n[6] }) }); dec(n[3], n[4]); break; }
      case 'Y': { const vp = hi ? hi.n[0] : -1; if (vp < 0) W(`${ref}: V+ bacağı için artı besleme bulunamadı.`); add({ ref, val: m, k: 'IC', ...(m === 'CA3080' ? dip(8, { 2: n[1], 3: n[0], 4: n[4], 5: n[3], 6: n[2], 7: vp }) : dip(16, { 1: n[3], 3: n[0], 4: n[1], 5: n[2], 6: n[4], 11: vp })) }); if (vp >= 0) dec(vp, n[4]); break; }
      case 'W': { const L = ['+', '−', 'V−', 'Ç', 'V+'], N = [n[0], n[1], n[4], n[2], n[3]], o = add({ ref, val: m, k: 'W', ...row(['1', '2', '3', '4', '5'], N, 2, 'to220') }); if (!PENTA.has(m)) { o.pins.forEach((q, i) => q.lab = L[i]); W(`${ref} (${m}): bacak düzeni farklıdır. İşlev harflerine göre (+, −, V−, Ç çıkış, V+) veri sayfasındaki bacaklara telle bağla.`); } if (PE.MODELS.W[m].gain) W(`${ref} (${m}): veri sayfasındaki tipik uygulama devresinin ek parçaları (kazanç, önyükleme, köprü) listede yok.`); W(`${ref} (${m}) çalışırken ısınır; soğutucusuz çalıştırma.`); dec(n[3], n[4]); break; }
      case 'RG': { const md = PE.MODELS.RG[m]; if (md.inv) { const a = free++, b = free++; add({ ref, val: m, k: 'IC', ...dip(8, { 2: a, 3: n[1], 4: b, 5: n[2], 8: n[0] }) }); add({ ref: 'Cp' + ref, val: '10µF', k: 'E', v: 1e-5, sug: 1, pins: [{ x: 0, y: 0, net: a, lab: '+' }, { x: 1, y: 0, net: b, lab: '−' }], box: [0, -1, 1, 1], shape: 'elko' }); } else add({ ref, val: m, k: 'RG', ...(/^78L/.test(m) ? row(['Ç', 'G', 'V'], [n[2], n[1], n[0]]) : row(['V', 'G', 'Ç'], n, 2, 'to220')) }); break; }
      case 'OC': add({ ref, val: m, k: 'OC', pins: [{ x: 0, y: 0, net: n[0], lab: 'A' }, { x: 0, y: 2, net: n[1], lab: 'K' }, { x: 3, y: 0, net: n[2], lab: 'R' }, { x: 3, y: 2, net: n[3], lab: 'R' }], box: [0, 0, 3, 2], shape: 'box' }); break;
      case 'P': pads(ref, eng(p.v) + ({ log: ' A', ters: ' C' }[p.taper] || ' B'), ['1', '2', '3'], n, 'P'); break;
      case 'S': pads(ref, '', ['1', '2'], n, 'S'); break; case 'SD': pads(ref, '', ['O', 'A', 'B'], n, 'SD'); break;
      case 'B': pads(ref, m, ['+', '−'], n, 'B'); break; case 'H': pads(ref, m, ['+', '−'], n, 'H'); break; case 'PU': pads(ref, m, ['+', '−'], n, 'PU'); break;
      case 'X': pads(ref, m, ['P1', 'P2', 'S1', 'S2'], n, 'X'); break; case 'XC': pads(ref, m, ['P1', 'OU', 'P2', 'S1', 'S2'], n, 'X'); break;
      case 'T': pads(ref, m, ['G', 'A', 'K'], n, 'T'); break; case 'K': pads(ref, m, ['G1', 'A', 'K', 'G2'], n, 'T'); break;
      case 'V': pads((p.v > 0 ? '+' : '−') + Math.abs(p.v) + 'V', 'besleme', ['V'], n, 'V'); break; case 'I': pads('GİRİŞ', 'jak', ['G'], n, 'I'); break; case 'O': pads('ÇIKIŞ', 'jak', ['Ç'], n, 'O'); break;
    }
  }
  const G = P.some(p => p.n.includes(0)); if (G) pads('ŞASE', 'besleme eksi / jak gövdeleri', ['⏚'], [0], 'G');
  for (const last of Object.values(ics)) for (const g of last.all) {
    const at = {}, d = g.d, U = g.k === 'U'; g.un.forEach(([p], i) => { const n = p.n; d.u[i].forEach((pin, j) => at[pin] = n[U ? j : j]); }); const n0 = g.un[0][0].n, vp = U ? n0[3] : n0[2], vm = U ? n0[4] : n0[3]; at[d.p] = vp; at[d.m] = vm;
    for (let i = g.un.length; i < d.u.length; i++) if (U) { const f = free++; at[d.u[i][0]] = vb >= 0 ? vb : vm; at[d.u[i][1]] = at[d.u[i][2]] = f; } else at[d.u[i][0]] = vm;
    const ref = g.un.map(x => x[1]).join('+'); add({ ref, val: g.m, k: 'IC', nu: d.u.length - g.un.length, ...dip(d.n, at) }); dec(vp, vm);
    if (SMD.has(g.m)) warn.add(`${g.m} yalnızca yüzey montaj kılıfta bulunabilir; SOIC-DIP adaptör plaketi gerekir.`); if (g.m === 'LM301A') warn.add('LM301A için 1 ve 8 numaralı bacakların arasına 33 pF kapasitör ekle (kompanzasyon).'); if (g.m === 'LM308') warn.add('LM308 için 1 ve 8 numaralı bacakların arasına 30 pF kapasitör ekle (kompanzasyon).');
  }
  if (nd) warn.add('Cb kapasitörleri şemada yok; entegre beslemelerini temizlemek için önerilir ve entegrenin dibine lehimlenir.');
  return { parts: out, warn: [...warn], nodeV };
}

/* ---- Malzeme listesi ---- */
const DESC = { R: q => `Direnç, ${q.pw <= 0.25 ? '1/4 W' : q.pw <= 1 ? '1 W' : Math.ceil(q.pw) + ' W'}, metal film`, C: q => q.v < 0.9e-9 ? 'Seramik kapasitör' : 'Film kapasitör', E: () => 'Elektrolitik kapasitör', L: () => 'Bobin', D: q => /LED/.test(q.val) ? 'LED' : 'Diyot', Q: () => 'Transistör', J: () => 'JFET', M: () => 'MOSFET', IC: () => 'Entegre (DIP)', W: () => 'Güç amfisi entegresi', RG: () => 'Regülatör', OC: () => 'Optokuplör', P: () => 'Potansiyometre (B lineer, A logaritmik, C ters log)', S: () => 'Aç/kapat anahtarı', SD: () => 'İki yönlü anahtar', B: () => 'Pil', H: () => 'Hoparlör / kulaklık', PU: () => 'Manyetik', X: () => 'Trafo', T: () => 'Lamba ve soketi' };
function bom(sch, nl) {
  const { parts: L, warn, nodeV } = parts(sch, nl), g = new Map(), rows = []; const vmax = nodeV ? Math.max(...Array.from(nodeV)) - Math.min(0, ...Array.from(nodeV)) : 9, rate = [16, 25, 35, 50, 63, 100, 400, 630].find(v => v >= vmax * 1.5) || 630;
  for (const q of L) { if (!DESC[q.k]) continue; const d = DESC[q.k](q) + (q.k === 'E' ? `, en az ${rate} V` : q.k === 'C' && rate > 50 ? `, en az ${rate} V` : ''), k = q.k + '|' + q.val + '|' + d + '|' + (q.sug || 0); if (!g.has(k)) g.set(k, { val: q.val, d, refs: [], sug: q.sug, k: q.k, v: q.v || 0 }); g.get(k).refs.push(q.ref); }
  const ord = Object.keys(DESC); for (const r of [...g.values()].sort((a, b) => (a.sug || 0) - (b.sug || 0) || ord.indexOf(a.k) - ord.indexOf(b.k) || a.v - b.v)) rows.push({ n: r.refs.length, val: r.val || '-', d: r.d + (r.sug ? ' (öneri)' : ''), refs: r.refs.join(', ') });
  const sock = {}; for (const q of L) if (q.k === 'IC') sock[q.pins.length] = (sock[q.pins.length] || 0) + 1; for (const n in sock) rows.push({ n: sock[n], val: `DIP${n} soket`, d: 'Entegreyi lehim ısısından korur (öneri)', refs: '' });
  rows.push({ n: 2, val: '6.35 mm mono jak', d: 'Gitar girişi ve çıkış', refs: '' }); const vs = L.filter(q => q.k === 'V').map(q => q.ref); if (vs.length) rows.push({ n: 1, val: vs.join(', '), d: 'Besleme (pil klipsi ya da adaptör girişi)', refs: '' }); rows.push({ n: 1, val: 'Delikli plaket, 2.54 mm', d: 'Bağlantı teli ve lehimle birlikte', refs: '' });
  return { rows, warn };
}
const table = r => `<table class="bom"><thead><tr><th>Adet</th><th>Değer</th><th>Parça</th><th>Şemadaki adı</th></tr></thead><tbody>${r.map(q => `<tr><td>${q.n}</td><td><b>${esc(q.val)}</b></td><td>${esc(q.d)}</td><td>${esc(q.refs)}</td></tr>`).join('')}</tbody></table>`;
const bomHtml = b => table(b.rows), csv = b => ['Adet;Değer;Parça;Şemadaki adı', ...b.rows.map(q => [q.n, q.val, q.d, q.refs].map(x => `"${String(x).replace(/"/g, '""')}"`).join(';'))].join('\r\n');

/* ---- Yerleştirme ve yollandırma ---- */
const turn = (x, y, r) => { for (let k = 0; k < r; k++) [x, y] = [-y, x]; return [x, y]; };
function geo(c) { const p = c.pins.map(q => { const [x, y] = turn(q.x, q.y, c.r); return [x + c.x, y + c.y]; }), [a, b] = turn(c.box[0], c.box[1], c.r), [d, e] = turn(c.box[2], c.box[3], c.r); return { p, b: [Math.min(a, d) + c.x, Math.min(b, e) + c.y, Math.max(a, d) + c.x, Math.max(b, e) + c.y] }; }
function place(L, W, H, R) {
  const occ = new Int16Array(W * H).fill(-1), nets = new Map(); L.forEach((c, i) => c.pins.forEach((q, j) => { if (q.net >= 0) { if (!nets.has(q.net)) nets.set(q.net, []); nets.get(q.net).push([i, j]); } })); const my = L.map(c => [...new Set(c.pins.map(q => q.net).filter(n => n >= 0))]);
  const fits = (i, g) => { const [a, b, c, d] = g.b; if (a < 0 || b < 0 || c >= W || d >= H) return false; if (L[i].off ? (b !== d || (b !== 0 && b !== H - 1)) : (b < 1 || d > H - 2)) return false; for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) { const o = occ[y * W + x]; if (o >= 0 && o !== i) return false; } return true; }, put = (i, g, v) => { const [a, b, c, d] = g.b; for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) occ[y * W + x] = v; };
  const order = L.map((_, i) => i).sort((a, b) => (L[b].box[2] - L[b].box[0] + 1) * (L[b].box[3] - L[b].box[1] + 1) - (L[a].box[2] - L[a].box[0] + 1) * (L[a].box[3] - L[a].box[1] + 1)), G = [];
  for (const i of order) { const c = L[i]; let ok = false; for (let t = 0; t < 4000 && !ok; t++) { c.r = c.off ? 0 : R() * 4 | 0; c.x = R() * W | 0; c.y = c.off ? (R() < .5 ? 0 : H - 1) : R() * H | 0; const g = geo(c); if (fits(i, g)) { G[i] = g; put(i, g, i); ok = true; } } if (!ok) return false; }
  const wl = n => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [i, j] of nets.get(n)) { const [x, y] = G[i].p[j]; if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return (c - a + d - b) * (n === 0 ? 0.5 : 1); }, cost = i => my[i].reduce((s, n) => s + wl(n), 0), N = L.length, IT = 2500 * N + 20000;
  for (let t = 0; t < IT; t++) {
    const T = 9 * Math.pow(0.02, t / IT), i = R() * N | 0, c = L[i], o = [c.x, c.y, c.r], g0 = G[i], k0 = cost(i), rg = 1 + (Math.max(W, H) * (1 - t / IT) * 0.6 | 0);
    if (R() < 0.25 && !c.off) c.r = R() * 4 | 0; else { c.x += Math.round((R() * 2 - 1) * rg); if (c.off) { if (R() < .3) c.y = c.y ? 0 : H - 1; } else c.y += Math.round((R() * 2 - 1) * rg); }
    const g = geo(c); if (!fits(i, g)) { [c.x, c.y, c.r] = o; continue; } G[i] = g; const d = cost(i) - k0; if (d <= 0 || R() < Math.exp(-d / T)) { put(i, g0, -1); put(i, g, i); } else { G[i] = g0;[c.x, c.y, c.r] = o; }
  }
  return true;
}
function route(L, W, H, R) {
  const base = new Int32Array(W * H).fill(-1), nets = new Map(); for (const c of L) geo(c).p.forEach(([x, y], j) => { const n = c.pins[j].net; base[y * W + x] = n >= 0 ? n : -2; if (n >= 0) { if (!nets.has(n)) nets.set(n, []); nets.get(n).push(y * W + x); } });
  const ids = [...nets.keys()].filter(n => nets.get(n).length > 1), span = n => { const q = nets.get(n), xs = q.map(i => i % W), ys = q.map(i => i / W | 0); return Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys); }, pr = new Map(ids.map(n => [n, span(n)])); let best = null; const D = [1, -1, W, -W], prev = new Int32Array(W * H), seen = new Int32Array(W * H); let mark = 0;
  for (let t = 0; t < 60; t++) {
    const own = base.slice(), tr = [], jump = []; let len = 0; const ord = ids.slice().sort((a, b) => pr.get(a) - pr.get(b) + (t ? (R() - .5) * 3 : 0));
    for (const n of ord) {
      const pins = nets.get(n), comp = [new Set([pins[0]])], left = new Set(pins.slice(1)); let cur = comp[0];
      while (left.size) {
        mark++; let q = [...cur], hit = -1; for (const s of q) { seen[s] = mark; prev[s] = -1; }
        for (let h = 0; h < q.length && hit < 0; h++) { const s = q[h], x = s % W; for (const d of D) { if (d === 1 && x === W - 1 || d === -1 && x === 0) continue; const u = s + d; if (u < 0 || u >= W * H || seen[u] === mark || (own[u] !== -1 && own[u] !== n)) continue; seen[u] = mark; prev[u] = s; if (left.has(u)) { hit = u; break; } q.push(u); } }
        if (hit >= 0) { for (let u = hit; u >= 0; u = prev[u]) { cur.add(u); own[u] = n; if (prev[u] >= 0) { tr.push([prev[u], u, n]); len++; } } left.delete(hit); }
        else { let bd = 1e9, a, b; for (const s of cur) if (base[s] === n) for (const u of left) { const d = Math.hypot(s % W - u % W, (s / W | 0) - (u / W | 0)); if (d < bd) { bd = d; a = s; b = u; } } jump.push([a, b, n]); pr.set(n, pr.get(n) - 6); cur.add(b); left.delete(b); }
      }
    }
    const sc = jump.length * 40 + len; if (!best || sc < best.sc) best = { sc, tr, jump, len }; if (!jump.length && t > 12) break;
  }
  return best;
}
function layout(sch, nl, seed = 1) {
  const { parts: L0, warn } = parts(sch, nl); let best = null; const area = L0.reduce((s, c) => s + (c.box[2] - c.box[0] + 1.3) * (c.box[3] - c.box[1] + 1.6), 0), offw = L0.filter(c => c.off).reduce((s, c) => s + c.pins.length + .6, 0);
  for (let t = 0; t < 4; t++) {
    const R = PE.rng(seed * 101 + t), k = 1.75 + t * 0.22, H = Math.max(9, Math.round(Math.sqrt(area * k / 1.6)) + 2), W = Math.max(Math.ceil(offw / 2) + 3, Math.round(area * k / (H - 2))), L = L0.map(c => ({ ...c })); if (!place(L, W, H, R)) continue; const r = route(L, W, H, R), sc = r.jump.length * 60 + r.len + W * H * 0.35; if (!best || sc < best.sc) best = { ...r, sc, W, H, L };
  }
  if (!best) throw new Error('parçalar plakete sığmadı'); const { W, H, L } = best, xy = i => [i % W, i / W | 0], xs = []; for (const c of L) { const b = geo(c).b; xs.push(b[0], b[2]); } for (const [a, b] of best.tr) xs.push(a % W, b % W); const x0 = Math.min(...xs), x1 = Math.max(...xs); for (const c of L) c.x -= x0; const sh = i => { const [x, y] = xy(i); return [x - x0, y]; };
  return { w: x1 - x0 + 1, h: H, parts: L, tr: best.tr.map(([a, b, n]) => [sh(a), sh(b), n]), jump: best.jump.map(([a, b, n]) => [sh(a), sh(b), n]), warn };
}

/* ---- Çizim ---- */
const S = 27;
function svg(l, back) {
  const X = x => (back ? l.w - 1 - x : x) * S + S * 1.2, Y = y => y * S + S * 2.6, w = (l.w + 1.4) * S, h = (l.h + 4.2) * S, tier = new Map();
  for (const e of [0, 1]) l.parts.filter(c => c.off && (c.y === 0) === !e).sort((a, b) => a.x - b.x).forEach((c, i) => tier.set(c, i % 2)); let o = `<rect x="${S * .4}" y="${S * 1.8}" width="${(l.w + .6) * S}" height="${(l.h + .6) * S}" rx="6" fill="${back ? '#c9a56a' : '#e3c78f'}"/>`, top = '';
  for (let y = 0; y < l.h; y++) for (let x = 0; x < l.w; x++) o += `<circle cx="${X(x)}" cy="${Y(y)}" r="${back ? 7 : 3.2}" fill="${back ? '#d98d4f' : '#fff'}" stroke="#8a6a35" stroke-width=".7"/>`;
  const line = (a, b, st) => `<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" ${st}/>`; for (const [a, b] of l.tr) o += line(a, b, back ? 'stroke="#5d6b75" stroke-width="7" stroke-linecap="round"' : 'stroke="#7a5a1e" stroke-width="5" stroke-opacity=".28" stroke-linecap="round"');
  const T = (x, y, s, z = 12, c = '#111', a = 'middle', r = 0) => `<text x="${x}" y="${y}" font-size="${z}" font-weight="600" fill="${c}" text-anchor="${a}" ${r ? `transform="rotate(${r} ${x} ${y})"` : ''}>${esc(s)}</text>`;
  const FC = { res: '#cfe3f2', cap: '#f4b86a', elko: '#9fb4ea', dio: '#f0a39a', led: '#f7908a', to92: '#cfcfd4', to220: '#b9bec6', dip: '#4a5157', box: '#d5d0e8', pad: '#fff' };
  for (const c of l.parts) {
    const g = geo(c), [a, b, d, e] = g.b, x = Math.min(X(a), X(d)), y = Y(b), W = (d - a) * S, H = (e - b) * S, cx = x + W / 2, cy = y + H / 2, m = c.shape === 'elko' || c.shape === 'dip' || c.shape === 'to220' ? 12 : 10, dk = c.shape === 'dip', v = H > W;
    if (c.off) { const up = b === 0, ty = up ? Y(0) - 26 - 14 * tier.get(c) : Y(l.h - 1) + 34 + 14 * tier.get(c); top += `<rect x="${x - 11}" y="${y - 11}" width="${W + 22}" height="22" rx="11" fill="${back ? 'none' : '#fff'}" stroke="#0f6b63" stroke-width="2"/>` + T(cx, ty, c.ref, 12, '#0b4f49'); }
    else {
      top += back ? `<rect x="${x - m}" y="${y - m}" width="${W + 2 * m}" height="${H + 2 * m}" rx="4" fill="none" stroke="#333" stroke-width="1" stroke-dasharray="3 3"/>` : c.shape === 'elko' ? `<circle cx="${cx}" cy="${cy}" r="${Math.max(W, H) / 2 + 5}" fill="${FC.elko}" stroke="#333"/>` : `<rect x="${x - m}" y="${y - m}" width="${W + 2 * m}" height="${H + 2 * m}" rx="${c.shape === 'res' || c.shape === 'cap' ? 9 : 4}" fill="${FC[c.shape]}" stroke="#333"/>`;
      if (!back && c.shape === 'dio') { const k = g.p[1], q = g.p[0], s = (t => [X(k[0]) + (X(q[0]) - X(k[0])) * t, Y(k[1]) + (Y(q[1]) - Y(k[1])) * t])(.2); top += v ? `<rect x="${s[0] - 10}" y="${s[1] - 2}" width="20" height="5"/>` : `<rect x="${s[0] - 2}" y="${s[1] - 10}" width="5" height="20"/>`; }
      if (!back && c.shape === 'to92') { const f = turn(0, 1, c.r), p = g.p[0], q = g.p[2]; top += `<line x1="${X(p[0]) + f[0] * 10 - Math.abs(f[1]) * 10}" y1="${Y(p[1]) + f[1] * 10 - Math.abs(f[0]) * 10}" x2="${X(q[0]) + f[0] * 10 + Math.abs(f[1]) * 10}" y2="${Y(q[1]) + f[1] * 10 + Math.abs(f[0]) * 10}" stroke="#111" stroke-width="4"/>`; }
      if (!back && dk) { const p = geo({ ...c, pins: [{ x: -.42, y: 1.5 }] }).p[0]; top += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="5" fill="#c9ced1"/>`; }
    }
  }
  for (const [a, b] of l.jump) top += line(a, b, `stroke="#1557c0" stroke-width="3.5" ${back ? '' : 'stroke-dasharray="6 5" stroke-opacity=".55"'}`);
  for (const c of l.parts) {
    const g = geo(c), [a, b, d, e] = g.b, x = Math.min(X(a), X(d)), cx = x + (d - a) * S / 2, cy = Y(b) + (e - b) * S / 2, v = e - b > d - a, col = c.shape === 'dip' && !back ? '#fff' : '#111';
    g.p.forEach(([px, py], i) => { const q = c.pins[i]; top += `<circle cx="${X(px)}" cy="${Y(py)}" r="${q.lab ? 8.5 : 5}" fill="${back ? '#e6eaec' : '#fff'}" stroke="#222" stroke-width="1.2"/>` + (q.lab ? T(X(px), Y(py) + 4, q.lab, q.lab.length > 1 ? 10 : 12) : ''); });
    if (!c.off) { const s = c.val.replace(/ (kırmızı|sarı|yeşil|mavi|beyaz|kızılötesi)/, ' $1'), one = c.shape === 'res' || c.shape === 'cap' || c.shape === 'dio'; if (one) { const txt = c.shape === 'cap' ? `${c.ref} ${s.replace(/F$/, '')}` : `${c.ref} ${s}`; top += T(cx + (v ? 4 : 0), cy + (v ? 0 : 4), txt, c.shape === 'cap' ? 11 : 12, col, 'middle', v ? -90 : 0); if (c.shape === 'cap' && !back) top += v ? '' : ''; } else if (c.shape === 'dip') top += T(cx, cy, c.ref, 13, col) + T(cx, cy + 14, s, 12, col); else { const f = turn(0, c.box[1] / 2 - (c.shape === 'elko' ? 0 : .1), c.r), off = c.shape === 'elko' ? [0, 0] : f; const tx = c.shape === 'elko' ? cx : (X(g.p[0][0]) + X(g.p[g.p.length - 1][0])) / 2 + (back ? -1 : 1) * turn(0, -1, c.r)[0] * S * .75, ty = c.shape === 'elko' ? cy - (v ? 0 : S * .62) : (Y(g.p[0][1]) + Y(g.p[g.p.length - 1][1])) / 2 + turn(0, -1, c.r)[1] * S * .75; const rot = c.r % 2 ? -90 : 0; if (c.shape === 'elko') top += T(c.r % 2 ? cx - S * .62 : cx, c.r % 2 ? cy : cy - S * .5, c.ref, 11, col, 'middle', rot) + T(c.r % 2 ? cx + S * .85 : cx, c.r % 2 ? cy : cy + S * .85, s, 11, col, 'middle', rot); else top += T(tx + (rot ? 4 : 0), ty + (rot ? 0 : 4), c.shape === 'led' ? c.ref : `${c.ref} ${s}`, 11, col, 'middle', rot); } }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Barlow,Arial,sans-serif" role="img" aria-label="${back ? 'Lehim yüzü' : 'Parça yüzü'}">${o}${top}</svg>`;
}
const notes = l => [...(l.jump.length ? [`Mavi çizgiler: lehim yüzünde yalıtımlı telle birleştirilecek ${l.jump.length} bağlantı.`] : []), 'Gri çizgiler lehimle ya da çıplak telle birleştirilen komşu deliklerdir. Potların 1-2-3 numaraları, bacaklar aşağı ve mil sana bakarken soldan sağadır.', ...l.warn, 'Bu yerleşim elektriksel bağlantıları şemayla aynı olacak biçimde üretildi, ama gerçek bir plakette denenmedi. Besleme vermeden önce bağlantıları ölçü aletiyle kontrol et.'];
function page(name, b, l) {
  const css = 'body{font:15px/1.45 Arial,sans-serif;color:#111;margin:24px;max-width:1100px}h1{margin:0 0 4px}h2{margin:26px 0 8px}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #bbb;padding:5px 8px 5px 0;text-align:left;vertical-align:top}svg{max-width:100%;height:auto}section{break-inside:avoid}@media print{body{margin:0}}';
  const sv = k => { const s = svg(l, k), m = 2 * 2.54 / S; const [, w, h] = /width="([\d.]+)" height="([\d.]+)"/.exec(s); return s.replace(/width="[\d.]+" height="[\d.]+"/, `style="width:${(w * m).toFixed(1)}mm" height="${(h * m).toFixed(1)}mm"`); };
  return `<!DOCTYPE html><html lang="tr"><meta charset="utf-8"><title>${esc(name)}: yapım</title><style>${css}</style><h1>${esc(name)}</h1><p>Pedal Workshop yapım sayfası. Yazdırmak için Ctrl+P.</p><h2>Malzeme listesi</h2>${table(b.rows)}${l && !l.err ? `<section><h2>Parça yüzü (2:1 ölçek)</h2>${sv(false)}</section><section><h2>Lehim yüzü (aynalı, 2:1 ölçek)</h2>${sv(true)}</section><h2>Notlar</h2><ul>${notes(l).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p>${esc(l?.err || '')}</p>`}</html>`;
}
return { parts, bom, bomHtml, csv, layout, svg, notes, page, geo };
})();
if (typeof module !== 'undefined') module.exports = YAPIM;
