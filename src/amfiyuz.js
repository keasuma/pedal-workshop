/* ================= Amfi yüzleri =================
   Onaylanan 18 amfi görünümü, hepsi 588 x 288. Normal sesliler (serit: 1) kumaş gövde, renkli panel ve altta kabin şeridi;
   özgün sesliler hoparlörü yüzünde taşır. Kabin şeridi süs değildir: kabini ve seviyesini gerçekten değiştirir. */
const AW = 588, AH = 288, FH = 204, SY = 210, SH = 78;
const V2 = (x, y, r, f, s = 'none', w = 0, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}" ${e}/>`;
const Pt = (d, f, s = 'none', w = 0, e = '') => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" ${e}/>`;
const Rr = (x, y, w, h, r, f, s = 'none', sw = 0, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${s}" stroke-width="${sw}" ${e}/>`;
/* Kumaş dokuları: [zemin, açık iplik, koyu iplik] */
const DOKU = {
  orgu: (i, [a, b, c]) => `<pattern id="${i}" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0H8V8H0Z" fill="${a}"/><path d="M0 2H4M4 6H8" stroke="${b}" stroke-width="2"/><path d="M6 0V4M2 4V8" stroke="${c}" stroke-width="2"/></pattern>`,
  hasir: (i, [a, b, c]) => `<pattern id="${i}" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 0H16V16H0Z" fill="${a}"/><path d="M0 2H7M0 5H7M8 10H15M8 13H15" stroke="${b}" stroke-width="1.6"/><path d="M10 0V7M13 0V7M2 8V15M5 8V15" stroke="${c}" stroke-width="1.6"/></pattern>`,
  petek: (i, [a, b]) => `<pattern id="${i}" width="14" height="24" patternUnits="userSpaceOnUse"><path d="M0 0H14V24H0Z" fill="${a}"/><path d="M7 0V4L0 8V16L7 20V24M7 4L14 8V16L7 20" fill="none" stroke="${b}" stroke-width="1.6"/></pattern>`,
  cizgi: (i, [a, b, c]) => `<pattern id="${i}" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 0H12V12H0Z" fill="${a}"/><path d="M2 0V12M6 0V12" stroke="${c}" stroke-width="1.5"/><path d="M10 0V12" stroke="${b}" stroke-width="1.5"/></pattern>`
};
/* Hoparlör çizimleri */
const HOP = (x, y, r, c, s) => {
  const b = V2(x, y, r, '#0d0d0e', c, 4);
  if (s === 'isin') return b + many(32, i => { const a = i * Math.PI / 16, f = q => `${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; return Pt(`M${f(r * .5)}L${f(r * .86)}`, 'none', c, i % 2 ? 2 : 4, `stroke-linecap="round" stroke-opacity="${i % 2 ? .55 : 1}"`); }) + V2(x, y, r * .34, c) + V2(x, y, r * .16, '#0d0d0e');
  if (s === 'nokta') { let d = ''; for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) if (Math.hypot(i * 15, j * 15) < r - 13) d += V2(x + i * 15, y + j * 15, 4.6, c); return b + d; }
  if (s === 'plak') return b + many(7, i => V2(x, y, r * (.88 - i * .09), 'none', c, i % 2 ? 1.5 : 3, `stroke-opacity="${(.95 - i * .08).toFixed(2)}"`)) + V2(x, y, r * .2, c) + V2(x, y, r * .08, '#0d0d0e');
  if (s === 'alti') { const p = (q, f, k, w, e) => Pt('M' + Array.from({ length: 6 }, (_, i) => `${(x + q * Math.cos(i * Math.PI / 3)).toFixed(1)} ${(y + q * Math.sin(i * Math.PI / 3)).toFixed(1)}`).join('L') + 'Z', f, k, w, e); return p(r, '#0d0d0e', c, 4) + p(r * .68, 'none', c, 3, 'stroke-opacity=".5"') + p(r * .32, c, 'none', 0); }
  return b + V2(x, y, r * .76, 'none', c, 2.5, 'stroke-opacity=".45"') + V2(x, y, r * .56, 'none', c, 2.5, 'stroke-opacity=".45"') + V2(x, y, r * .3, c);
};
/* d: doku ve renkleri, c: ana renk, t: ad rengi, i: panel yazısı, k: düğme, s: ad puntosu, n: ad kutusu [x, y, en, boy, sola yaslı, tek satır],
   ks: düğme yerleri [x, y, çap], al: düğme sayısı değişirse kullanılacak satır [x0, x1, y, çap], g: sürükleme işareti, f: aç/kapat düğmesi, yuz: üstteki çizim */
const S1 = (d, dc, c, t, i, k, s, xs, al, p) => ({ serit: 1, d, dc, c, t, i, k, s, n: [54, 6, 480, 82, 0, 1], ks: xs.map(x => [x, 142, 84]), al: [...al, 142, 84], g: [6, 8], f: [538, 8], yuz: c => Pt(p, c) });
const YUZ = {
  'Tweed Combo': S1('orgu', ['#2a1c12', '#4c3623', '#3a2919'], '#d6ab57', '#fbe6b8', '#2b1a08', 'krema', 66, [214, 374], [140, 448], 'M112 204L140 94H448L476 204Z'),
  'Class A Combo': S1('orgu', ['#10201a', '#24463a', '#1a342b'], '#8fc3a5', '#f1e6c8', '#0d2a20', 'kama', 54, [90, 226, 362, 498], [16, 572], 'M3 94H585V204H3Z'),
  'Twin Clean': S1('orgu', ['#121b22', '#273945', '#1c2a34'], '#a9cbd9', '#e4f3f9', '#10232d', 'kama', 56, [82, 188, 294, 400, 506], [32, 556], 'M22 182V116L44 94H544L566 116V182L544 204H44Z'),
  'Jazz Amp': S1('hasir', ['#1d1f21', '#43474b', '#34383b'], '#cfd2d3', '#f4f5f5', '#1b1e20', 'yaprak', 66, [102, 230, 358, 486], [38, 550], 'M26 204V118Q26 94 50 94H538Q562 94 562 118V204Z'),
  'Acoustic Amp': S1('orgu', ['#2a1c12', '#4c3623', '#3a2919'], '#e6d9bf', '#f4ead6', '#4a2b16', 'krema', 52, [110, 232, 356, 478], [34, 554], 'M22 204V94Q294 74 566 94V204Z'),
  'Clean Tube Amp': S1('cizgi', ['#12272a', '#3b6a6c', '#1f3d41'], '#93d3cb', '#e6fbf6', '#0b2629', 'kubbe', 50, [106, 232, 356, 482], [50, 538], 'M76 92H512A53 53 0 0 1 512 198H76A53 53 0 0 1 76 92Z'),
  'EL84 Tube Amp': S1('orgu', ['#24180f', '#453020', '#342317'], '#d8a566', '#fff2d2', '#24180f', 'yaprak', 54, [294], [210, 378], 'M3 204V160H150Q190 160 206 128Q232 88 294 88Q356 88 382 128Q398 160 438 160H585V204Z'),
  'TDA2030A Power Amp': S1('petek', ['#0f1826', '#2a3d58'], '#ffd44f', '#ffd44f', '#141d2b', 'kama', 40, [294], [204, 384], 'M196 204L166 94H422L392 204Z'),
  'Bass Amp': S1('hasir', ['#18222d', '#364a60', '#2a3a4c'], '#ffe3a8', '#ffe3a8', '#1d2a39', 'kama', 58, [134, 294, 454], [48, 540], 'M40 204V94H548V204Z'),
  'High Gain Head': { d: 'orgu', dc: ['#1b1a1a', '#3b3836', '#2c2a29'], c: '#c98a5e', t: '#f7e7d8', i: '#1d0f06', k: 'kama', s: 48, n: [56, 6, 476, 66], ks: [74, 184, 294, 404, 514].map(x => [x, 118, 84]), al: [16, 572, 118, 84], g: [6, 16], f: [538, 16], yuz: c => Pt('M3 74H585V178H3Z', c) + many(4, i => HOP(87 + i * 138, 231, 46, c)) },
  'British Head': { d: 'hasir', dc: ['#1e211d', '#3d4338', '#32372e'], c: '#e0bd6c', t: '#f6e6bd', i: '#1c1405', k: 'yaprak', s: 46, n: [172, 16, 244, 142], ks: [74, 184, 294, 404, 514].map(x => [x, 221, 86]), al: [16, 572, 221, 86], g: [2, 2], f: [542, 2], yuz: c => Pt('M3 285V170H585V285Z', c) + HOP(92, 87, 70, c) + HOP(496, 87, 70, c) },
  'Modern Metal Head': { d: 'petek', dc: ['#111315', '#363b41'], c: '#b7d94f', t: '#dcff7a', i: '#12160a', k: 'alti', s: 44, n: [56, 14, 366, 114], ks: [64, 143, 222, 301, 380].map(x => [x, 195, 72]), al: [26, 418, 195, 72], g: [6, 8], f: [420, 8], yuz: c => Pt('M20 268V158L42 136H402L424 158V246L402 268Z', c) + HOP(506, 78, 66, c, 'alti') + HOP(506, 210, 66, c, 'alti') },
  'LM386 Mini Amp': { d: 'orgu', dc: ['#2b130b', '#52271a', '#3e1b11'], c: '#efe0bd', t: '#7b2c10', i: '#7b2c10', k: 'krema', s: 40, pn: 1, n: [60, 14, 246, 96, 1], ks: [[92, 196, 108], [226, 196, 108]], al: [14, 304, 196, 108], g: [8, 40], f: [542, 2], yuz: c => Pt('M3 3H312V285H3Z', c) + HOP(449, 144, 118, c, 'nokta') },
  '12AX7 Preamp': { d: 'orgu', dc: ['#230c0b', '#4a1f1a', '#351412'], c: '#f3cf87', t: '#3a120e', i: '#3a120e', k: 'yaprak', s: 42, pn: 1, n: [176, 8, 236, 106], ks: [[126, 53, 86], [462, 53, 86]], g: [8, 36], f: [538, 36], win: 1, yuz: c => Pt('M3 3H585V118H3Z', c) + HOP(118, 202, 72, c, 'isin') + HOP(470, 202, 72, c, 'isin') + Rr(222, 132, 144, 140, 12, '#130605', c, 3) },
  'Hot Rod Lead': { d: 'orgu', dc: ['#250808', '#511512', '#390e0d'], c: '#ff8a6b', t: '#fff1dc', i: '#2a0a06', k: 'kama', s: 54, n: [276, 14, 252, 112, 1], ks: [330, 422, 514].map(x => [x, 196, 90]), al: [280, 564, 196, 90], g: [116, 122], f: [536, 6], yuz: c => Rr(276, 136, 292, 132, 10, c) + [[72, 78], [204, 78], [72, 210], [204, 210]].map(([x, y]) => HOP(x, y, 60, c, 'plak')).join('') },
  'Rectifier Head': { d: 'petek', dc: ['#131416', '#3f444b'], c: '#c9d0d8', t: '#f2f4f6', i: '#14171a', k: 'alti', s: 60, pg: 1, n: [172, 134, 244, 140], ks: [94, 194, 294, 394, 494].map(x => [x, 62, 86]), al: [48, 540, 62, 86], g: [2, 8], f: [542, 8], yuz: c => Pt('M3 3H585V92L557 120H31L3 92Z', c) + HOP(94, 204, 70, c, 'nokta') + HOP(494, 204, 70, c, 'nokta') },
  'Doom Stack': { d: 'petek', dc: ['#170f1e', '#3c2850'], c: '#c99cf0', t: '#f0dcff', i: '#1d1028', k: 'alti', s: 46, n: [330, 12, 200, 112, 1], ks: [[448, 196, 108]], al: [336, 560, 196, 108], g: [2, 2], f: [538, 8], yuz: c => HOP(134, 144, 176, c, 'plak') + Rr(330, 132, 236, 134, 10, c) },
  'Stereo Amp': { d: 'orgu', dc: ['#2a1206', '#57280f', '#401c0a'], c: '#ff9a4a', t: '#ffe3c8', i: '#2a1206', k: 'kama', s: 46, n: [56, 208, 476, 68], ks: [[247, 103, 84], [341, 103, 84]], al: [204, 384, 103, 84], g: [4, 222], f: [540, 222], yuz: c => HOP(98, 108, 84, c, 'isin') + HOP(490, 108, 84, c, 'isin') + Rr(192, 48, 204, 120, 60, c) }
};
/* Eski sürümlerdeki gövde renkleri: rengi elle değiştirilmemiş amfi yeni rengini alır */
const ESKI = { 'High Gain Head': '#2e2b31', 'Clean Tube Amp': '#1f4f55', 'Bass Amp': '#33465c', 'British Head': '#e3bf72', 'Modern Metal Head': '#3b3f45', 'LM386 Mini Amp': '#efe4c8', '12AX7 Preamp': '#4b1c18', 'Tweed Combo': '#d6ab57', 'Class A Combo': '#214a3b', 'Twin Clean': '#a9cad9', 'Hot Rod Lead': '#b3261e', 'Jazz Amp': '#cfd2d3', 'Rectifier Head': '#2c3036', 'Doom Stack': '#4b2a5e', 'Acoustic Amp': '#ece5d5', 'Stereo Amp': '#e2712a' };
for (const c of [...LIB.CIR, ...LIB.DIG]) if (YUZ[c[0]]) { ESKI[c[0]] ||= c[1]; c[1] = LOOKS[c[0]][3] = YUZ[c[0]].c; }
Object.assign(KNOBS, { kama: 'Kama', yaprak: 'Yaprak', alti: 'Altıgen', kubbe: 'Kubbe', krema: 'Fildişi' });
const IBRE = { // 100 x 100 alan
  kama: '<circle cx="50" cy="50" r="24" fill="#161616"/><path d="M44 16H56L64 78Q50 88 36 78Z" fill="#2a2a2b" stroke="#0b0b0b" stroke-width="1.5"/><path d="M50 18V42" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
  yaprak: '<circle cx="50" cy="50" r="26" fill="#23180c"/><path d="M50 13C57 27 62 38 62 52C62 66 57 74 50 80C43 74 38 66 38 52C38 38 43 27 50 13Z" fill="#3a2a17" stroke="#120b04" stroke-width="1.5"/><path d="M50 19V46" stroke="#ffe9b8" stroke-width="4" stroke-linecap="round"/>',
  alti: '<path d="M50 20L76 35V65L50 80L24 65V35Z" fill="#141619"/><path d="M50 27L70 38.5V61.5L50 73L30 61.5V38.5Z" fill="#2b2f34"/><path d="M50 22V48" stroke="#fff" stroke-width="5"/>',
  kubbe: '<circle cx="50" cy="50" r="29" fill="#123236"/><circle cx="50" cy="50" r="19" fill="#f2f7f4"/><path d="M50 23V36" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
  krema: '<circle cx="50" cy="50" r="28" fill="#5a2412"/><circle cx="50" cy="50" r="24" fill="#f8efd8"/><path d="M50 29V46" stroke="#5a2412" stroke-width="5" stroke-linecap="round"/>'
};
const SAYI = [0, 2, 4, 6, 8, 10].map((n, i) => { const a = (-135 + i * 54) * Math.PI / 180; return `<text x="${(50 + 43 * Math.sin(a)).toFixed(1)}" y="${(55 - 43 * Math.cos(a)).toFixed(1)}" text-anchor="middle" fill="currentColor">${n}</text>`; }).join('');
/* sayi: çevresine 0-10 yazılır; yalnız büyük amfi düğmelerinde okunur */
const ibreSvg = (t, k, sayi) => `<svg viewBox="${sayi ? '0 0 100 100' : '14 14 72 72'}" class="ib" aria-hidden="true">${sayi ? SAYI : ''}<g transform="rotate(${(-135 + 270 * t).toFixed(1)} 50 50)">${IBRE[k]}</g></svg>`;
/* n düğme için yerler; sığmıyorsa null döner ve eski amfi gövdesi kullanılır */
function yuzYer(d, n) { if (n === d.ks.length) return d.ks; if (!n) return []; if (!d.al) return null; const [a, b, y, s] = d.al, w = (b - a) / n; return w < 58 ? null : Array.from({ length: n }, (_, i) => [a + w * (i + .5), y, Math.min(s, w)]); }
/* Renk elle değiştirilmişse kumaş, ad ve panel yazısı yeni renge uyar */
function yuzRenk(d, c) {
  if (c === d.c) return d; const dc = [.9, .72, .82].map(k => mix(c, '#0e0f11', k)), i = contrast('#14161a', c) >= contrast('#ffffff', c) ? '#14161a' : '#ffffff'; let t = c;
  for (let k = .2; contrast(t, dc[1]) < 5 && k <= 1; k += .2) t = mix(c, '#ffffff', k); return { ...d, c, dc, i, t: d.pn ? i : t };
}
const TEK = new Set([1, 2, 4]), DORT = new Set([0, 6]);
/* Kabin şeridinin arkasındaki ayar: dijital amfide ilk kabin bloğu, devrede p.cab */
const KSIRA = [-1, 0, 1, 2, 4, 5, 6, 7, 8, 9];
function kabin(p) {
  if (p.kind === 'circuit') return { t: p.cab ? p.cab.t : -1, lv: p.cab ? p.cab.lv : 0, set: t => { p.cab = { t, lv: p.cab ? p.cab.lv : 0 }; }, vol: v => { p.cab = { t: p.cab ? p.cab.t : -1, lv: v }; } };
  const b = p.blocks?.find(b => b.type === 'cab'); return b ? { b, t: b.on === false ? -1 : b.o.type | 0, lv: b.p.level, set: t => { b.on = t >= 0; if (t >= 0) b.o.type = t; }, vol: v => { b.p.level = v; } } : null;
}
/* Şeritte yazan kabin adları, sıra BLOCKS.cab.o.type ile aynı */
const KABAD = ['4x12 Closed', '1x12 Open', '1x8 Small', 'My IR', '1x12 Tweed', '2x12 Open', '4x12 Oversize', '2x15 Closed', '2x12 Chime', 'Acoustic Body'], kabAd = t => t < 0 ? 'No Cabinet' : KABAD[t];
/* Şeritteki Seviye düğmesi; pedal düğmeleri gibi çevrilir ve MIDI ile yönetilir */
function kabCtl(p) {
  if (!YUZ[p.tpl]?.serit) return []; const k = kabin(p); if (!k || k.b?.pin.includes('level')) return []; const D = { ...BLOCKS.cab.p.level, min: -18, max: 18 };
  return [{ k: '~kabin', n: 'Level', get: () => clamp(PE.norm(D, kabin(p).lv), 0, 1), set: v => kabin(p).vol(PE.denorm(D, v)), txt: () => fmt(D, kabin(p).lv), def: .5 }];
}
function kabGec(p, d) { const k = kabin(p), l = k.b && (k.b.irk || k.b.irk2) ? [...KSIRA, 3] : KSIRA, i = Math.max(0, l.indexOf(k.t)); k.set(l[(i + d + l.length) % l.length]); }
let yn = 0;
/* Yüzün gövdesi. ctl: düğmeler [{ k }]; mini: Pedal ekle penceresindeki küçük resim */
function yuzHtml(p, d0, ctl, l, mini) {
  if (d0.ens) return ensHtml(p, d0, ctl, l, mini);
  const d = yuzRenk(d0, p.color), id = 'yz' + (++yn), c = d.c, ks = yuzYer(d, ctl.length), k = d.serit && kabin(p), fs = d.s * (l.look ? FACE[l.use][1] / FACE[LOOKS[p.tpl][0]][1] : 1), tg = mini ? 'em' : 'h3';
  const cer = `fill="none" stroke="${c}" stroke-width="3"`, t = k ? k.t : -1, koni2 = (x, y, r) => V2(x, y, r, '#0c0c0d', c, 3) + V2(x, y, r * .36, c);
  const svg = d.serit ? `<path d="M12 0H576Q588 0 588 12V198Q588 204 582 204H6Q0 204 0 198V12Q0 0 12 0Z" fill="url(#${id})"/>${d.yuz(c)}<path d="M12 1.5H576Q586.5 1.5 586.5 12V197Q586.5 202.5 581 202.5H7Q1.5 202.5 1.5 197V12Q1.5 1.5 12 1.5Z" ${cer}/><g transform="translate(0 ${SY})">${Rr(0, 0, AW, SH, 10, `url(#${id})`)}${Rr(0, 0, AW, SH, 10, '#000', 'none', 0, 'fill-opacity=".35"')}<rect x="1.5" y="1.5" width="${AW - 3}" height="${SH - 3}" rx="9" ${cer}/><g transform="translate(14 0)">${t < 0 ? V2(42, 39, 26, 'none', c, 3, 'stroke-dasharray="7 6" stroke-opacity=".7"') : DORT.has(t) ? [[24, 21], [60, 21], [24, 57], [60, 57]].map(([x, y]) => koni2(x, y, 14)).join('') : TEK.has(t) || t === 3 ? koni2(42, 39, t === 2 ? 20 : 28) : t === 9 ? Rr(12, 11, 60, 56, 22, '#0c0c0d', c, 3) + V2(42, 39, 13, c) : koni2(26, 39, 21) + koni2(74, 39, 21)}</g></g>`
    : `<clipPath id="${id}c"><rect width="${AW}" height="${AH}" rx="10"/></clipPath><g clip-path="url(#${id}c)"><path d="M0 0H588V288H0Z" fill="url(#${id})"/>${d.yuz(c)}</g><rect x="1.5" y="1.5" width="${AW - 3}" height="${AH - 3}" rx="8.5" ${cer}/>`;
  const px = ([x, y, s]) => `left:${(x - s / 2).toFixed(1)}px;top:${(y - s / 2).toFixed(1)}px;--s:${s.toFixed(1)}px`, ok = (q, a, n) => mini ? `<span class="kbk">${ibOk(q)}</span>` : `<button class="kbk" data-kab="${n}" aria-label="${a}" title="${a}">${ibOk(q)}</button>`, [nx, ny, nw, nh, sol, tek] = d.n;
  const knob = (q, i) => mini ? `<div class="knob" style="${px(ks[i])}">${ibreSvg(q.t, d.k, 1)}<span>${esc(q.n)}</span></div>` : `<div class="knob" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" data-k="${esc(q.k)}" style="${px(ks[i])}"></div>`;
  const lv = kabCtl(p)[0];
  return `<svg class="yz" viewBox="0 0 ${AW} ${AH}" aria-hidden="true"><defs>${DOKU[d.d](id, d.dc)}</defs>${svg}<g fill="${d.pg || d.pn ? d.i : d.t}" transform="translate(${d.g[0] + 14} ${d.g[1] + 10})">${[4, 12].flatMap(x => [4, 12, 20].map(y => `<circle cx="${x}" cy="${y}" r="2.4"/>`)).join('')}</g></svg>${d.win ? winSvg(p) : ''}<div class="kn" style="color:${d.i}">${ctl.map(knob).join('')}</div>`
    + `<${tg} lang="${dil(p)}" class="${tek ? 'tek' : ''} ${sol ? 'sol' : ''}" style='left:${nx}px;top:${ny}px;width:${nw}px;height:${nh}px;color:${d.t};${faceCss(l.use).replace(/font-size:[^;]+/, `font-size:${fs.toFixed(1)}px`)}'><span>${esc(p.name)}</span></${tg}>`
    + (k ? `<div class="kbs" style="color:${d.t}">${ok('M11 3L4 10L11 17', 'Önceki kabin', -1)}<span class="kba">${esc(kabAd(t))}</span>${ok('M3 3L10 10L3 17', 'Sonraki kabin', 1)}</div>${lv || mini ? `<div class="kbl" style="color:${d.t};--c2:${c}"><span>Level</span>${mini ? `<div class="knob">${ibreSvg(.5, d.k)}</div>` : `<div class="knob sv" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" data-k="~kabin"></div>`}</div>` : ''}` : '')
    + `<span class="led" style="left:${d.f[0] + 15}px;top:${d.f[1] + 15}px"></span>`;
}
const ibOk = q => `<svg width="14" height="20" viewBox="0 0 14 20" aria-hidden="true"><path d="${q}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
/* Bu pedal yeni yüzle mi çizilecek? */
const yuzOf = (p, n) => { const d = YUZ[p.tpl] || ENS[p.tpl]; return d && !p.look?.g && yuzYer(d, n ?? ctls(p).length) ? d : null; };
/* Pedal ekle penceresindeki küçük resim, amfinin kendisidir */
const MINI = {}; function yuzMini(name) {
  if (MINI[name]) return MINI[name]; const i = LIB.CIR.findIndex(c => c[0] === name), p = i >= 0 ? LIB.circuit(i) : LIB.digital(LIB.DIG.findIndex(c => c[0] === name)); p.tpl = name; const c = ctls(p).map(c => ({ n: dugmeAd(c.n), t: c.get() }));
  const e = ENS[name], w = e ? e.w : AW, h = e ? 244 : AH;
  return MINI[name] = `<svg class="mini ${e ? 'mens' : ''}" viewBox="0 0 ${w} ${h}"><foreignObject width="${w}" height="${h}"><div class="yuz ${e ? 'ens' : ''} on" style="--w:${w}px" xmlns="http://www.w3.org/1999/xhtml">${yuzHtml(p, e || YUZ[name], c, lookOf(p), 1)}</div></foreignObject></svg>`;
}
/* Devredeki BÜYÜK harfli düğme adı amfi yüzünde "Kazanç" gibi yazılır; kullanıcının Türkçe adına dokunulmaz */
const dugmeAd = n => n.length > 1 && n === n.toUpperCase() && /^[A-Z -]+$/.test(n) ? n[0] + n.slice(1).toLowerCase() : n;
/* Görünüm penceresindeki ön izleme: düğmeler dönmez */
const yuzOn = p => { const c = ctls(p), F = faceOf(p, '', c); return `<article class="ped ${F.l.g} on" style="${F.style}">${F.body.replace(/<div class="knob[^>]*data-k="([^"]*)"([^>]*)><\/div>/g, (_, k, s) => { const q = k === '~kabin' ? kabCtl(p)[0] : c.find(c => c.k === k); return `<div class="knob ${k === '~kabin' ? 'sv' : ''}"${s}>${knobSvg(q.get(), F.l.k, k !== '~kabin')}${k === '~kabin' ? '' : `<span>${esc(dugmeAd(q.n))}</span>`}</div>`; }).replace(/<button/g, '<button disabled')}<span class="foot"></span></article>`; };
