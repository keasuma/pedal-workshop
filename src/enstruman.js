/* Gitardan enstrüman: çalınan notaları (tek ses ya da akor) canlı tanır, seçilen enstrümanlarla yeniden çalar.
   Sesin perde resmi (Ozet) 5 ms'de bir küçük bir sinir ağına (Ag) verilir; ağ hangi notaların çaldığını söyler. */
const N0 = 38, N1 = 88; // tanınan aralık: D2 - E6
/* Nota bulucunun gördüğü resim: kısa pencere, uzun pencere 32 ms öncesi ve çok kısa pencere; perdeye göre eşit aralıklı */
const OK = 216;
class Ozet {
  constructor(f2) {
    this.f2 = f2; this.n = 2048; this.fft = new FFT(2048); this.re = new Float64Array(2048); this.im = new Float64Array(2048); this.y = new Float32Array(2048); this.w = 0; const pen = L => Float64Array.from({ length: L }, (_, i) => { const u = i / L; return (u < 0.65 ? 0.5 - 0.5 * Math.cos(Math.PI * u / 0.65) : 0.5 + 0.5 * Math.cos(Math.PI * (u - 0.65) / 0.35)) * 4 / L; });
    this.pa = pen(Math.round(0.043 * f2)); this.pb = pen(Math.round(0.085 * f2)); this.ix = Float64Array.from({ length: OK }, (_, k) => 72 * Math.pow(2, k / 36) / f2 * 2048); this.h = Array.from({ length: 6 }, () => new Float32Array(OK)); this.hi = 0; this.o = new Float32Array(4 * OK + 2); this.pc = pen(Math.round(0.021 * f2)); this.m = new Float32Array(6); this.e = new Float32Array(OK); this.a = new Float32Array(OK); this.b = new Float32Array(OK);
  }
  al(v) { this.y[this.w] = v; this.w = (this.w + 1) & 2047; }
  oku(ms) { // her atlamada bir kez
    const { re, im, y, w, pa, pb, pc, ix, o, a, b, e } = this, H = this.h[this.hi]; re.fill(0); im.fill(0); this.hi = (this.hi + 1) % 6; this.e.set(H);
    for (let i = 0, L = pa.length; i < L; i++) re[i] = y[(w - L + i + 2048) & 2047] * pa[i]; for (let i = 0, L = pb.length; i < L; i++) im[i] = y[(w - L + i + 2048) & 2047] * pb[i]; this.fft.run(re, im); let mx = 1e-7;
    for (let k = 0; k < OK; k++) {
      const p = ix[k], j = p | 0, t = p - j; let A = 0, B = 0; for (let q = j; q < j + 2; q++) { const c = q === j ? 1 - t : t, n = 2048 - q, ar = (re[q] + re[n]) / 2, ai = (im[q] - im[n]) / 2, br = (im[q] + im[n]) / 2, bi = (re[n] - re[q]) / 2; A += c * Math.sqrt(ar * ar + ai * ai); B += c * Math.sqrt(br * br + bi * bi); }
      H[k] = A; b[k] = B; if (A > mx) mx = A; if (B > mx) mx = B;
    }
    re.fill(0); im.fill(0); for (let i = 0, L = pc.length; i < L; i++) re[i] = y[(w - L + i + 2048) & 2047] * pc[i]; this.fft.run(re, im);
    for (let k = 0; k < OK; k++) { const p = ix[k], j = p | 0, t = p - j, A = (1 - t) * Math.sqrt(re[j] * re[j] + im[j] * im[j]) + t * Math.sqrt(re[j + 1] * re[j + 1] + im[j + 1] * im[j + 1]); a[k] = A; if (A > mx) mx = A; }
    const f = v => { const q = 1 + Math.log10(v / mx + 1e-6) / 2.5; return q < 0 ? 0 : q > 1.2 ? 1.2 : q; }; for (let k = 0; k < OK; k++) { o[k] = f(H[k]); o[OK + k] = f(b[k]); o[2 * OK + k] = f(e[k]); o[3 * OK + 1 + k] = f(a[k]); } o[3 * OK] = Math.min(1, ms / 150); this.mx = mx; const q = Math.log10(mx / (this.m[this.hi] + 1e-6)) * 0.5 + 0.5; this.m[this.hi] = mx; o[4 * OK + 1] = q < 0 ? 0 : q > 1.2 ? 1.2 : q; return o;
  }
}
/* base64 çözücü: ses işleyicisinde (AudioWorklet) atob yok */
const coz64 = s => { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', T = new Uint8Array(128); for (let i = 0; i < 64; i++) T[A.charCodeAt(i)] = i; const n = s.replace(/=+$/, '').length, b = new Uint8Array(n * 3 >> 2); for (let i = 0, k = 0, v = 0, t = 0; i < n; i++) { v = v << 6 | T[s.charCodeAt(i)]; t += 6; if (t >= 8) { t -= 8; b[k++] = v >> t & 255; } } return b; };
/* Küçük bir sinir ağı: 866 giriş, iki ara katman, olanları aklında tutan bir GRU katmanı; çıkışta 51 notanın "çalıyor" ve "yeni vuruldu" olasılıkları.
   Ağırlıklar notaagi.js içinde (eğitim: arac/nota-egitim) */
class Ag {
  constructor() {
    const b = coz64(NOTA_AGI.w); const dv = new DataView(b.buffer), [D, B, A, G] = NOTA_AGI.k; let p = 0;
    const mat = (r, q) => { const sc = [], w = new Float32Array(q * r); for (let i = 0; i < r; i++, p += 4) sc.push(dv.getFloat32(p, true)); for (let i = 0; i < r; i++) for (let j = 0; j < q; j++) w[j * r + i] = dv.getInt8(p++) * sc[i]; return { q, r, w }; }, vek = n => { const c = new Float32Array(n); for (let i = 0; i < n; i++, p += 4) c[i] = dv.getFloat32(p, true); return c; };
    this.b = mat(B, D); this.bb = vek(B); this.yb = new Float32Array(B); this.a = mat(A, B); this.ab = vek(A); this.x = mat(3 * G, A); this.h = mat(3 * G, G); this.xb = vek(3 * G); this.hb = vek(3 * G); this.o = mat(102, G + A); this.ob = vek(102);
    this.G = G; this.A = A; this.ya = new Float32Array(A); this.yx = new Float32Array(3 * G); this.yh = new Float32Array(3 * G); this.s = new Float32Array(G + A); this.y = new Float32Array(102);
  }
  sifirla() { this.s.fill(0); }
  carp({ q, r, w }, x, c, y) { // y = W x + c, dört sütun birden
    y.set(c); let a = -1, b = -1, d = -1; for (let j = 0; j < q; j++) { if (x[j] === 0) continue; if (a < 0) a = j; else if (b < 0) b = j; else if (d < 0) d = j; else { const A = x[a], B = x[b], C = x[d], E = x[j], p = a * r, s = b * r, t = d * r, u = j * r; for (let i = 0; i < r; i++) y[i] += A * w[p + i] + B * w[s + i] + C * w[t + i] + E * w[u + i]; a = b = d = -1; } }
    for (const j of [a, b, d]) if (j >= 0) { const v = x[j], o = j * r; for (let i = 0; i < r; i++) y[i] += v * w[o + i]; }
  }
  hesap(x) {
    const { G, A, ya, yb, yx, yh, s, y } = this, sg = v => 1 / (1 + Math.exp(-v)); this.carp(this.b, x, this.bb, yb); for (let i = 0; i < yb.length; i++) if (yb[i] < 0) yb[i] = 0; this.carp(this.a, yb, this.ab, ya); for (let i = 0; i < A; i++) if (ya[i] < 0) ya[i] = 0;
    this.carp(this.x, ya, this.xb, yx); this.carp(this.h, s, this.hb, yh);
    for (let i = 0; i < G; i++) { const r = sg(yx[i] + yh[i]), z = sg(yx[G + i] + yh[G + i]); s[i] = (1 - z) * Math.tanh(yx[2 * G + i] + r * yh[2 * G + i]) + z * s[i]; }
    for (let i = 0; i < A; i++) s[G + i] = ya[i]; this.carp(this.o, s, this.ob, y); for (let i = 0; i < 102; i++) y[i] = sg(y[i]); return y;
  }
}
/* Karar eşikleri. Vuruş yakınken (tz ms ya da ağ vuruş sezdiyse) ac, hiz; değilse ga ve gec adım. yv, yt: çalan notanın yeniden vurulması; yl, yr: ağ az emin olsa da (yl) notanın gücü 32 ms içinde yr katına çıktıysa yeniden vurulmuş sayılır. kap, kn: susma */
const PR = { ac: 0.7, sur: 1, hiz: 0.85, es: 0.5, vr: 0.6, yv: 0.9, yt: 0.8, yb: 14, kap: 0.08, kn: 8, gec: 7, ara: 14, tz: 100, ga: 0.75, yu: 0.15, ty: 0.7, yl: 0.25, yr: 1.4 };
class Notalar {
  constructor(fs) {
    this.fs = fs; this.hop = Math.max(64, Math.round(0.0053 * fs / 32) * 32); this.c = 0; this.dk = Math.max(1, Math.round(fs / 12000)); this.f2 = fs / this.dk; this.dc = 0; this.lz = [0, 0, 0]; this.lk = 1 - Math.exp(-2 * Math.PI * 2600 / fs);
    this.oz = new Ozet(this.f2); this.ag = new Ag(); this.st = Array.from({ length: 128 }, () => ({ on: 0, k: 0, off: 0, age: 999, u: 0 })); this.e1 = 0; this.fast = 0; this.slow = 0; this.since = fs; this.vurus = 0; this.ev = [];
    const L = this.oz.pa; this.dolu = new Float64Array(L.length + 1); for (let i = 1; i <= L.length; i++) this.dolu[i] = this.dolu[i - 1] + L[L.length - i] / 2; // pencerenin vuruştan sonra dolan payı
  }
  /* Bir örnek al. Olaylar this.ev'e yazılır: [1, nota, genlik] başladı, [0, nota] bitti */
  push(v, sens) {
    const z = this.lz; let q = v; for (let i = 0; i < 3; i++) q = z[i] += (q - z[i]) * this.lk; if (++this.dc >= this.dk) { this.dc = 0; this.oz.al(q); }
    const d = v - this.e1; this.e1 = v; const a = Math.abs(d); this.fast += (a - this.fast) * (a > this.fast ? 0.05 : 0.004); this.slow += (this.fast - this.slow) * 0.0009; this.since++;
    if (this.fast > this.slow * 2.1 + 2e-4 && this.since > 0.045 * this.fs) { this.since = 0; this.vurus++; }
    if (++this.c < this.hop) return false; this.c = 0; this.izle(sens); return this.ev.length > 0;
  }
  /* Notanın o anki ve 32 ms önceki gücü (harmoniklerinden) */
  guc(m, H) { let e = 0; const b = (m - 38) * 3 + 1.08; for (const h of [0, 36, 57.06, 72, 83.59, 93.06]) { const k = Math.round(b + h); let v = 0; for (let i = Math.max(0, k - 1); i <= k + 1 && i < OK; i++) v = Math.max(v, H[i]); e += v * v; } return Math.sqrt(e); }
  basla(m, ms) { const s = this.st[m], n = Math.min(this.dolu.length - 1, Math.round(ms * this.f2 / 1000)); s.on = 1; s.age = s.off = s.k = 0; this.ev.push([1, m, this.guc(m, this.oz.h[(this.oz.hi + 5) % 6]) / Math.max(0.3, this.dolu[n])]); }
  izle(sens) {
    const ms = this.since / this.fs * 1000, st = this.st, x = this.oz.oku(ms); if (this.oz.mx < db(sens)) { this.ag.sifirla(); for (let m = N0; m <= N1; m++) { const s = st[m]; s.k = 0; if (s.on) { s.on = 0; this.ev.push([0, m]); } } return; }
    const p = this.p = this.ag.hesap(x), H = this.oz.h[(this.oz.hi + 5) % 6], art = m => this.guc(m, H) / (this.guc(m, this.oz.e) + 1e-9); let yeni = false;
    for (let m = N0; m <= N1; m++) { // q: çalıyor, u: yeni vuruldu. Vuruş yokken ya da nota yeni susmuşken daha çok kanıt istenir
      const s = st[m], q = p[m - N0], u = p[m - N0 + 51]; s.age++; s.u = Math.max(u, s.u * 0.9); const taze = ms < PR.tz || s.u > PR.yu; s.k = q > (taze ? PR.ac : PR.ga) ? s.k + 1 : 0;
      if (s.on) { if (q < PR.kap) { if (++s.off > PR.kn) { s.on = s.age = 0; this.ev.push([0, m]); } } else s.off = 0; if (s.on && s.age > PR.yb && (u > (ms < 70 ? PR.yt : PR.yv) || (u > PR.yl && art(m) > PR.yr)) && q > PR.es) { this.basla(m, ms); yeni = true; } }
      else if (taze ? (u > PR.vr && q > PR.es) || (s.age > PR.ara && (s.k >= PR.sur || q > PR.hiz)) : s.k >= PR.gec && s.age > PR.ara) { this.basla(m, ms); yeni = true; }
    }
    if (yeni) for (let m = N0; m <= N1; m++) if (!st[m].on && p[m - N0] > PR.ty) this.basla(m, ms); // birlikte çalınanlar birlikte başlar
  }
}
/* Vurmalı ve telli sesler: her kısmi ses kendi sönümüyle çınlayan bir rezonatör */
const CALGI = ['piyano', 'arp', 'can', 'koro', 'org', 'yayli'];
class Tel {
  constructor(tur, m, v, fs, ton) {
    this.tur = tur; this.m = m; this.on = true; this.t = 0; this.son = 0; const f0 = 440 * Math.pow(2, (m - 69) / 12), l = [], add = (f, a, t60) => { if (f < 0.42 * fs && a > 1e-5) l.push([f, a, t60]); }, rn = Math.random;
    if (tur === 0) { // piyano: çekiç sertliği vuruşla artar, her tel çifti önce hızlı sonra yavaş söner
      const B = 0.00035 * Math.pow(2, (m - 60) / 11), T = 13 * Math.pow(2, -(m - 36) / 15), fc = (700 + 2600 * v * v + 900 * v) * (0.45 + 1.3 * ton) * Math.pow(2, (m - 60) / 40), K = Math.min(26, 9000 / f0);
      for (let k = 1; k <= K; k++) { const f = k * f0 * Math.sqrt(1 + B * k * k), a = Math.abs(Math.sin(Math.PI * k / 8.2)) * (m < 46 && k === 1 ? 0.6 : 1) / Math.pow(k, m < 60 ? 0.95 : 0.95 + (m - 60) * 0.03) * Math.exp(-f / fc) * 2.4, d = T / (1 + 0.32 * (k - 1)); add(f, a * 0.72, d * 0.42); add(f * (1 + 0.00035 * (rn() - 0.3)), a * 0.3, d * 1.25); }
      const g = 0.16 * v; for (const [f, t] of [[92, .11], [147, .09], [211, .07], [338, .05], [610, .03]]) add(f * (0.97 + 0.06 * rn()), g, t);
    } else if (tur === 1) { // arp: ortadan çekilen yumuşak tel
      const T = 6.5 * Math.pow(2, -(m - 40) / 24), K = Math.min(16, 8000 / f0), fc = (1500 + 2600 * v) * (0.4 + 1.3 * ton);
      for (let k = 1; k <= K; k++) { const f = k * f0 * Math.sqrt(1 + 0.00006 * k * k), a = Math.abs(Math.sin(Math.PI * k * 0.45)) / Math.pow(k, 1.3) * Math.exp(-f / fc) * 1.7; add(f * (1 + 0.0003 * rn()), a, T / (1 + 0.5 * (k - 1))); }
      add(185, 0.07 * v, .08); add(330, 0.05 * v, .05); add(f0 * 2.76, 0.05 * v, .06);
    } else for (const [r, a, t] of [[1, 1, 4.2], [2, .28, 3], [2.997, .34, 1.9], [4.18, .2, 1.1], [5.43, .13, .7], [6.79, .09, .4], [8.21, .06, .25]]) { const a2 = a * (r > 1 ? 0.3 + 1.4 * ton : 1), T = t * Math.pow(2, -(m - 72) / 24); add(f0 * r, a2 * 0.6, T); add(f0 * r * 1.0009, a2 * 0.4, T); }
    const n = this.n = l.length; this.c1 = new Float64Array(n); this.c2 = new Float64Array(n); this.y1 = new Float64Array(n); this.y2 = new Float64Array(n); this.g = Math.pow(v, 1.25) * [0.2, 0.17, 0.15][tur];
    l.forEach(([f, a, t], i) => { const r = Math.pow(10, -3 / (t * fs)), w = 2 * Math.PI * f / fs; this.c1[i] = 2 * r * Math.cos(w); this.c2[i] = -r * r; this.y2[i] = -a * Math.sin(w); });
    const p = 0.5 + (m - 60) / 90 * (tur ? 1 : 0.8); this.gl = Math.cos(clamp(p, .15, .85) * Math.PI / 2) * 1.3; this.gr = Math.sin(clamp(p, .15, .85) * Math.PI / 2) * 1.3; this.dm = 1; this.fs = fs; this.zar = 0;
  }
  birak(s) { this.on = false; this.dm = Math.pow(10, -3 / (s * this.fs)); }
  run(out, L, R, s, N, k) {
    const { n, c1, c2, y1, y2 } = this; out.fill(0, 0, N);
    for (let j = 0; j < n; j++) { const a = c1[j], b = c2[j]; let p = y1[j], q = y2[j]; for (let i = 0; i < N; i++) { const y = a * p + b * q; q = p; p = y; out[i] += y; } y1[j] = Math.abs(p) < 1e-12 ? 0 : p; y2[j] = Math.abs(q) < 1e-12 ? 0 : q; }
    let e = 0; const at = 1 / (0.0012 * this.fs); for (let i = 0; i < N; i++) { this.zar = Math.min(1, this.zar + at); this.g *= this.dm; const y = out[i] * this.g * this.zar; e = Math.max(e, Math.abs(y)); L[s + i] += y * this.gl * k; R[s + i] += y * this.gr * k; }
    this.t += N; this.son = e; return e > 2e-5 || this.t < 0.05 * this.fs;
  }
}
/* Süren sesler: harmoniklerinden kurulan tek periyotluk dalga, birkaç kişilik toplulukla okunur */
const DT = 2048;
/* Yaylı gövdeleri: [merkez, genişlik, güç] çınlamalar. 6 keman, 7 viyola, 8 çello */
const GOVDE = { 6: [[285, 45, 1], [470, 80, 1.1], [1050, 320, 1], [1750, 450, .8], [2900, 800, 1.3]], 7: [[225, 40, 1], [370, 70, 1.1], [780, 240, .9], [1350, 380, .6], [2200, 650, .8]], 8: [[105, 28, .9], [190, 45, 1.2], [330, 90, .9], [700, 220, .5], [1500, 480, .3]] };
/* Üflemeliler: 9 trompet, 10 trombon, 11 saksofon. Gerçek kayıtların harmonik güçlerinden çıkarıldı: köşe frekansı, eğim, perde kayması, soluk */
const UFLE = { 9: { fc: 1050, ft: 1400, n: 3.6, kay: 28, sol: .05, bas: .3, vd: 24 }, 10: { fc: 360, ft: 640, n: 3, kay: 34, sol: .05, bas: .25, vd: 18 }, 11: { fc: 2300, ft: 2600, n: 2.6, kay: 55, sol: .16, bas: .75, vd: 30 } };
const ufle = (t, f, k, fc) => (f / (f + 60)) / Math.sqrt(1 + Math.pow(f / fc, 2 * UFLE[t].n)) * (t === 11 ? (0.17 + 0.83 / (1 + Math.pow(f / 520, 2))) * Math.pow(10, 3.2 * Math.sin(k * 2.4 + 1) / 20) : 1);
class Ses {
  constructor(tur, m, v, fs, ton, fft) {
    this.tur = tur; this.m = m; this.on = true; this.fs = fs; this.t = 0; this.e = 0; this.rl = 0; this.son = 0; const alt = tur === 4 ? 2 : 1, f0 = 440 * Math.pow(2, (m - 69) / 12) / alt, re = new Float64Array(DT), im = new Float64Array(DT), H = Math.min(DT / 2 - 1, 0.4 * fs / f0 | 0, 220); let P = 0;
    const res = (f, l) => { let a = 0.012; for (const [c, b, g] of l) a += g / (1 + ((f - c) / b) ** 2); return a; }, AH = [[760, 110, 1], [1180, 130, .55], [2750, 260, .16], [3500, 350, .09]], OO = [[370, 90, 1], [820, 110, .22], [2500, 260, .03]];
    for (let k = 1; k <= H; k++) {
      const f = k * f0; let a;
      if (tur === 3) a = (res(f, AH) * ton + res(f, OO) * (1 - ton) + (k === 1 ? 0.25 : 0)) / Math.pow(k, 0.55);
      else if (tur === 4) { if (k !== 1 && k & 1) continue; const h = k / 2; a = (k === 1 ? 0.3 : ({ 1: 1, 2: .75, 3: .3, 4: .5, 5: .1, 6: .22, 8: .32 * (0.4 + ton), 10: .1 * ton, 12: .14 * ton, 16: .16 * ton }[h] || 0)) * Math.exp(-f / 9000); }
      else if (tur > 8) a = ufle(tur, f, k, (UFLE[tur].fc + UFLE[tur].ft * ton) * (0.75 + 0.45 * v)); else if (tur > 5) a = Math.pow(k, tur === 8 ? -1 : -0.8) * (0.16 + res(f, GOVDE[tur])) * Math.exp(-f / (1800 + 6500 * ton));
      else a = Math.pow(k, -1.15) * Math.exp(-f / (900 + 5000 * ton * ton)) * (1 + 0.8 / (1 + ((f - 520) / 160) ** 2));
      const q = tur === 3 ? k * k * 0.37 : Math.random() * 6.28; re[k] = a * Math.cos(q); im[k] = a * Math.sin(q); P += a * a / 2;
    }
    if (tur > 8) { // koyu dalga: ses açılırken parlaklık arkadan gelir
      const r2 = new Float64Array(DT), i2 = new Float64Array(DT), u = UFLE[tur]; for (let k = 1; k <= H; k++) { const o = ufle(tur, k * f0, k, u.fc * 0.42) / (ufle(tur, k * f0, k, (u.fc + u.ft * ton) * (0.75 + 0.45 * v)) + 1e-9), z = Math.min(1, o); r2[k] = re[k] * z; i2[k] = im[k] * z; } fft.run(r2, i2, true); this.w2 = new Float32Array(DT + 1); const g2 = DT / Math.sqrt(P || 1); for (let i = 0; i <= DT; i++) this.w2[i] = r2[i % DT] * g2; this.u = u;
    }
    fft.run(re, im, true); this.w = new Float32Array(DT + 1); const g = DT / Math.sqrt(P || 1); for (let i = 0; i <= DT; i++) this.w[i] = re[i % DT] * g;
    this.K = tur > 5 ? 1 : tur === 4 ? 2 : 4; const K = this.K; this.ph = Float64Array.from({ length: K }, () => Math.random() * DT); this.dt = Float64Array.from({ length: K }, (_, i) => (tur === 4 ? [1.5, -1.5] : tur === 3 ? [-9, -3, 4, 10] : [-11, -4, 5, 12])[i] + (tur === 4 ? 0 : (Math.random() - .5) * 3)); this.vb = Float64Array.from({ length: K }, () => Math.random() * 6.28); this.vr = Float64Array.from({ length: K }, () => 4.7 + Math.random() * 1.2);
    this.inc = f0 * DT / fs; this.g = (tur === 4 ? 0.6 + 0.4 * v : Math.pow(v, 0.8)) * [0, 0, 0, 0.045, 0.045, 0.042, 0.15, 0.15, 0.16, 0.13, 0.14, 0.13][tur]; this.at = [0, 0, 0, 0.045, 0.018, 0.07, 0.025, 0.028, 0.032, 0.014, 0.02, 0.013][tur]; if (tur > 5) { this.dt[0] = (Math.random() - .5) * 4; this.vr[0] = [5.8, 5.5, 5.1, 5.3, 5, 5.2][tur - 6]; } this.nz = 0; this.nl = 0; this.lv = 1;
  }
  birak(s) { this.on = false; this.rl = s; }
  run(out, L, R, s, N, k, vib = .5) {
    const { K, w, ph, dt, vb, vr, fs, tur } = this, sn = this.t / fs, u = this.u, w2 = this.w2, vd = u ? u.vd * vib * Math.min(1, Math.max(0, sn - 0.3) * 2.5) : tur > 5 ? 52 * vib * Math.min(1, Math.max(0, sn - 0.18) * 3.2) : tur === 4 ? 0 : (tur === 3 ? 16 : 9) * Math.min(1, Math.max(0, sn - 0.25) * 2), hd = (this.on ? this.lv : 0) * (1 + (this.yen || 0) * Math.exp(-sn / .08)) * (u ? (1 + .12 * vib * Math.sin(vb[0] + .8) * Math.min(1, sn)) * (1 + .14 * Math.exp(-sn / .09)) : tur > 5 ? 1 + .22 * vib * Math.sin(vb[0] * 1.0 + .8) * Math.min(1, sn) + .06 * Math.sin(sn * 2.3 + this.m) : 1), c = 1 - Math.exp(-1 / (fs * (this.on ? this.at : this.rl / 4.5))); let e = this.e;
    for (let j = 0; j < K; j++) {
      vb[j] += 2 * Math.PI * vr[j] * N / fs; const d = this.inc * Math.pow(2, (dt[j] + vd * Math.sin(vb[j]) - (u ? u.kay * Math.exp(-sn / .022) : 0)) / 1200), p = (j + 0.5) / K, gl = Math.cos(p * Math.PI / 2) * this.g * k, gr = Math.sin(p * Math.PI / 2) * this.g * k; let q = ph[j]; e = this.e;
      for (let i = 0; i < N; i++) { e += (hd - e) * c; const a = q | 0, t = q - a; let y = w[a] + (w[a + 1] - w[a]) * t; if (u) { const z = Math.min(1, e * e); y = y * z + (w2[a] + (w2[a + 1] - w2[a]) * t) * (1 - z); } y *= e; L[s + i] += y * gl; R[s + i] += y * gr; q += d; if (q >= DT) q -= DT; } ph[j] = q;
    }
    if (tur !== 5) { const nk = (u ? (sn < 0.06 ? u.bas : u.sol) : tur > 5 ? (sn < 0.1 ? 0.55 : 0.09) : tur === 3 ? 0.10 : sn < 0.09 ? 0.35 : 0.012) * this.g * k; for (let i = 0; i < N; i++) { const z = Math.random() - .5; this.nz += (z - this.nz) * 0.3; this.nl += (this.nz - this.nl) * 0.09; const y = (this.nz - this.nl) * nk * e; L[s + i] += y; R[s + i] += y; } }
    this.e = e; this.son = e * this.g; this.t += N; return this.on || e > 0.0006;
  }
}
const CK = { pno: 0, arp: 1, can: 2, koro: 3, org: 4, yay: 5, vln: 6, vla: 7, clo: 8, trp: 9, tbn: 10, sax: 11 };
class Enstruman {
  constructor(fs) { this.fs = fs; this.nt = new Notalar(fs); this.fft = new FFT(DT); this.v = []; this.tmp = new Float32Array(128); this.bas = null; }
  tus(tur, m, v, ton, s) { // aynı tuşa yeniden basılınca eskisi susar; süren seslerde kısa bir boşluk ve vurgu olur, yoksa yeni vuruş duyulmaz
    let yen = 0; for (const q of this.v) if (q.tur === tur && q.m === m) { if (tur > 2 && q.e > 0.3) yen = tur > 5 ? 0.5 : 0.35; q.birak(tur === 1 || tur === 2 ? 0.25 : tur > 5 ? 0.02 : tur > 2 ? 0.05 : 0.12); } const l = this.v.filter(q => q.tur === tur); if (l.length > 9) { let k = l[0]; for (const q of l) if (q.son < k.son) k = q; this.v.splice(this.v.indexOf(k), 1); }
    const y = tur < 3 ? new Tel(tur, m, v, this.fs, ton) : new Ses(tur, m, v, this.fs, ton, this.fft); y.yen = yen; this.v.push(y);
  }
  /* p: her enstrümanın seviyesi, dry: gitar, sus: uzatma, ton: parlaklık, sens: eşik, oct: oktav, level */
  run(L, R, s, N, p) {
    const { nt } = this, oc = Math.round(p.oct) * 12, lv = db(p.level), ac = Object.keys(CK).filter(k => p[k] > 0.005);
    for (let i = s; i < s + N; i++) if (nt.push((L[i] + R[i]) * 0.5, p.sens)) { for (const [on, m, a] of nt.ev) {
      if (on) { const v = clamp((20 * Math.log10(a + 1e-9) + 52) / 40, 0.18, 1); for (const k of ac) this.tus(CK[k], m + oc, v, p.ton, p.sus); }
      else for (const q of this.v) if (q.on && q.m === m + oc) q.birak([0.12 + 5 * p.sus * p.sus, 0.6 + 7 * p.sus, 1 + 6 * p.sus, 0.35 + 5 * p.sus * p.sus, 0.14 + 3 * p.sus * p.sus, 0.4 + 5 * p.sus * p.sus, .12 + 3 * p.sus * p.sus, .14 + 3 * p.sus * p.sus, .18 + 3 * p.sus * p.sus, .1 + 2.5 * p.sus * p.sus, .12 + 2.5 * p.sus * p.sus, .1 + 2.5 * p.sus * p.sus][q.tur]); } nt.ev.length = 0; }
    for (let i = s; i < s + N; i++) { L[i] *= p.dry; R[i] *= p.dry; }
    const g = {}; for (const k in CK) g[CK[k]] = p[k] * p[k] * lv; this.v = this.v.filter(q => q.run(this.tmp, L, R, s, N, g[q.tur], p.vib));
  }
}
