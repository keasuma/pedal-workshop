/* Nota bulucunun gördüğü resim: kısa pencere, uzun pencere ve çok kısa pencere; perdeye göre eşit aralıklı */
const OK = 216;
class Ozet {
  constructor(f2) {
    this.f2 = f2; this.n = 2048; this.fft = new FFT(2048); this.re = new Float64Array(2048); this.im = new Float64Array(2048); this.y = new Float32Array(2048); this.w = 0; const pen = L => Float64Array.from({ length: L }, (_, i) => { const u = i / L; return (u < 0.65 ? 0.5 - 0.5 * Math.cos(Math.PI * u / 0.65) : 0.5 + 0.5 * Math.cos(Math.PI * (u - 0.65) / 0.35)) * 4 / L; });
    this.pa = pen(Math.round(0.043 * f2)); this.pb = pen(Math.round(0.085 * f2)); this.ix = Float64Array.from({ length: OK }, (_, k) => 72 * Math.pow(2, k / 36) / f2 * 2048); this.h = Array.from({ length: 6 }, () => new Float32Array(OK)); this.hi = 0; this.o = new Float32Array(3 * OK + 2); this.pc = pen(Math.round(0.021 * f2)); this.m = new Float32Array(6); this.e = new Float32Array(OK); this.a = new Float32Array(OK); this.b = new Float32Array(OK);
  }
  al(v) { this.y[this.w] = v; this.w = (this.w + 1) & 2047; }
  oku(ms) { // her atlamada bir kez
    const { re, im, y, w, pa, pb, pc, ix, o, a, b } = this, H = this.h[this.hi]; re.fill(0); im.fill(0); this.hi = (this.hi + 1) % 6; this.e.set(H);
    for (let i = 0, L = pa.length; i < L; i++) re[i] = y[(w - L + i + 2048) & 2047] * pa[i]; for (let i = 0, L = pb.length; i < L; i++) im[i] = y[(w - L + i + 2048) & 2047] * pb[i]; this.fft.run(re, im); let mx = 1e-7;
    for (let k = 0; k < OK; k++) {
      const p = ix[k], j = p | 0, t = p - j; let A = 0, B = 0; for (let q = j; q < j + 2; q++) { const c = q === j ? 1 - t : t, n = 2048 - q, ar = (re[q] + re[n]) / 2, ai = (im[q] - im[n]) / 2, br = (im[q] + im[n]) / 2, bi = (re[n] - re[q]) / 2; A += c * Math.sqrt(ar * ar + ai * ai); B += c * Math.sqrt(br * br + bi * bi); }
      H[k] = A; b[k] = B; if (A > mx) mx = A; if (B > mx) mx = B;
    }
    re.fill(0); im.fill(0); for (let i = 0, L = pc.length; i < L; i++) re[i] = y[(w - L + i + 2048) & 2047] * pc[i]; this.fft.run(re, im);
    for (let k = 0; k < OK; k++) { const p = ix[k], j = p | 0, t = p - j, A = (1 - t) * Math.sqrt(re[j] * re[j] + im[j] * im[j]) + t * Math.sqrt(re[j + 1] * re[j + 1] + im[j + 1] * im[j + 1]); a[k] = A; if (A > mx) mx = A; }
    const f = v => { const q = 1 + Math.log10(v / mx + 1e-6) / 2.5; return q < 0 ? 0 : q > 1.2 ? 1.2 : q; }; for (let k = 0; k < OK; k++) { o[k] = f(H[k]); o[OK + k] = f(b[k]); o[2 * OK + k] = f(a[k]); } o[3 * OK] = Math.min(1, ms / 150); this.mx = mx; const q = Math.log10(mx / (this.m[this.hi] + 1e-6)) * 0.5 + 0.5; this.m[this.hi] = mx; o[3 * OK + 1] = q < 0 ? 0 : q > 1.2 ? 1.2 : q; return o;
  }
}
