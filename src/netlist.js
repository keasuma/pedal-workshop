/* Şema → net listesi. Koordinatlar ızgara birimindedir. */
const SCH = (() => {
'use strict';
/* Kayıtlarda Türkçe duran adların (parça modeli, tür, boş devre) ekrandaki karşılığı; İngilizce kopyada src/en/ sözlüğünden dolar */
const AD = {}/*AD*/, ad = n => Object.hasOwn(AD, n) ? AD[n] : n;
const TWO = [[-2, 0], [2, 0]], TRI = [[-2, 0], [1, -2], [1, 2]], AMP = [[-3, 1], [-3, -1], [3, 0], [0, -2], [0, 2]], ONE = [[0, 0]];
const KIND = {
  I: { n: 'Gitar girişi', pins: ONE, pre: 'GİRİŞ', v: '10k', unit: 'Ω', lab: 'Kaynak direnci' },
  O: { n: 'Çıkış', pins: ONE, pre: 'ÇIKIŞ' },
  G: { n: 'Şase (GND)', pins: ONE },
  V: { n: 'Besleme', pins: ONE, v: '9', unit: 'V', lab: 'Gerilim' },
  N: { n: 'Etiket', pins: ONE, name: 'Vb' },
  R: { n: 'Direnç', pins: TWO, pre: 'R', v: '10k', unit: 'Ω', lab: 'Direnç' },
  C: { n: 'Kapasitör', pins: TWO, pre: 'C', v: '100n', unit: 'F', lab: 'Kapasite' },
  L: { n: 'Bobin', pins: TWO, pre: 'L', v: '500m', unit: 'H', lab: 'Endüktans' },
  P: { n: 'Potansiyometre', pins: [[-2, 0], [0, -2], [2, 0]], pre: 'POT', v: '100k', unit: 'Ω', lab: 'Toplam direnç' },
  S: { n: 'Anahtar', pins: TWO, pre: 'SW' },
  SD: { n: 'İki yönlü anahtar', pins: [[-2, 0], [2, -1], [2, 1]], pre: 'SW' },
  D: { n: 'Diyot / LED', pins: TWO, pre: 'D', m: '1N4148' },
  Q: { n: 'Transistör', pins: TRI, pre: 'Q', m: '2N3904' },
  J: { n: 'JFET', pins: TRI, pre: 'J', m: 'J201' },
  M: { n: 'MOSFET', pins: TRI, pre: 'M', m: 'BS170' },
  T: { n: 'Lamba', pins: TRI, pre: 'V', m: '12AX7' },
  U: { n: 'Op-amp', pins: [[-3, 1], [-3, -1], [3, 0], [0, -2], [0, 2]], pre: 'U', m: 'TL072' },
  W: { n: 'Güç amfisi (TDA, LM)', pins: AMP, pre: 'U', m: 'TDA2030A' },
  Y: { n: 'OTA (LM13700)', pins: AMP, pre: 'U', m: 'LM13700' },
  Z: { n: 'CMOS evirici', pins: [[-3, 0], [3, 0], [0, -2], [0, 2]], pre: 'U', m: 'CD4049UBE' },
  K: { n: 'Güç lambası (pentot)', pins: [[-2, 0], [1, -2], [1, 2], [3, 0]], pre: 'V', m: 'EL84' },
  B: { n: 'Pil / akü', pins: TWO, pre: 'BAT', m: '9V alkalin' },
  RG: { n: 'Regülatör, eksi çevirici', pins: [[-3, 0], [0, 2], [3, 0]], pre: 'U', m: '7809' },
  H: { n: 'Hoparlör / kulaklık', pins: TWO, pre: 'HP', m: '12" gitar 8Ω' },
  X: { n: 'Trafo', pins: [[-2, -2], [-2, 2], [2, -2], [2, 2]], pre: 'T', m: 'SE çıkış 5k:8Ω' },
  XC: { n: 'Orta uçlu trafo', pins: [[-2, -3], [-2, 0], [-2, 3], [2, -2], [2, 2]], pre: 'T', m: 'PP çıkış 8k:8Ω' },
  PU: { n: 'Manyetik (pickup)', pins: TWO, pre: 'MAN', m: 'Stratocaster' },
  OC: { n: 'Optokuplör (vactrol)', pins: [[-3, -1], [-3, 1], [3, -1], [3, 1]], pre: 'OK', m: 'VTL5C3' },
  A: { n: 'LM386 güç amfisi', pins: [[-4, 1], [-4, -1], [4, 0], [-2, -3], [-2, 3], [0, -3], [2, -3]], pre: 'U', m: 'LM386' },
};
/* boş bırakılınca kendiliğinden bağlanan besleme bacakları: [artı, eksi] */
const SUP = { U: [3, 4], A: [3, 4], W: [3, 4], Y: [-1, 4], Z: [2, 3] }, AMPS = 'UAWY';
const MUL = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, R: 1, r: 1, '': 1 };
/* "4k7", "47n", "2.2u", "1M", "0,022u" */
function val(s) {
  s = String(s).trim().replace(',', '.').replace(/[ΩFHV]|ohm/g, '').trim();
  let m = /^(-?\d+)([pnuµμmkKMRr])(\d+)$/.exec(s); if (m) return parseFloat(m[1] + '.' + m[3]) * MUL[m[2]];
  m = /^(-?\d*\.?\d+(?:e-?\d+)?)\s*([pnuµμmkKMRr]?)$/.exec(s); return m ? parseFloat(m[1]) * MUL[m[2]] : NaN;
}
function pins(p) {
  const amp = AMPS.includes(p.k);
  return KIND[p.k].pins.map(([x, y], i) => { if (p.f && (!amp || i < 2)) y = -y; for (let k = 0; k < (p.r | 0); k++) [x, y] = [-y, x]; return [p.x + x + 0, p.y + y + 0]; });
}
const on = (w, x, y) => w[0] === w[2] ? x === w[0] && y >= Math.min(w[1], w[3]) && y <= Math.max(w[1], w[3]) : w[1] === w[3] && y === w[1] && x >= Math.min(w[0], w[2]) && x <= Math.max(w[0], w[2]);
function netlist(sch) {
  const up = {}, find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; }, key = (x, y) => x + ',' + y, add = k => { if (!(k in up)) up[k] = k; return k; }, join = (a, b) => { a = find(add(a)); b = find(add(b)); if (a !== b) up[a] = b; };
  const pts = [], msgs = [], pp = sch.parts.map(pins); add('G');
  pp.forEach(l => l.forEach(([x, y]) => { add(key(x, y)); pts.push([x, y]); }));
  for (const w of sch.wires) { join(key(w[0], w[1]), key(w[2], w[3])); pts.push([w[0], w[1]], [w[2], w[3]]); }
  for (const w of sch.wires) for (const [x, y] of pts) if (on(w, x, y)) join(key(x, y), key(w[0], w[1]));
  sch.parts.forEach((p, i) => { const k = key(...pp[i][0]); if (p.k === 'G') join(k, 'G'); if (p.k === 'N') join(k, 'N:' + p.name); if (p.k === 'V') join(k, 'V:' + val(p.v)); });
  const cnt = {}; pp.forEach((l, i) => { if (sch.parts[i].k !== 'N') l.forEach(q => { const r = find(key(...q)); cnt[r] = (cnt[r] || 0) + 1; }); });
  const id = { [find('G')]: 0 }; let n = 1; const node = k => { const r = find(k); if (!(r in id)) id[r] = n++; return id[r]; };
  const parts = [], seenV = {}; let auto = {}, nI = 0, nO = 0;
  sch.parts.forEach((p, i) => {
    const N = pp[i].map(q => node(key(...q))), nm = p.name || KIND[p.k].n, q = { id: p.id, k: p.k, n: N };
    if (p.k === 'G' || p.k === 'N') return;
    if (KIND[p.k].v) { q.v = val(p.v); if (!isFinite(q.v) || (q.v <= 0 && p.k !== 'V')) { msgs.push({ e: 1, id: p.id, m: `${nm}: "${p.v}" geçerli bir değer değil` }); q.v = val(KIND[p.k].v); } }
    if (p.m) q.m = p.m; if (p.k === 'P' || p.k === 'S' || p.k === 'SD') { q.t = +p.t; q.taper = p.taper; }
    if (p.k === 'V') { if (N[0] === 0) msgs.push({ e: 1, id: p.id, m: `Besleme (${p.v} V) doğrudan şaseye bağlı, kısa devre` }); if (seenV[q.v]) return; seenV[q.v] = 1; }
    if (p.k === 'I') { nI++; if (nI > 1) return msgs.push({ id: p.id, m: 'Birden fazla giriş var, ilki kullanılıyor' }); }
    if (p.k === 'O') { nO++; if (nO > 1) return msgs.push({ id: p.id, m: 'Birden fazla çıkış var, ilki kullanılıyor' }); }
    if (p.k === 'B') q.c = p.c ?? 1;
    const S = SUP[p.k], W = p.k === 'W' ? PE.MODELS.W[p.m] : null;
    if (S) { // boş besleme bacakları otomatik bağlanır
      const free = j => cnt[find(key(...pp[i][j]))] === 1 && !sch.wires.some(w => on(w, ...pp[i][j])), rail = v => v ? (auto[v] = auto[v] || n++) : 0;
      if (S[0] >= 0 && free(S[0])) { N[S[0]] = rail(W ? W.vs : 9); q.auto = 1; } if (free(S[1])) { N[S[1]] = rail(W && !W.gain ? -W.vs : 0); q.auto = 1; }
    }
    pp[i].forEach((c, j) => { if (S && (S.includes(j) || (p.k === 'A' && j > 4) || (W && W.gain && j === 1))) return; if (cnt[find(key(...c))] === 1 && N[j] !== 0) msgs.push({ id: p.id, m: `${nm}: ${p.k === 'I' || p.k === 'O' ? 'hiçbir yere bağlı değil' : 'bir ucu boşta'}`, at: c }); });
    parts.push(q);
  });
  for (const v in auto) parts.push({ id: 'auto' + v, k: 'V', n: [auto[v]], v: +v });
  if (!nI) msgs.push({ e: 1, m: 'Devrede "Gitar girişi" yok' }); if (!nO) msgs.push({ e: 1, m: 'Devrede "Çıkış" yok' });
  const at = (x, y) => { let k = key(x, y); if (!(k in up)) { const w = sch.wires.find(w => on(w, x, y)); if (!w) return -1; k = key(w[0], w[1]); } return node(k); };
  return { net: { n, parts }, msgs, auto: Object.keys(auto).map(Number), at, ok: !msgs.some(m => m.e) };
}
return { KIND, AMPS, val, pins, netlist, on, ad };
})();
if (typeof module !== 'undefined') module.exports = SCH;
