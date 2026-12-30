/* Hazır devreler ve dijital efektler */
const LIB = (() => {
'use strict';
function mk(fn) {
  const s = { parts: [], wires: [] }, c = {};
  const p = (k, x, y, o = {}) => { const K = SCH.KIND[k]; let name = o.name; if (!name && K.pre && !'IO'.includes(k)) { const q = K.pre; c[q] = (c[q] || 0) + 1; name = q + c[q]; } const a = { id: 'p' + s.parts.length, k, x, y, r: 0, f: 0, ...(K.v ? { v: K.v } : {}), ...(K.m ? { m: K.m } : {}), ...(['P', 'S', 'SD'].includes(k) ? { t: 0.5 } : {}), ...o }; if (name) a.name = name; s.parts.push(a); };
  const w = str => { const q = str.trim().split(/\s+/).map(z => z.split(',').map(Number)); for (let i = 1; i < q.length; i++) s.wires.push([...q[i - 1], ...q[i]]); };
  const H = (k, x, y, v, o) => p(k, x, y, { [['D', 'H', 'B', 'PU', 'X'].includes(k) ? 'm' : 'v']: v, ...o }), X = (k, x, y, v, o) => H(k, x, y, v, { r: 1, ...o }), G = (x, y) => p('G', x, y), V = (x, y, v = '9') => p('V', x, y, { v }), N = (x, y, name = 'Vb') => p('N', x, y, { name });
  const vol = (x, y, v, name, t, o) => { p('P', x, y, { r: 3, f: 1, v, name, t, ...o }); G(x, y + 2); }; // üst uç sinyal, sağ uç orta bacak
  const bias = (x, y) => { V(x, y); X('R', x, y + 2, '10k'); X('R', x, y + 6, '10k'); G(x, y + 8); X('C', x + 3, y + 6, '47u'); G(x + 3, y + 8); w(`${x},${y + 4} ${x + 3},${y + 4} ${x + 5},${y + 4}`); N(x + 5, y + 4); };
  const inp = (c, r) => { p('I', 2, 10); w('2,10 3,10'); H('C', 5, 10, c); w('7,10 8,10 11,10'); X('R', 8, 12, r); N(8, 14); };
  fn({ p, w, H, X, G, V, N, vol, bias, inp }); return s;
}
const boost = mk(({ p, w, H, X, G, vol, bias, inp }) => {
  inp('22n', '1M'); p('U', 14, 11, { f: 1, m: 'TL072' });
  w('11,12 11,17 12,17'); p('P', 14, 17, { v: '100k', name: 'KAZANÇ', t: 0.75, taper: 'log' }); w('14,15 16,15 16,17 17,17 17,11'); w('11,17 8,17'); X('R', 8, 19, '4k7'); X('C', 8, 23, '1u'); G(8, 25);
  w('17,11 19,11'); H('C', 21, 11, '1u'); w('23,11 25,11'); vol(25, 13, '100k', 'SES', 0.88, { taper: 'log' }); w('27,13 29,13'); p('O', 29, 13); bias(21, 18);
});
const ts = mk(({ p, w, H, X, G, N, vol, bias, inp }) => {
  inp('1u', '510k'); p('U', 14, 11, { f: 1, m: 'JRC4558' }); w('17,11 21,11 22,11 '); w('11,12 11,17 12,17');
  H('R', 14, 17, '51k'); p('P', 18, 17, { v: '500k', name: 'DRIVE', t: 0.6, taper: 'log' }); w('18,15 20,15 20,17 21,17 21,11');
  w('11,17 11,21 14,21'); H('D', 16, 21, '1N4148'); w('18,21 21,21 21,17'); w('11,21 11,24 14,24'); H('D', 16, 24, '1N4148', { r: 2 }); w('18,24 21,24 21,21'); w('11,24 11,27 14,27'); H('C', 16, 27, '51p'); w('18,27 21,27 21,24');
  w('11,17 8,17'); X('R', 8, 19, '4k7'); X('C', 8, 23, '47n'); G(8, 25);
  H('R', 24, 11, '1k'); w('26,11 27,11 30,11 31,11'); X('C', 27, 13, '220n'); G(27, 15); X('R', 30, 9, '10k'); N(30, 7);
  p('U', 34, 12, { f: 1, m: 'JRC4558' }); w('31,13 31,17 32,17'); H('R', 34, 17, '1k'); w('36,17 37,17 37,12'); w('31,17 31,21'); p('P', 29, 21, { f: 1, v: '20k', name: 'TON', t: 0.5 }); w('26,11 26,21 27,21'); X('R', 29, 25, '220'); X('C', 29, 29, '220n'); G(29, 31);
  w('37,12 38,12'); H('C', 40, 12, '1u'); w('42,12 43,12'); vol(43, 14, '100k', 'SES', 0.88, { taper: 'log' }); w('45,14 47,14'); p('O', 47, 14); bias(40, 20);
});
const rat = mk(({ p, w, H, X, G, V, vol, bias, inp }) => {
  inp('22n', '1M'); p('U', 14, 11, { f: 1, m: 'LM308' }); w('11,12 11,17 12,17'); p('P', 14, 17, { v: '150k', name: 'DISTORTION', t: 0.65, taper: 'log' }); w('14,15 16,15 16,17 17,17 17,11'); w('11,17 11,20 12,20'); H('C', 14, 20, '100p'); w('16,20 17,20 17,17');
  w('11,17 7,17 3,17'); X('R', 7, 19, '560'); X('C', 7, 23, '4u7'); G(7, 25); X('R', 3, 19, '47'); X('C', 3, 23, '2u2'); G(3, 25);
  w('17,11 18,11'); H('C', 20, 11, '4u7'); H('R', 24, 11, '1k'); w('26,11 27,11 31,11 33,11'); X('D', 27, 13, '1N4148'); G(27, 15); H('D', 31, 13, '1N4148', { r: 3 }); G(31, 15);
  p('P', 35, 11, { v: '100k', name: 'FİLTRE', t: 0.35, taper: 'log' }); w('35,9 37,9 37,11'); w('37,11 38,11 39,11'); X('C', 38, 13, '3n3'); G(38, 15); H('C', 41, 11, '22n'); w('43,11 44,11'); X('R', 43, 13, '1M'); G(43, 15);
  p('J', 46, 11, { m: '2N5458' }); V(47, 9); X('R', 47, 15, '10k'); G(47, 17); w('47,13 51,13'); H('C', 53, 13, '1u'); w('55,13 57,13'); vol(57, 15, '100k', 'SES', 0.88, { taper: 'log' }); w('59,15 61,15'); p('O', 61, 15); bias(24, 19);
});
const dist = mk(({ p, w, H, X, G, vol, bias, inp }) => {
  inp('10n', '1M'); p('U', 14, 11, { f: 1, m: 'LM741' }); w('11,12 11,17 12,17'); H('R', 14, 17, '1M'); w('16,17 17,17 17,11'); X('R', 11, 19, '4k7'); p('P', 11, 23, { r: 1, v: '500k', name: 'DISTORTION', t: 0.75, taper: 'ters' }); w('13,23 13,21 11,21'); X('C', 11, 27, '47n'); G(11, 29);
  w('17,11 18,11'); H('C', 20, 11, '1u'); H('R', 24, 11, '10k'); w('26,11 28,11 32,11 36,11 41,11'); X('D', 28, 13, '1N34A'); G(28, 15); H('D', 32, 13, '1N34A', { r: 3 }); G(32, 15); X('C', 36, 13, '1n'); G(36, 15); vol(41, 13, '100k', 'SES', 0.8, { taper: 'log' }); w('43,13 45,13'); p('O', 45, 13); bias(22, 19);
});
const fuzz = mk(({ p, w, H, X, G, V, vol }) => {
  p('I', -1, 16); w('-1,16 0,16'); H('C', 2, 16, '2u2'); w('4,16 5,16 6,16'); p('Q', 8, 16, { m: 'BC108' }); G(9, 18); V(9, 8); X('R', 9, 10, '33k'); w('9,12 9,14'); w('9,13 15,13'); p('Q', 17, 13, { m: 'BC108' });
  X('R', 18, 9, '8k2'); X('R', 18, 5, '470'); V(18, 3); w('18,7 20,7'); H('C', 22, 7, '10n'); w('24,7 26,7'); vol(26, 9, '500k', 'SES', 0.9, { taper: 'log' }); w('28,9 30,9'); p('O', 30, 9);
  vol(18, 17, '1k', 'FUZZ', 0.9); w('20,17 21,17'); X('C', 21, 19, '22u'); G(21, 21); w('5,16 5,22 7,22'); H('R', 9, 22, '100k'); w('11,22 16,22 16,15 18,15');
});
const muff = mk(({ p, w, H, X, G, V, vol }) => {
  const st = (x, clip, re) => {
    p('Q', x, 12, { m: '2N5088' }); w(`${x - 3},12 ${x - 2},12`); X('R', x - 3, 14, '100k'); G(x - 3, 16); X('R', x + 1, 16, re); G(x + 1, 18); H('R', x - 1, 9, '470k'); w(`${x - 3},12 ${x - 3},9`);
    X('R', x + 1, -2, '10k'); V(x + 1, -4); w(`${x + 1},0 ${x + 1},10`);
    if (clip) { X('C', x - 3, 6, '1u'); w(`${x - 3},9 ${x - 3},8`); w(`${x - 3},4 ${x - 3},1`); H('D', x - 1, 3, '1N4148'); H('D', x - 1, 1, '1N4148', { r: 2 }); }
  };
  p('I', 2, 12); w('2,12 3,12'); H('C', 5, 12, '1u'); H('R', 9, 12, '39k'); w('11,12 12,12'); st(15, 0, '100'); w('16,10 18,10'); H('C', 20, 10, '1u'); w('22,10 23,10'); vol(23, 12, '100k', 'SUSTAIN', 0.7); w('25,12 26,12'); H('C', 28, 12, '1u'); H('R', 32, 12, '10k'); w('34,12 35,12'); st(38, 1, '100');
  w('39,10 41,10'); H('C', 43, 10, '1u'); w('45,10 46,10 46,12'); H('R', 48, 12, '10k'); w('50,12 51,12'); st(54, 1, '100'); w('55,10 57,10'); H('C', 59, 10, '1u'); w('61,10 62,10 63,10'); H('R', 65, 10, '39k'); X('C', 67, 12, '10n'); G(67, 14);
  w('62,10 62,17 63,17'); H('C', 65, 17, '3n9'); X('R', 67, 19, '22k'); G(67, 21); w('67,10 74,10'); p('P', 74, 12, { r: 1, v: '100k', name: 'TON', t: 0.5 }); w('74,14 74,17 67,17'); w('76,12 77,12'); H('C', 79, 12, '100n'); w('81,12 82,12'); st(85, 0, '2k2'); w('86,10 88,10'); H('C', 90, 10, '100n'); w('92,10 95,10'); vol(95, 12, '100k', 'SES', 0.85, { taper: 'log' }); w('97,12 99,12'); p('O', 99, 12);
});
const lm = mk(({ p, w, H, X, G, V, vol }) => {
  p('I', 2, 12); w('2,12 3,12'); H('C', 5, 12, '47n'); w('7,12 9,12'); vol(9, 14, '100k', 'SES', 0.75, { taper: 'log' }); w('11,14 13,14'); p('A', 17, 13); w('13,12 13,10 11,10'); G(11, 10); X('B', 9, 6, '9V alkalin'); G(9, 8); w('9,4 15,4 15,10'); G(15, 16);
  w('17,10 17,4'); H('C', 19, 4, '10u'); p('P', 23, 4, { v: '5k', name: 'KAZANÇ', t: 0.5 }); w('23,2 21,2 21,4'); w('25,4 25,8 19,8 19,10');
  w('21,13 22,13 23,13'); w('22,13 22,15'); X('R', 22, 17, '10'); X('C', 22, 21, '47n'); G(22, 23); H('C', 25, 13, '220u'); w('27,13 29,13 31,13'); X('H', 29, 15, '2" küçük 8Ω'); G(29, 17); p('O', 31, 13);
});
const treble = mk(({ p, w, H, X, G, V }) => {
  p('I', 2, 12); w('2,12 3,12'); H('C', 5, 12, '5n'); w('7,12 9,12 11,12'); p('Q', 13, 12, { m: 'AC128' }); V(9, 6, '-9'); X('R', 9, 8, '470k'); w('9,10 9,12'); X('R', 9, 14, '68k'); G(9, 16); V(14, 4, '-9'); p('P', 14, 6, { r: 1, v: '10k', name: 'BOOST', t: 0.9 }); w('14,8 14,10');
  X('R', 14, 16, '3k9'); G(14, 18); w('14,14 17,14'); X('C', 17, 16, '47u'); G(17, 18); w('16,6 17,6'); H('C', 19, 6, '10n'); w('21,6 23,6 25,6'); X('R', 23, 8, '1M'); G(23, 10); p('O', 25, 6);
});
const tube = mk(({ p, w, H, X, G, V, vol }) => {
  p('I', 2, 12); w('2,12 4,12 5,12'); X('R', 4, 14, '1M'); G(4, 16); H('R', 7, 12, '68k'); p('T', 11, 12); X('R', 12, 16, '1k5'); G(12, 18); w('12,14 15,14'); X('C', 15, 16, '1u'); G(15, 18); V(12, 4, '250'); X('R', 12, 6, '100k'); w('12,8 12,10'); w('12,9 16,9'); H('C', 18, 9, '22n'); w('20,9 22,9'); vol(22, 11, '500k', 'KAZANÇ', 0.6, { taper: 'log' });
  w('24,11 26,11'); p('T', 28, 11); X('R', 29, 15, '1k5'); G(29, 17); w('29,13 32,13'); X('C', 32, 15, '1u'); G(32, 17); V(29, 3, '250'); X('R', 29, 5, '100k'); w('29,7 29,9'); w('29,8 33,8'); H('C', 35, 8, '22n'); H('R', 39, 8, '220k'); w('41,8 43,8'); vol(43, 10, '22k', 'SES', 0.85, { taper: 'log' }); w('45,10 47,10'); p('O', 47, 10);
});
const tda = mk(({ p, w, H, X, G, vol }) => {
  p('I', 0, 10); w('0,10 1,10'); H('C', 3, 10, '1u'); w('5,10 6,10'); vol(6, 12, '50k', 'SES', 0.6, { taper: 'log' }); w('8,12 9,12 9,10 11,10'); p('W', 14, 11, { f: 1, m: 'TDA2030A' }); w('11,12 11,17 12,17'); H('R', 14, 17, '22k'); w('16,17 17,17 17,11'); w('11,17 8,17'); X('R', 8, 19, '1k'); X('C', 8, 23, '22u'); G(8, 25);
  w('17,11 21,11 26,11 29,11'); X('R', 21, 13, '1'); X('C', 21, 17, '220n'); G(21, 19); X('H', 26, 13, '12" gitar 8Ω'); G(26, 15); p('O', 29, 11);
});
const el84 = mk(({ p, w, H, X, G, V, vol }) => {
  p('I', 2, 12); w('2,12 4,12 5,12'); X('R', 4, 14, '1M'); G(4, 16); H('R', 7, 12, '68k'); p('T', 11, 12); X('R', 12, 16, '1k5'); G(12, 18); w('12,14 15,14'); X('C', 15, 16, '22u'); G(15, 18); V(12, 4, '250'); X('R', 12, 6, '100k'); w('12,8 12,10'); w('12,9 16,9'); H('C', 18, 9, '22n'); w('20,9 22,9'); vol(22, 11, '1M', 'SES', 0.7, { taper: 'log' });
  w('24,11 26,11'); H('R', 28, 11, '4k7'); p('K', 32, 11, { m: 'EL84' }); X('R', 33, 15, '150'); G(33, 17); w('33,13 37,13'); X('C', 37, 15, '100u'); G(37, 17); p('X', 36, 5, { m: 'SE çıkış 5k:8Ω' }); V(34, 1, '250'); w('34,1 34,3'); w('33,9 33,7 34,7'); w('35,11 40,11'); V(40, 11, '250'); w('38,3 42,3 45,3'); w('38,7 42,7'); X('H', 42, 5, '12" gitar 8Ω'); G(42, 7); p('O', 45, 3);
});
const cmos = mk(({ p, w, H, X, G, vol }) => {
  p('I', 2, 10); w('2,10 3,10'); H('C', 5, 10, '100n'); H('R', 9, 10, '100k'); w('11,10 12,10 13,10'); p('Z', 16, 10); w('12,10 12,15 14,15'); p('P', 16, 15, { f: 1, v: '1M', name: 'KAZANÇ', t: 0.7 }); w('16,17 18,17 18,15 20,15 20,10'); w('19,10 21,10'); H('C', 23, 10, '47n'); H('R', 27, 10, '100k'); w('29,10 30,10 31,10'); p('Z', 34, 10); w('30,10 30,15 32,15'); H('R', 34, 15, '1M'); w('36,15 38,15 38,10'); w('37,10 39,10'); H('C', 41, 10, '1u'); w('43,10 45,10'); vol(45, 12, '100k', 'SES', 0.7, { taper: 'log' }); w('47,12 49,12'); p('O', 49, 12);
});
/* ---- 1.6.0: yeni tarzlar. Tekrar eden katlar ---- */
const son = (h, x, y, name = 'SES', t = 0.85, v = '100k') => { h.w(`${x},${y} ${x + 2},${y}`); h.H('C', x + 4, y, '1u'); h.w(`${x + 6},${y} ${x + 8},${y}`); h.vol(x + 8, y + 2, v, name, t, { taper: 'log' }); h.w(`${x + 10},${y + 2} ${x + 12},${y + 2}`); h.p('O', x + 12, y + 2); };
const on1 = (h, m, v, name, t, r, c) => { h.p('U', 14, 11, { f: 1, m }); h.w('11,12 11,17 12,17'); h.p('P', 14, 17, { v, name, t, taper: 'log' }); h.w('14,15 16,15 16,17 17,17 17,11'); h.w('11,17 8,17'); h.X('R', 8, 19, r); h.X('C', 8, 23, c); h.G(8, 25); };
/* BAS ve TİZ: Baxandall. Giriş (a, d), çıkış (a+21, d) */
const bax = (h, a, d, m = 'TL072') => {
  h.w(`${a},${d - 7} ${a},${d} ${a},${d + 5}`); h.H('R', a + 2, d + 5, '10k'); h.p('P', a + 6, d + 5, { r: 2, f: 1, v: '100k', name: 'BAS', t: 0.5 }); h.H('R', a + 10, d + 5, '10k'); h.w(`${a + 4},${d + 5} ${a + 4},${d + 8}`); h.H('C', a + 6, d + 8, '22n'); h.w(`${a + 8},${d + 8} ${a + 8},${d + 5}`); h.X('R', a + 6, d + 1, '10k');
  h.H('C', a + 2, d - 7, '2n2'); h.p('P', a + 6, d - 7, { r: 2, v: '100k', name: 'TİZ', t: 0.5 }); h.H('C', a + 10, d - 7, '2n2'); h.X('R', a + 6, d - 3, '5k6'); h.w(`${a + 6},${d - 1} ${a + 15},${d - 1}`); h.p('U', a + 18, d, { m }); h.w(`${a + 15},${d + 1} ${a + 15},${d + 3}`); h.N(a + 15, d + 3);
  h.w(`${a + 21},${d} ${a + 21},${d + 11} ${a + 12},${d + 11} ${a + 12},${d + 5} ${a + 12},${d - 7}`);
};
/* Lamba katı: ızgara (x-2, 12), çıkış (x+1, 8) */
const kat = (h, x, v = '250', m = '12AX7', cc = '1u') => { h.p('T', x, 12, { m }); h.X('R', x + 1, 16, '1k5'); h.G(x + 1, 18); h.w(`${x + 1},14 ${x + 4},14`); h.X('C', x + 4, 16, cc); h.G(x + 4, 18); h.V(x + 1, 2, v); h.X('R', x + 1, 4, '100k'); h.w(`${x + 1},6 ${x + 1},10`); };
/* Üç düğmeli lambalı amfi ton katı: giriş (a, y), çıkış (a+12, y+2) */
const ton3 = (h, a, y, c1, r1, mid, t = [.5, .5, .5]) => {
  const T = a + 10; h.w(`${a},${y} ${T - 7},${y}`); h.X('R', a, y + 2, r1); h.w(`${a},${y + 4} ${T - 7},${y + 4}`); h.w(`${a},${y + 4} ${a},${y + 8} ${T - 7},${y + 8}`);
  [c1, '22n', '22n'].forEach((c, i) => { h.H('C', T - 5, y + i * 4, c); h.w(`${T - 3},${y + i * 4} ${T},${y + i * 4}`); });
  h.p('P', T, y + 6, { r: 3, f: 1, v: '250k', name: 'BAS', t: t[0], taper: 'log' }); h.w(`${T + 2},${y + 6} ${T + 2},${y + 4} ${T},${y + 4}`); h.p('P', T, y + 10, { r: 3, f: 1, v: mid, name: 'ORTA', t: t[1] }); h.w(`${T + 2},${y + 10} ${T + 2},${y + 8} ${T},${y + 8}`); h.p('P', T, y + 2, { r: 3, f: 1, v: '250k', name: 'TİZ', t: t[2] }); h.G(T, y + 12);
};
const blues = mk(h => {
  const { p, w, H, X, G, N, vol, bias, inp } = h; inp('22n', '1M'); on1(h, 'TL072', '100k', 'KAZANÇ', 0.7, '3k3', '47n'); w('17,11 18,11'); H('R', 20, 11, '10k'); w('22,11 23,11'); p('U', 26, 12, { m: 'TL072' }); w('23,13 23,15'); N(23, 15);
  w('23,11 23,6 24,6'); H('R', 26, 6, '220k'); w('28,6 29,6 29,12'); w('23,6 23,2 24,2'); H('R', 26, 2, '6k8'); w('28,2 30,2 30,-1'); H('D', 32, 2, '1N914'); H('D', 32, -1, '1N914', { r: 2 }); w('34,-1 34,2 35,2 35,12 29,12');
  w('35,12 36,12'); p('P', 38, 12, { v: '25k', name: 'TON', t: 0.6 }); w('38,10 36,10 36,12'); w('40,12 41,12 43,12'); X('C', 41, 14, '10n'); G(41, 16); H('C', 45, 12, '1u'); w('47,12 49,12'); vol(49, 14, '100k', 'SES', 0.85, { taper: 'log' }); w('51,14 53,14'); p('O', 53, 14); bias(28, 20);
});
const metal = mk(h => {
  const { p, w, H, X, G, N, bias, inp } = h; inp('47n', '1M'); on1(h, 'TL072', '500k', 'DISTORTION', 0.75, '1k', '100n'); w('17,11 18,11'); H('C', 20, 11, '100n'); H('R', 24, 11, '2k2'); w('26,11 27,11 31,11 33,11'); X('D', 27, 13, '1N4148'); G(27, 15); H('D', 31, 13, '1N4148', { r: 3 }); G(31, 15);
  H('C', 35, 11, '100n'); w('37,11 38,11 41,11'); X('R', 38, 13, '1M'); N(38, 15); p('U', 44, 12, { f: 1, m: 'TL072' }); w('41,13 41,18 42,18'); H('R', 44, 18, '22k'); w('46,18 47,18 47,12'); w('41,18 38,18'); X('R', 38, 20, '10k'); X('C', 38, 24, '4u7'); G(38, 26);
  w('47,12 50,12'); bax(h, 50, 12); son(h, 71, 12, 'SES', 0.7); bias(20, 20);
});
const eq2 = mk(h => { const { p, w, bias, inp } = h; inp('1u', '1M'); p('U', 14, 11, { f: 1, m: 'TL072' }); w('11,12 11,15 17,15 17,11'); w('17,11 20,11'); bax(h, 20, 11); son(h, 41, 11, 'SES', 1); bias(8, 20); });
const basod = mk(h => {
  const { p, w, H, X, G, N, vol, bias, inp } = h; inp('100n', '1M'); on1(h, 'TL072', '500k', 'SÜRÜŞ', 0.6, '3k3', '100n'); w('11,17 11,21 12,21'); H('D', 14, 21, 'LED kırmızı'); w('16,21 17,21 17,17'); w('11,21 11,24 12,24'); H('D', 14, 24, 'LED kırmızı', { r: 2 }); w('16,24 17,24 17,21'); w('11,24 11,27 12,27'); H('C', 14, 27, '100p'); w('16,27 17,27 17,24');
  w('17,11 20,11'); H('R', 22, 11, '22k'); w('24,11 28,11 28,4 26,4'); X('R', 28, 13, '10k'); N(28, 15); w('8,10 8,4 22,4'); p('P', 24, 4, { f: 1, v: '100k', name: 'KARIŞIM', t: 0.6 }); w('24,6 24,8 30,8'); H('C', 32, 8, '1u'); w('34,8 36,8'); vol(36, 10, '100k', 'SES', 0.9, { taper: 'log' }); w('38,10 40,10'); p('O', 40, 10); bias(24, 20);
});
const mos = mk(({ p, w, H, X, G, V, vol }) => {
  p('I', 2, 10); w('2,10 3,10'); H('C', 5, 10, '100n'); w('7,10 9,10 11,10'); V(9, 6); X('R', 9, 8, '2M2'); X('R', 9, 12, '1M'); G(9, 14); p('M', 13, 10); V(14, 2); X('R', 14, 4, '10k'); w('14,6 14,8'); w('14,12 14,13'); X('R', 14, 15, '2k2'); G(14, 17);
  w('14,13 18,13'); p('P', 20, 13, { v: '5k', name: 'KAZANÇ', t: 0.6 }); w('20,11 18,11 18,13'); w('22,13 24,13'); X('C', 24, 15, '47u'); G(24, 17); w('14,7 18,7'); H('C', 20, 7, '1u'); w('22,7 28,7'); vol(28, 9, '100k', 'SES', 0.8, { taper: 'log' }); w('30,9 32,9'); p('O', 32, 9);
});
const jfet = mk(({ p, w, H, X, G, V, vol }) => {
  const st = x => { p('J', x, 12, { m: 'J201' }); V(x + 1, 3); X('R', x + 1, 5, '22k'); w(`${x + 1},7 ${x + 1},10`); X('R', x + 1, 16, '1k'); G(x + 1, 18); w(`${x + 1},14 ${x + 4},14`); X('C', x + 4, 16, '22u'); G(x + 4, 18); };
  p('I', 2, 12); w('2,12 3,12'); H('C', 5, 12, '22n'); w('7,12 9,12 11,12'); X('R', 9, 14, '1M'); G(9, 16); st(13); w('14,8 18,8'); H('C', 20, 8, '22n'); w('22,8 24,8'); vol(24, 10, '500k', 'KAZANÇ', 0.7, { taper: 'log' }); w('26,10 28,10 28,12'); st(30);
  w('31,8 35,8'); H('C', 37, 8, '22n'); w('39,8 41,8'); p('P', 43, 8, { v: '250k', name: 'TON', t: 0.7 }); w('43,6 41,6 41,8'); w('45,8 47,8 55,8'); X('C', 47, 10, '2n2'); G(47, 12); vol(55, 10, '500k', 'SES', 0.75, { taper: 'log' }); w('57,10 59,10'); p('O', 59, 10);
});
const oktav = mk(h => {
  const { p, w, H, X, N, bias, inp } = h; inp('22n', '1M'); on1(h, 'TL072', '500k', 'FUZZ', 0.7, '3k3', '1u'); w('17,11 18,11 19,11'); w('18,11 18,4 32,4'); H('D', 34, 4, '1N34A'); w('36,4 38,4'); H('R', 21, 11, '10k'); p('U', 26, 12, { m: 'TL072' }); w('23,13 23,15'); N(23, 15); w('23,11 23,8 24,8'); H('R', 26, 8, '10k'); w('28,8 29,8 29,12'); w('29,12 32,12'); H('D', 34, 12, '1N34A'); w('36,12 38,12 38,8 38,4');
  w('38,8 41,8'); X('R', 41, 10, '10k'); N(41, 12); son(h, 41, 8, 'SES', 0.8); bias(28, 20);
});
const kesik = mk(({ p, w, H, X, G, V, vol }) => {
  p('I', -1, 16); w('-1,16 0,16'); H('C', 2, 16, '2u2'); w('4,16 5,16 6,16'); p('Q', 8, 16, { m: '2N3904' }); G(9, 18); V(9, 8); X('R', 9, 10, '33k'); w('9,12 9,13 9,14'); w('9,13 15,13'); p('Q', 17, 13, { m: '2N3904' });
  p('P', 18, 9, { r: 1, v: '10k', name: 'BIAS', t: 0.45 }); w('20,9 20,7'); X('R', 18, 5, '2k2'); V(18, 3); w('18,7 20,7'); H('C', 22, 7, '10n'); w('24,7 26,7'); vol(26, 9, '500k', 'SES', 0.9, { taper: 'log' }); w('28,9 30,9'); p('O', 30, 9);
  vol(18, 17, '1k', 'FUZZ', 0.95); w('20,17 21,17'); X('C', 21, 19, '22u'); G(21, 21); w('5,16 5,22 7,22'); H('R', 9, 22, '100k'); w('11,22 16,22 16,15 18,15');
});
const wah = mk(({ p, w, H, X, G, V, vol }) => {
  p('I', 2, 12); w('2,12 3,12'); H('C', 5, 12, '10n'); H('R', 9, 12, '68k'); w('11,12 12,12 14,12'); p('Q', 16, 12, { m: '2N3904' }); X('R', 17, 16, '470'); G(17, 18); V(17, 2); X('R', 17, 4, '22k'); w('17,6 17,8 17,10'); w('12,12 12,14'); X('R', 12, 16, '1k5'); p('L', 12, 20, { r: 1, v: '500m' }); w('12,18 8,18'); X('R', 8, 20, '33k'); w('8,22 12,22 16,22 21,22'); X('C', 16, 24, '4u7'); G(16, 26); X('R', 8, 24, '100k'); G(8, 26); w('17,8 21,8 21,18'); X('R', 21, 20, '470k');
  w('21,8 23,8'); H('C', 25, 8, '220n'); w('27,8 29,8'); p('P', 29, 10, { r: 1, v: '100k', name: 'WAH', t: 0.5 }); G(29, 12); w('31,10 32,10'); H('C', 34, 10, '220n'); w('36,10 38,10 40,10'); V(38, 6); X('R', 38, 8, '470k'); X('R', 38, 12, '470k'); G(38, 14); p('Q', 42, 10, { m: '2N3904' }); V(43, 8); w('43,12 43,13'); X('R', 43, 15, '10k'); G(43, 17); w('43,13 47,13 47,28 32,28'); H('C', 30, 28, '10n'); w('28,28 5,28 5,18 8,18');
  w('29,8 29,3 46,3'); H('C', 48, 3, '1u'); w('50,3 52,3'); vol(52, 5, '100k', 'SES', 0.85, { taper: 'log' }); w('54,5 56,5'); p('O', 56, 5);
});
const kafa = mk(h => {
  const { p, w, H, X, G, vol } = h; p('I', 2, 12); w('2,12 4,12 5,12'); X('R', 4, 14, '1M'); G(4, 16); H('R', 7, 12, '68k'); kat(h, 11, '300'); w('12,8 16,8'); H('C', 18, 8, '22n'); w('20,8 22,8'); vol(22, 10, '1M', 'KAZANÇ', 0.7, { taper: 'log' }); w('24,10 26,10 26,12'); kat(h, 28, '300');
  w('29,8 33,8'); H('C', 35, 8, '22n'); H('R', 39, 8, '470k'); w('41,8 43,8 43,12 45,12'); X('R', 43, 14, '220k'); G(43, 16); kat(h, 47, '300'); w('48,8 50,8 50,6 52,6'); ton3(h, 52, 6, '470p', '33k', '25k', [.6, .45, .6]); w('64,8 68,8'); vol(68, 10, '1M', 'SES', 0.7, { taper: 'log' }); w('70,10 72,10'); p('O', 72, 10);
});
const cam = mk(h => {
  const { p, w, H, X, G, V, vol } = h; p('I', 2, 12); w('2,12 4,12 5,12'); X('R', 4, 14, '1M'); G(4, 16); H('R', 7, 12, '68k'); kat(h, 11, '250', '12AX7', '22u'); w('12,8 14,8 14,6 16,6'); ton3(h, 16, 6, '250p', '100k', '10k', [.5, .5, .6]); w('28,8 32,8'); vol(32, 10, '1M', 'SES', 0.85, { taper: 'log' });
  H('R', 36, 10, '1k5'); p('K', 40, 10, { m: '6V6GT' }); X('R', 41, 14, '470'); G(41, 16); w('41,12 45,12'); X('C', 45, 14, '47u'); G(45, 16); p('X', 44, 4, { m: 'SE çıkış 5k:8Ω' }); V(42, 0, '250'); w('42,0 42,2'); w('41,8 41,6 42,6'); w('43,10 48,10'); V(48, 10, '250'); w('46,2 50,2 53,2'); w('46,6 50,6'); X('H', 50, 4, '12" gitar 8Ω'); G(50, 6); p('O', 53, 2);
});
const basamf = mk(h => {
  const { p, w, H, X, G, vol, bias, inp } = h; inp('1u', '1M'); p('U', 14, 11, { f: 1, m: 'TL072' }); w('11,12 11,17 12,17'); H('R', 14, 17, '15k'); w('16,17 17,17 17,11'); w('11,17 8,17'); X('R', 8, 19, '4k7'); X('C', 8, 23, '10u'); G(8, 25); w('17,11 20,11'); bax(h, 20, 11); w('41,11 43,11'); H('C', 45, 11, '1u'); w('47,11 49,11'); vol(49, 13, '50k', 'SES', 0.7, { taper: 'log' }); w('51,13 53,13 53,10 54,10');
  p('W', 57, 11, { f: 1, m: 'LM3886' }); w('54,12 54,17 55,17'); H('R', 57, 17, '22k'); w('59,17 60,17 60,11'); w('54,17 51,17'); X('R', 51, 19, '1k'); X('C', 51, 23, '47u'); G(51, 25); w('60,11 64,11 69,11 72,11'); X('R', 64, 13, '2.7'); X('C', 64, 17, '100n'); G(64, 19); X('H', 69, 13, '15" bas 8Ω'); G(69, 15); p('O', 72, 11); bias(24, 26);
});
const empty = mk(({ p }) => { p('I', 4, 10); p('O', 26, 10); });
const COL = ['#2fa35b', '#f4c20d', '#e4572e', '#d7263d', '#f6f3ea', '#1d1d1f', '#f29ab2', '#7bc4e8', '#6b4fa0', '#b9bcc0'];
const CIR = [
  ['Tube Screamer', COL[0], ts, 'JRC4558 ve geri beslemede diyotlar: yumuşak overdrive', 0],
  ['RAT', COL[5], rat, 'LM308 ve sert diyot kırpma: distortion', 0],
  ['Distortion+', COL[1], dist, 'LM741 ve germanyum diyotlar', 6],
  ['Fuzz Face', COL[3], fuzz, 'İki transistörlü klasik fuzz', 6],
  ['Big Muff', COL[9], muff, 'Dört transistör, uzun sustain (sadeleştirilmiş)', -3],
  ['Rangemaster', COL[2], treble, 'AC128 germanyum, −9 V besleme', 0],
  ['Clean Boost', COL[7], boost, 'Temiz yükseltici, başlangıç için ideal', 0],
  ['LM386 Mini Amp', COL[4], lm, '9 V pilli küçük amfi, 8 Ω hoparlör', -14],
  ['12AX7 Preamp', COL[6], tube, 'İki lamba katı, 250 V besleme', -12],
  ['Red Llama', COL[3], cmos, 'CD4049 eviriciler, Red Llama tarzı', -6],
  ['TDA2030A Power Amp', COL[1], tda, 'Güç amfisi ve küçük kabin, ±14 V', -6, 2, 2],
  ['EL84 Tube Amp', COL[8], el84, '12AX7, EL84, çıkış trafosu ve 1x12 kabin', -16, 2, 1],
  ['Boş devre', COL[9], empty, 'Yalnızca giriş ve çıkış', 0],
  ['Bluesbreaker', COL[7], blues, 'İki op-amp katı, yumuşak kırpma: ton açık kalır', 0],
  ['Metal Distortion', COL[5], metal, 'Sert diyot kırpma ve BASS, TREBLE ton katı', -3],
  ['Bass Overdrive', COL[8], basod, 'Kırpılmış sesi temiz basla karıştırır', 3],
  ['MOSFET Boost', COL[1], mos, 'Tek BS170 ile parlak ve sıcak yükseltme', 0],
  ['JFET Preamp', COL[2], jfet, 'İki J201: lambaya benzer, tuşeye duyarlı sürüş', -9],
  ['Octave Up', COL[0], oktav, 'Germanyum diyotlu doğrultucu, bir oktav üstü çıkar', -5],
  ['Gated Fuzz', COL[3], kesik, 'BIAS düğmesi sesi kısık pil gibi kesik kesik yapar', -9],
  ['Cry Baby', COL[9], wah, '500 mH bobin ve iki transistörle gerçek wah devresi', 8],
  ['Baxandall EQ', COL[4], eq2, 'Baxandall ton katı: BASS ve TREBLE ±18 dB', 0],
  ['High Gain Head', COL[5], kafa, 'Üç 12AX7 katı, BASS, MID, TREBLE; ardına kabin koy', -27],
  ['Clean Tube Amp', COL[7], cam, '12AX7, ton katı, 6V6 çıkış lambası ve 1x12 kabin', -8, 2, 1],
  ['Bass Amp', COL[8], basamf, 'Ton katı, LM3886 ve 4x12 kabin', -18, 2, 0],
];
let bc = 0; const B = (type, p = {}, x = {}) => ({ id: 'b' + (++bc), type, on: true, p, o: { type: 0 }, mod: {}, pin: [], ...x });
/* Sık kullanılan bloklar: filtre, dalga şekillendirici, son seviye. ad: düğmenin pedaldaki adı */
const F = (type, freq, { pin, mod, ad, rg, ...q } = {}) => B('filter', { freq, ...q }, { o: { type }, ...(rg ? { rg } : {}), pin: pin || (ad ? ['gain'] : []), ...(ad ? { ad } : {}) });
const S = (type, drive, level, { pin = [], ad, ...q } = {}) => B('shape', { drive, level, ...q }, { o: { type }, pin, ...(ad ? { ad } : {}) });
const V = (gain, pin = 1) => B('gain', { gain }, { pin: pin ? ['gain'] : [], ...(pin ? { ad: { gain: 'Ses' } } : {}) });
/* 1.7.0 amfileri: lamba katı, güç katı, ton katı ve son ses. rg: düğmenin döndüğü aralık */
const W = (type, drive, level, { sag = .3, bias = .2, rg, ad = rg ? 'Kazanç' : 0, side } = {}) => B('tube', { drive, level, sag, bias }, { o: { type, ...(side ? { side } : {}) }, ...(ad ? { pin: ['drive'], ad: { drive: ad }, rg: { drive: rg } } : {}) });
const T3 = (type, bas, mid, treb, pin = ['bas', 'mid', 'treb']) => B('tone', { bas, mid, treb }, { o: { type }, pin });
const R = (type, freq, gain, ad, lo = -12, hi = 12) => F(type, freq, { gain, ad: { gain: ad } , rg: { gain: [lo, hi] } });
const Cb = (type, x = {}) => B('cab', x.p, { o: { type, ...(x.side ? { side: x.side } : {}) } });
const Vo = (gain, ad = 'Ses', side) => B('gain', { gain }, { o: { type: 0, ...(side ? { side } : {}) }, pin: ['gain'], ad: { gain: ad }, rg: { gain: [-36, 8] } });
const YP = ['level', 'vib', 'sus', 'ton', 'dry'], En = (p, pin) => B('enst', p, { pin }), Rv = (size, damp, pre, mix) => B('reverb', { size, damp, pre, mix }, { pin: ['mix'], ad: { mix: 'Reverb' }, rg: { mix: [0, .6] } });
const DIG = [
  ['Analog Delay', COL[7], () => [B('delay', { time: 380, fb: 0.42, tone: 3200, mix: 0.35 }, { pin: ['time', 'fb', 'mix'] })], 'Koyu tonlu gecikme'],
  ['Reverb', COL[8], () => [B('reverb', { size: 2.4, mix: 0.3 }, { pin: ['size', 'damp', 'mix'] })], 'Oda ve salon yankısı'],
  ['Chorus', COL[7], () => [B('chorus', {}, { pin: ['rate', 'depth', 'mix'] })], 'Geniş stereo dalgalanma'],
  ['Flanger', COL[2], () => [B('chorus', { rate: 0.25, depth: 0.85, base: 2.4, fb: 0.7, mix: 0.5 }, { pin: ['rate', 'depth', 'fb'] })], 'Jet sesi'],
  ['Phaser', COL[1], () => [B('phaser', {}, { pin: ['rate', 'depth', 'fb'] })], 'Altı kademeli'],
  ['Tremolo', COL[0], () => [B('trem', {}, { pin: ['rate', 'depth', 'sq'] })], 'Ses dalgalanması'],
  ['Auto-Wah', COL[6], () => [B('filter', { freq: 380, q: 4.5 }, { o: { type: 2 }, mod: { freq: { src: 'env', amt: 0.5 } }, pin: ['freq', 'q'] }), B('gain', { gain: 8 }, { pin: ['gain'] })], 'Vuruş şiddetine göre açılan filtre'],
  ['Octave Fuzz', COL[3], () => [B('shape', { drive: 34, level: -10 }, { o: { type: 6 }, pin: ['drive', 'level'] }), B('pitch', { semi: -12, mix: 0.4 }, { pin: ['mix'] }), B('filter', { freq: 3800 }, { pin: ['freq'] })], 'Üstte fuzz, altta bir oktav'],
  ['Bitcrusher', COL[5], () => [B('crush', { bits: 6, rate: 6000 }, { pin: ['bits', 'rate', 'mix'] })], 'Lo-fi dijital bozulma'],
  ['Compressor', COL[4], () => [B('gate', {}, { pin: [] }), B('comp', {}, { pin: ['thr', 'ratio', 'make'] })], 'Gürültü kapısı ve kompresör'],
  ['4x12 Cabinet', COL[9], () => [B('cab', {}, { pin: ['level'] })], 'Hoparlör kabini; zincirin sonuna koy'],
  ['Cabinet IR', COL[5], () => [B('cab', {}, { o: { type: 3 }, pin: ['ab', 'lo', 'hi', 'level'] })], 'Kendi hoparlör kaydını (.wav) yükle, iki mikrofonu karıştır'],
  ['Wah', COL[2], () => [B('filter', { freq: 900, q: 5 }, { o: { type: 2 }, pin: ['freq', 'q'] }), B('gain', { gain: 8 }, { pin: ['gain'] })], 'Freq düğmesini MIDI ayak pedalına bağla'],
  ['Formula', COL[8], () => [B('code', { a: 0.4, b: 0.3, mix: 1 }, { code: 'tanh(x * (1 + a*40)) * 0.4 * (1 - b + b*sin(2*pi*6*t))', pin: ['a', 'b'] })], 'Kendi matematiğini yaz'],
  ['Boş dijital efekt', COL[9], () => [], 'Blokları kendin diz'],
  ['British Head', COL[1], () => [F(1, 90), F(4, 700, { gain: 5, q: .7 }), S(4, 30, -13, { bias: .15, pin: ['drive'], ad: { drive: 'Kazanç' } }), F(5, 140, { ad: { gain: 'Bas' } }), F(4, 650, { gain: 2, ad: { gain: 'Orta' } }), F(6, 2400, { gain: 2, ad: { gain: 'Tiz' } }), B('cab'), V(0)], 'Kabiniyle birlikte klasik rock amfisi', 'Amfi'],
  ['Modern Metal Head', COL[5], () => [B('gate', { thr: -58 }), F(1, 130), F(4, 900, { gain: 7, q: .8 }), S(2, 42, -15, { pin: ['drive'], ad: { drive: 'Kazanç' } }), F(5, 120, { gain: 5, ad: { gain: 'Bas' } }), F(4, 600, { gain: -5, ad: { gain: 'Orta' } }), F(6, 2800, { gain: 2, ad: { gain: 'Tiz' } }), B('cab'), V(0)], 'Kapılı, sıkı baslı yüksek kazanç', 'Amfi'],
  ['1x12 Open Back', COL[4], () => [B('cab', {}, { o: { type: 1 }, pin: ['lo', 'hi', 'level'] })], 'Arkası açık, parlak ve havadar kabin', 'Kabin'],
  ['1x8 Speaker', COL[2], () => [S(0, 8, -6, { pin: ['drive'] }), B('cab', { lo: 180 }, { o: { type: 2 }, pin: ['lo', 'level'] })], '8 inçlik küçük amfi hoparlörü', 'Kabin'],
  ['Tape Echo', COL[2], () => [B('delay', { time: 330, fb: .5, tone: 2300, mix: .4 }, { pin: ['time', 'fb', 'tone', 'mix'], mod: { time: { src: 'lfo1', amt: .004 } } })], 'Hafif dalgalanan, yıpranmış bant sesi', 'Gecikme', { lfo: [{ rate: .7, shape: 0 }, { rate: .2, shape: 1 }] }],
  ['Ping-Pong Delay', COL[0], () => [B('delay', { time: 300, fb: .5, tone: 7000, mix: .4, pong: 1 }, { pin: ['time', 'fb', 'mix'] })], 'Tekrarlar soldan sağa sıçrar', 'Gecikme'],
  ['Slapback Echo', COL[6], () => [B('delay', { time: 105, fb: .08, tone: 4200, mix: .5 }, { pin: ['time', 'mix'] })], 'Rockabilly için tek ve kısa tekrar', 'Gecikme'],
  ['Spring Reverb', COL[7], () => [F(1, 140), B('reverb', { size: 1.7, damp: 3400, pre: 28, mix: .38 }, { pin: ['size', 'damp', 'mix'] }), F(4, 1900, { gain: 3, q: 1.4, pin: [] })], 'Eski amfilerin yaylı yankısına yakın', 'Reverb'],
  ['Plate Reverb', COL[9], () => [B('reverb', { size: 2.4, damp: 10500, pre: 4, mix: .32 }, { pin: ['pre', 'size', 'mix'] })], 'Parlak ve yoğun stüdyo plakası', 'Reverb'],
  ['Shimmer Reverb', COL[8], () => [B('delay', { time: 260, fb: .45, tone: 5200, mix: .4 }), B('pitch', { semi: 12, mix: .3 }, { pin: ['mix'], ad: { mix: 'Parıltı' } }), B('reverb', { size: 6.5, damp: 7500, pre: 40, mix: .6 }, { pin: ['size', 'mix'] })], 'Bir oktav üstten ışıldayan geniş yankı', 'Reverb'],
  ['Ambient Reverb', COL[5], () => [B('reverb', { size: 11, damp: 2600, pre: 90, mix: .6 }, { pin: ['size', 'damp', 'mix'] }), B('chorus', { rate: .15, depth: .6, base: 14, mix: .4 }, { pin: ['depth'] })], 'Çok uzun, karanlık bir uzay', 'Reverb'],
  ['Rotary Speaker', COL[2], () => [S(0, 6, -5), B('chorus', { rate: 5.8, depth: .35, base: 5, mix: .55 }, { pin: ['rate', 'depth'] }), B('trem', { rate: 5.8, depth: .3, st: 1 }, { pin: ['depth'], ad: { depth: 'Dönüş' } }), F(0, 5200, { pin: [] })], 'Org kabinlerinin dönen kornası', 'Modülasyon'],
  ['Vibrato', COL[0], () => [B('chorus', { rate: 5, depth: .5, base: 4, mix: 1 }, { pin: ['rate', 'depth'] })], 'Ses perdesini titretir', 'Modülasyon'],
  ['Uni-Vibe', COL[3], () => [B('phaser', { rate: 1.6, depth: .55, fb: .1, mix: .5 }, { pin: ['rate', 'depth', 'mix'] }), B('trem', { rate: 1.6, depth: .22 }), F(5, 220, { gain: 3, pin: [] })], 'Nabız gibi atan 60’lar salınımı', 'Modülasyon'],
  ['12-String', COL[1], () => [B('pitch', { semi: 12, mix: .28 }, { pin: ['mix'], ad: { mix: 'Oktav' } }), B('chorus', { rate: .5, depth: .3, base: 14, mix: .45 }, { pin: ['depth', 'mix'] }), V(3, 0)], 'Altı teli on iki gibi duyurur', 'Modülasyon'],
  ['Slicer', COL[6], () => [B('trem', { rate: 8, depth: 1, sq: 1 }, { pin: ['rate', 'depth', 'st'] })], 'Sesi ritimli parçalara böler', 'Modülasyon'],
  ['Harmonizer', COL[7], () => [B('pitch', { semi: 7, mix: .45 }, { pin: ['semi', 'mix'] })], 'Çaldığın notaya ikinci ses ekler, ilk ayar beşli', 'Ses değiştirici'],
  ['Octaver', COL[8], () => [B('pitch', { semi: -12, mix: .5 }, { pin: ['mix'], ad: { mix: 'Alt oktav' } }), F(5, 160, { gain: 3, ad: { gain: 'Bas' } }), V(2, 0)], 'Gitarı basa yaklaştırır', 'Ses değiştirici'],
  ['Ring Modulator', COL[9], () => [B('ring', { freq: 180, mix: .7 }, { pin: ['freq', 'mix'] }), V(3, 0)], 'Ring modülatörle metalik, çan gibi sesler', 'Ses değiştirici'],
  ['Guitar Synth', COL[3], () => [B('comp', { thr: -40, ratio: 8, make: 12 }), S(2, 40, -16), B('filter', { freq: 420, q: 4 }, { mod: { freq: { src: 'env', amt: .45 } }, pin: ['freq', 'q'] }), B('chorus', { rate: .4, depth: .4, mix: .4 }, { pin: ['mix'], ad: { mix: 'Genişlik' } }), V(-3)], 'Gitarı analog synth gibi çaldırır', 'Ses değiştirici'],
  ['Telephone', COL[4], () => [F(1, 450, { pin: ['freq'], ad: { freq: 'Alt kesim' } }), S(2, 18, -13, { pin: ['drive'] }), F(0, 2800, { pin: ['freq'], ad: { freq: 'Üst kesim' } }), F(4, 1500, { gain: 5, q: 1.5, pin: [] })], 'Ahizeden gelen dar ve cızırtılı ses', 'Filtre'],
  ['Sample & Hold', COL[0], () => [B('filter', { freq: 900, q: 6 }, { mod: { freq: { src: 'lfo1', amt: .22 } }, pin: ['freq', 'q'] }), V(2)], 'Her vuruşta başka yere sıçrayan filtre', 'Filtre', { lfo: [{ rate: 6, shape: 4 }, { rate: .2, shape: 1 }] }],
  ['Graphic EQ', COL[7], () => [100, 200, 400, 800, 1600, 3200, 6400].map(f => F(4, f, { q: 1.3, ad: { gain: f < 1000 ? f + ' Hz' : String(f / 1000).replace('.', ',') + ' kHz' } })).concat(V(0)), 'Yedi bantlı, 100 Hz ile 6,4 kHz arası', 'EQ'],
  ['Parametric EQ', COL[4], () => [F(4, 800, { gain: 4, q: 1, pin: ['freq', 'q', 'gain'], ad: { gain: 'Kazanç' } }), F(1, 40, { pin: ['freq'], ad: { freq: 'Alt kesim' } }), F(0, 12000, { pin: ['freq'], ad: { freq: 'Üst kesim' } })], 'Tek bandı istediğin frekansa taşı', 'EQ'],
  ['Noise Gate', COL[5], () => [B('gate', { thr: -55 }, { pin: ['thr', 'rel'] })], 'Çalmadığında hışırtıyı susturur', 'Dinamik'],
  ['Limiter', COL[3], () => [B('comp', { thr: -14, ratio: 20, att: .3, rel: 90, make: 4 }, { pin: ['thr', 'rel', 'make'] })], 'Tepe noktalarını tavanda tutar', 'Dinamik'],
  ['Sustainer', COL[2], () => [B('gate', { thr: -66 }), B('comp', { thr: -46, ratio: 10, att: 4, rel: 320, make: 20 }, { pin: ['thr', 'make'], ad: { thr: 'Uzatma eşiği', make: 'Ses' } }), F(0, 6500, { pin: ['freq'], ad: { freq: 'Ton' } })], 'Notanın kuyruğunu uzatan kompresör', 'Dinamik'],
  ['Volume', COL[9], () => [B('gain', {}, { pin: ['gain', 'pan'], ad: { gain: 'Ses' } })], 'Zincirin istediğin yerinde seviye ve yön ayarı', 'Araçlar'],
  ['Stereo Widener', COL[1], () => [B('chorus', { rate: .08, depth: .15, base: 22, mix: .45 }, { pin: ['base', 'mix'], ad: { mix: 'Genişlik' } })], 'Tek gitarı iki yana açar', 'Araçlar'],
  ['Tweed Combo', COL[4], () => [F(1, 55), F(4, 500, { gain: 3, q: .6 }), B('gain', { gain: -4 }, { pin: ['gain'], ad: { gain: 'Ses' }, rg: { gain: [-20, 20] } }), W(0, 10, -2, { sag: .45, bias: .35 }), R(6, 1500, 1, 'Ton', -12, 8), W(1, 13, -8, { sag: .85, bias: .15 }), Cb(4, { p: { level: -2 } })], 'Volume açıldıkça kırılan, vuruşta çöken eski küçük amfi', 'Amfi'],
  ['Class A Combo', COL[0], () => [F(1, 85), F(4, 900, { gain: 3, q: .6 }), W(0, 17, -4, { sag: .2, bias: .4, rg: [0, 36] }), T3(3, .5, .8, .35, ['bas', 'treb']), W(2, 12, -9, { sag: .4, bias: .1 }), F(4, 2700, { gain: 2, q: 1 }), Cb(8, { p: { level: 2 } }), Vo(0)], 'Çan gibi parlak, kenarı hafif kırık', 'Amfi'],
  ['Twin Clean', COL[7], () => [F(1, 45), F(6, 2400, { gain: 1 }), W(0, 0, -1, { sag: .1, bias: .1 }), T3(0, .45, .65, .5), W(1, 0, 0, { sag: .15, bias: 0 }), Rv(2, 4200, 24, .16), Cb(5, { p: { level: 12 } }), Vo(0)], 'Geniş ve cam gibi temiz, yaylı yankılı', 'Amfi'],
  ['Hot Rod Lead', COL[3], () => [F(1, 130), F(4, 850, { gain: 6, q: .6 }), W(0, 28, -6, { sag: .1, bias: .35, rg: [8, 48] }), F(1, 120), F(0, 6500), W(0, 18, -8, { sag: .1, bias: -.3 }), R(6, 1700, 0, 'Ton', -10, 10), F(4, 750, { gain: 3, q: .7 }), W(3, 8, -9, { sag: .35, bias: .1 }), Cb(0, { p: { level: -2 } }), Vo(0)], 'Orta sesi öne çıkan, notayı uzatan solo amfisi', 'Amfi', { os: 4 }],
  ['Jazz Amp', COL[9], () => [F(1, 40), R(5, 160, 1, 'Bas'), F(4, 450, { gain: -2, q: .6 }), R(6, 2600, -1, 'Tiz'), S(1, 0, 0), Cb(5, { p: { hi: 5200, level: 12 } }), B('chorus', { rate: .85, depth: .55, base: 7, mix: .4 }, { o: { type: 0, side: 2 }, pin: ['mix'], ad: { mix: 'Chorus' } }), Vo(0)], 'Lambasız, yuvarlak ve temiz; chorus yalnız sağ hoparlörde', 'Amfi'],
  ['Rectifier Head', COL[5], () => [B('gate', { thr: -62 }), F(1, 95), F(4, 700, { gain: 6, q: .6 }), W(0, 38, -5, { sag: .05, bias: .3, rg: [10, 56] }), F(1, 80), F(0, 7000), W(0, 22, -6, { sag: .05, bias: -.35 }), T3(2, .6, .35, .6), F(5, 110, { gain: 4 }), W(1, 7, -9, { sag: .55, bias: 0 }), Cb(6, { p: { level: -4 } }), Vo(0)], 'Kalın baslı, orta sesi çukur modern distortion', 'Amfi', { os: 4 }],
  ['Doom Stack', COL[8], () => [F(1, 35), F(5, 180, { gain: 7 }), W(0, 42, -5, { sag: .5, bias: .5, rg: [6, 60] }), S(2, 14, -8), F(0, 2200), F(4, 90, { gain: 5, q: .8 }), F(4, 600, { gain: -4, q: .7 }), W(3, 8, -9, { sag: .9, bias: .1 }), Cb(7, { p: { level: -6 } })], 'Ağır, karanlık ve bulanık; tek düğme', 'Amfi', { os: 4 }],
  ['Acoustic Amp', COL[4], () => [F(1, 60), B('comp', { thr: -30, ratio: 2.5, att: 12, rel: 160, make: 4 }), F(4, 750, { gain: -4, q: .7 }), R(5, 150, 0, 'Bas'), F(6, 2200, { gain: 8, q: .5 }), R(6, 3500, 0, 'Tiz'), Cb(9, { p: { level: 7 } }), Rv(1.6, 6500, 12, .18), Vo(0)], 'Elektro gitarı akustik gövdeye yaklaştırır', 'Amfi'],
  ['Stereo Amp', COL[2], () => [F(1, 70), W(0, 12, -3, { sag: .5, bias: .35, side: 1 }), W(1, 10, -7, { sag: .7, bias: .1, side: 1 }), Cb(4, { side: 1, p: { level: -4 } }), W(0, 8, -2, { sag: .1, bias: .2, side: 2 }), W(2, 9, -7, { sag: .3, side: 2 }), Cb(8, { side: 2, p: { level: 6 } }), B('chorus', { rate: .3, depth: .2, base: 14, mix: 1 }, { o: { type: 0, side: 2 } }), Vo(0, 'Sol', 1), Vo(0, 'Sağ', 2)], 'Solda sıcak, sağda parlak ve hafif gecikmeli iki amfi; kulaklıkta çok geniş', 'Amfi'],
  ['Grand Piano', COL[9], () => [En({ sus: .3 }, ['level', 'sus', 'ton', 'dry'])], 'Çaldığın notaları kuyruklu piyanoyla çalar', 'Enstrüman'],
  ['Concert Harp', COL[4], () => [En({ pno: 0, arp: 1, sus: .5 }, ['level', 'sus', 'ton', 'dry']), Rv(2.6, 6500, 12, .28)], 'Çaldığın notaları konser arpıyla çalar', 'Enstrüman'],
  ['Heavenly Choir', COL[8], () => [En({ pno: 0, koro: 1, sus: .5, ton: .45 }, ['level', 'sus', 'ton', 'dry']), Rv(6, 5200, 30, .5)], 'Büyük bir kilisede söyleyen koro', 'Enstrüman'],
  ['Cathedral Organ', COL[5], () => [En({ pno: 0, org: 1, sus: .25, ton: .5 }, ['level', 'sus', 'ton', 'dry']), Rv(7, 4800, 35, .45)], 'Borulu kilise orgu, uzun taş yankısıyla', 'Enstrüman'],
  ['Orchestra', COL[3], () => [En({ pno: .85, arp: .5, yay: .7, sus: .4 }, ['pno', 'arp', 'koro', 'org', 'yay', 'can', 'sus', 'dry']), Rv(3.2, 5600, 20, .25)], 'Altı enstrümanın karıştırıcısı: istediğini aç, birlikte çalsın', 'Enstrüman'],
  ['Violin', COL[3], () => [En({ pno: 0, vln: 1, oct: 1, sus: .25, ton: .55 }, YP), Rv(2.4, 6500, 18, .28)], 'Çaldığın notaları solo kemanla, bir oktav yukarıdan çalar', 'Enstrüman'],
  ['Viola', COL[4], () => [En({ pno: 0, vla: 1, sus: .28 }, YP), Rv(2.4, 6000, 18, .28)], 'Kemandan daha koyu, sıcak sesli solo viyola', 'Enstrüman'],
  ['Cello', COL[5], () => [En({ pno: 0, clo: 1, sus: .32 }, YP), Rv(2.8, 5200, 20, .3)], 'Kalın ve dolgun sesli solo çello', 'Enstrüman'],
  ['Trumpet', COL[2], () => [En({ pno: 0, trp: 1, oct: 1, sus: .15, ton: .5 }, YP), Rv(1.9, 6500, 16, .22)], 'Parlak sesli trompet, bir oktav yukarıdan çalar', 'Enstrüman'],
  ['Trombone', COL[5], () => [En({ pno: 0, tbn: 1, sus: .18, ton: .5 }, YP), Rv(2.1, 5600, 18, .24)], 'Kalın ve yuvarlak sesli trombon', 'Enstrüman'],
  ['Saxophone', COL[9], () => [En({ pno: 0, sax: 1, sus: .15, ton: .5 }, YP), Rv(1.7, 6000, 14, .2)], 'Soluklu, sıcak sesli saksofon', 'Enstrüman'],
];
/* Pedal ekle penceresindeki türler */
const CATS = ['Amfi', 'Kabin', 'Enstrüman', 'Bozulma', 'Gecikme', 'Reverb', 'Modülasyon', 'Filtre', 'EQ', 'Dinamik', 'Ses değiştirici', 'Araçlar'];
const CAT = Object.fromEntries(DIG.filter(d => d[4]).map(d => [d[0], d[4]])); Object.entries({
  Amfi: ['LM386 Mini Amp', '12AX7 Preamp', 'TDA2030A Power Amp', 'EL84 Tube Amp', 'High Gain Head', 'Clean Tube Amp', 'Bass Amp'], Kabin: ['4x12 Cabinet', 'Cabinet IR'], Gecikme: ['Analog Delay'], Reverb: ['Reverb'], Modülasyon: ['Chorus', 'Flanger', 'Phaser', 'Tremolo'], Filtre: ['Auto-Wah', 'Wah', 'Cry Baby'], EQ: ['Baxandall EQ'], Dinamik: ['Compressor'], Araçlar: ['Boş devre', 'Boş dijital efekt', 'Formula'],
  Bozulma: ['Tube Screamer', 'RAT', 'Distortion+', 'Fuzz Face', 'Big Muff', 'Rangemaster', 'Clean Boost', 'Red Llama', 'Bluesbreaker', 'Metal Distortion', 'Bass Overdrive', 'MOSFET Boost', 'JFET Preamp', 'Octave Up', 'Gated Fuzz', 'Octave Fuzz', 'Bitcrusher'] }).forEach(([k, l]) => l.forEach(n => CAT[n] = k));
/* 1.6.0 ve öncesindeki adlar: eski kayıtlar ve arama için */
const OLD = {'Treble booster': 'Rangemaster', 'TL072 boost': 'Clean Boost', 'LM386 mini amfi': 'LM386 Mini Amp', '12AX7 preamp': '12AX7 Preamp', 'CMOS overdrive': 'Red Llama', 'TDA2030A amfi': 'TDA2030A Power Amp', 'EL84 lambalı amfi': 'EL84 Tube Amp', 'Blues Sürücü': 'Bluesbreaker', 'Bas Sürücüsü': 'Bass Overdrive', 'JFET Ön Kat': 'JFET Preamp', 'Oktav Halka': 'Octave Up', 'Kesik Fuzz': 'Gated Fuzz', 'Bobinli Wah': 'Cry Baby', 'Bas Tiz EQ': 'Baxandall EQ', 'Yüksek Kazanç Kafa': 'High Gain Head', 'Cam Temiz Amfi': 'Clean Tube Amp', 'Bas Amfisi': 'Bass Amp', 'Analog delay': 'Analog Delay', 'Auto-wah': 'Auto-Wah', 'Oktav fuzz': 'Octave Fuzz', 'Bit kırıcı': 'Bitcrusher', 'Kompresör': 'Compressor', 'Kabin': '4x12 Cabinet', 'Kabin IR': 'Cabinet IR', 'Formül': 'Formula', 'İngiliz Kafa': 'British Head', 'Modern Metal Kafa': 'Modern Metal Head', 'Açık Kabin 1x12': '1x12 Open Back', 'Radyo Hoparlörü': '1x8 Speaker', 'Bant Yankısı': 'Tape Echo', 'Ping-pong': 'Ping-Pong Delay', 'Slapback': 'Slapback Echo', 'Yaylı Reverb': 'Spring Reverb', 'Plaka Reverb': 'Plate Reverb', 'Parıltı': 'Shimmer Reverb', 'Kara Delik': 'Ambient Reverb', 'Döner Hoparlör': 'Rotary Speaker', 'Uzay Vibe': 'Uni-Vibe', 'On İki Telli': '12-String', 'Dilimleyici': 'Slicer', 'Armoni': 'Harmonizer', 'Alt Oktav': 'Octaver', 'Robot': 'Ring Modulator', 'Synth Lead': 'Guitar Synth', 'Telefon': 'Telephone', 'Rastgele Filtre': 'Sample & Hold', 'Grafik EQ': 'Graphic EQ', 'Parametrik EQ': 'Parametric EQ', 'Gürültü Kapısı': 'Noise Gate', 'Limitör': 'Limiter', 'Uzun Ses': 'Sustainer', 'Ses Düzeyi': 'Volume', 'Geniş Stereo': 'Stereo Widener'};
/* Pedal yüzündeki yazılar İngilizcedir. ETIKET eski kayıtlardaki Türkçe adları çevirir; OZEL gerçeğinde başka yazan pedallar */
const ETIKET = { KAZANÇ: 'GAIN', SES: 'VOLUME', TON: 'TONE', BAS: 'BASS', ORTA: 'MID', TİZ: 'TREBLE', FİLTRE: 'FILTER', SÜRÜŞ: 'DRIVE', KARIŞIM: 'MIX', Kazanç: 'Gain', Ses: 'Volume', Ton: 'Tone', Bas: 'Bass', Orta: 'Mid', Tiz: 'Treble', Parıltı: 'Shimmer', Dönüş: 'Spin', Oktav: 'Octave', 'Alt oktav': 'Sub Octave', Genişlik: 'Width', 'Alt kesim': 'Low Cut', 'Üst kesim': 'High Cut', 'Uzatma eşiği': 'Sustain', Sol: 'Left', Sağ: 'Right', '1,6 kHz': '1.6 kHz', '3,2 kHz': '3.2 kHz', '6,4 kHz': '6.4 kHz' };
const OZEL = { 'Tube Screamer': { SES: 'LEVEL' }, 'Distortion+': { SES: 'OUTPUT' }, 'Bass Overdrive': { KARIŞIM: 'BLEND' } };
/* Dijital blok ayarlarının pedal yüzündeki adları; düzenleyicide Türkçe kalırlar */
const YUZAD = { enst: { pno: 'Piano', arp: 'Harp', koro: 'Choir', org: 'Organ', yay: 'Strings', can: 'Bells', vln: 'Violin', vla: 'Viola', clo: 'Cello', trp: 'Trumpet', tbn: 'Trombone', sax: 'Saxophone', vib: 'Vibrato', dry: 'Guitar', sus: 'Sustain', ton: 'Tone', oct: 'Octave', sens: 'Threshold', level: 'Volume' }, gain: { gain: 'Gain', pan: 'Pan' }, filter: { freq: 'Freq', q: 'Q', gain: 'Gain' }, shape: { drive: 'Drive', bias: 'Bias', level: 'Level', mix: 'Mix' }, tube: { drive: 'Drive', sag: 'Sag', bias: 'Bias', level: 'Level' }, tone: { bas: 'Bass', mid: 'Mid', treb: 'Treble' }, crush: { bits: 'Bits', rate: 'Rate', mix: 'Mix' }, comp: { thr: 'Threshold', ratio: 'Ratio', att: 'Attack', rel: 'Release', make: 'Makeup' }, gate: { thr: 'Threshold', rel: 'Release' }, delay: { time: 'Time', fb: 'Feedback', tone: 'Tone', mix: 'Mix', pong: 'Ping-Pong' }, chorus: { rate: 'Rate', depth: 'Depth', base: 'Delay', fb: 'Feedback', mix: 'Mix' }, phaser: { rate: 'Rate', depth: 'Depth', fb: 'Feedback', mix: 'Mix' }, trem: { rate: 'Rate', depth: 'Depth', sq: 'Square', st: 'Stereo' }, ring: { freq: 'Freq', mix: 'Mix' }, pitch: { semi: 'Interval', mix: 'Mix' }, reverb: { size: 'Decay', damp: 'Tone', pre: 'Pre-Delay', mix: 'Mix' }, cab: { mix: 'Mix', level: 'Level', ab: 'Mic A/B', lo: 'Low Cut', hi: 'High Cut' }, code: { a: 'A', b: 'B', c: 'C', mix: 'Mix' } };
const etiket = (tpl, q) => { const f = n => (Object.hasOwn(OZEL, tpl) && OZEL[tpl][n]) || (Object.hasOwn(ETIKET, n) ? ETIKET[n] : n);
  if (q.sch && CIR.some(c => c[0] === tpl && tpl !== 'Boş devre')) for (const p of q.sch.parts) if (['P', 'S', 'SD'].includes(p.k) && p.name) p.name = f(p.name); if (q.blocks) for (const b of q.blocks) for (const k in b.ad) b.ad[k] = f(b.ad[k]); return q; };
for (const c of CIR) etiket(c[0], { sch: c[2] });
const cp = x => JSON.parse(JSON.stringify(x)); let uid = Date.now().toString(36), un = 0; const id = () => uid + (un++).toString(36);
const circuit = i => ({ id: id(), kind: 'circuit', on: true, name: CIR[i][0], color: CIR[i][1], sch: cp(CIR[i][2]), trim: CIR[i][4], os: CIR[i][5] || 2, ...(CIR[i][6] !== undefined ? { cab: { t: CIR[i][6], lv: 0 } } : {}) });
const digital = i => etiket(DIG[i][0], { id: id(), kind: 'digital', on: true, name: DIG[i][0], color: DIG[i][1], blocks: DIG[i][2]().map(b => ({ ...b, id: id(), p: Object.fromEntries(Object.entries(PE.BLOCKS[b.type].p).map(([k, D]) => [k, b.p[k] ?? D.def])) })), lfo: cp(DIG[i][5]?.lfo || [{ rate: 1, shape: 0 }, { rate: 0.2, shape: 1 }]), trim: DIG[i][5]?.trim || 0, os: DIG[i][5]?.os || 2 });
return { YUZAD, ETIKET, etiket, CIR, DIG, COL, CATS, CAT, OLD, circuit, digital, id, cp };
})();
if (typeof module !== 'undefined') module.exports = LIB;
