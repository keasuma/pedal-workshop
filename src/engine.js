/* Ses motoru. DOM kullanmaz: AudioWorklet içinde, arayüzde (analiz için) ve Node testlerinde aynı dosya çalışır. */
const PE = (() => {
'use strict';
const VT = 0.02585, TI = 3, TS = 0.05;

/*MODELLER*/
const lexp = (v, s) => { const a = v / s; return a > 80 ? Math.exp(80) * (a - 79) : Math.exp(a); };
const dexp = (v, s) => Math.exp(Math.min(80, v / s)) / s;
/* Newton adımını üstel bölgede sınırlar (SPICE pnjlim mantığı). */
const plim = (vn, vo, s, vc) => {
  if (vn > vc && vn - vo > 2 * s) return vo >= vc ? vo + s * Math.log(1 + (vn - vo) / s) : vc;
  return vn;
};
const vcrit = (s, Is) => s * Math.log(s / (1.414 * Is));

/* ---------- Lineer olmayan elemanlar: ev(v,o,f,J,np), lim(yeni,eski,o) ---------- */
class DiodePort {
  constructor() { this.m = 1; this.up = []; this.dn = []; }
  add(md, rev) {
    const s = md.n * VT;
    (rev ? this.dn : this.up).push([md.Is, s, vcrit(s, md.Is), 0]);
    if (md.bv) (rev ? this.up : this.dn).push([1e-6, 0.05, md.bv + 0.4, md.bv]);
  }
  ev(v, o, f, J, np) {
    const x = v[o], { up, dn } = this; let i = 1e-12 * x, g = 1e-12;
    for (let k = 0; k < up.length; k++) { const d = up[k], s = d[1], a = (x - d[3]) / s, e = a < -40 ? 0 : Math.exp(a > 80 ? 80 : a); i += d[0] * ((a > 80 ? e * (a - 79) : e) - (d[3] ? 0 : 1)); g += d[0] * e / s; }
    for (let k = 0; k < dn.length; k++) { const d = dn[k], s = d[1], a = (-x - d[3]) / s, e = a < -40 ? 0 : Math.exp(a > 80 ? 80 : a); i -= d[0] * ((a > 80 ? e * (a - 79) : e) - (d[3] ? 0 : 1)); g += d[0] * e / s; }
    f[o] = i; J[o * np + o] = g;
  }
  lim(a, b, o) {
    for (const d of this.up) a[o] = plim(a[o], b[o], d[1], d[2]);
    for (const d of this.dn) a[o] = -plim(-a[o], -b[o], d[1], d[2]);
  }
}
class Bjt { // uçlar: vbe, vbc ; akımlar: ib (b→e), ic (c→e)
  constructor(m) { this.m = 2; this.p = m.pnp ? -1 : 1; this.md = m; this.vt = VT * (m.n || 1); this.vc = vcrit(this.vt, m.Is); }
  ev(v, o, f, J, np) {
    const { Is, bf, br } = this.md, VT = this.vt, p = this.p, a = p * v[o] / VT, b = p * v[o + 1] / VT, ea = a < -40 ? 0 : Math.exp(a > 80 ? 80 : a), eb = b < -40 ? 0 : Math.exp(b > 80 ? 80 : b);
    const F = Is * ((a > 80 ? ea * (a - 79) : ea) - 1), R = Is * ((b > 80 ? eb * (b - 79) : eb) - 1), gF = Is * ea / VT, gR = Is * eb / VT;
    f[o] = p * (F / bf + R / br); f[o + 1] = p * (F - R * (1 + 1 / br));
    J[o * np + o] = gF / bf + 1e-12; J[o * np + o + 1] = gR / br;
    J[(o + 1) * np + o] = gF; J[(o + 1) * np + o + 1] = -gR * (1 + 1 / br) - 1e-12;
  }
  lim(a, b, o) { const p = this.p; for (let k = o; k < o + 2; k++) a[k] = p * plim(p * a[k], p * b[k], this.vt, this.vc); }
}
class Jfet { // uçlar: vgs, vds ; akımlar: ig (g→s), id (d→s)
  constructor(m) { this.m = 2; this.md = m; this.b = m.idss / (m.vp * m.vp); this.vc = vcrit(VT, 1e-14); }
  ev(v, o, f, J, np) {
    const { vp } = this.md, B = this.b; let vgs = v[o], vds = v[o + 1], sg = 1;
    if (vds < 0) { sg = -1; vgs -= vds; vds = -vds; }
    const vo = vgs + vp; let i = 0, gm = 0, gd = 0; const L = 1 + 0.01 * vds;
    if (vo > 0) {
      if (vds >= vo) { i = B * vo * vo; gm = 2 * B * vo; } else { i = B * vds * (2 * vo - vds); gm = 2 * B * vds; gd = 2 * B * (vo - vds); }
      gd = gd * L + 0.01 * i; gm *= L; i *= L;
    }
    f[o] = 1e-14 * (lexp(v[o], VT) - 1); J[o * np + o] = 1e-14 * dexp(v[o], VT) + 1e-12; J[o * np + o + 1] = 0;
    f[o + 1] = sg * i;
    J[(o + 1) * np + o] = sg * gm; J[(o + 1) * np + o + 1] = (sg > 0 ? gd : gd + gm) + 1e-10;
  }
  lim(a, b, o) { a[o] = plim(a[o], b[o], VT, this.vc); a[o] = b[o] + clamp(a[o] - b[o], -3, 3); }
}
class Mosfet { // uçlar: vgs, vds ; akımlar: gövde diyodu (s→d yönünde ters), id
  constructor(m) { this.m = 2; this.md = m; }
  ev(v, o, f, J, np) {
    const { vth, k, lam = 0.01 } = this.md; let vgs = v[o], vds = v[o + 1], sg = 1;
    if (vds < 0) { sg = -1; vgs -= vds; vds = -vds; }
    // eşik altı yumuşatma
    const s = 0.05, u = (vgs - vth) / s, vo = u > 40 ? u * s : s * Math.log1p(Math.exp(u)), dvo = u > 40 ? 1 : 1 / (1 + Math.exp(-u));
    let i, gm, gd;
    if (vds >= vo) { i = k / 2 * vo * vo; gm = k * vo; gd = 0; } else { i = k * vds * (vo - vds / 2); gm = k * vds; gd = k * (vo - vds); }
    const L = 1 + lam * vds; gd = gd * L + lam * i; gm *= dvo * L; i *= L;
    f[o] = 0; J[o * np + o] = 0; J[o * np + o + 1] = 0;
    const x = -v[o + 1], s2 = 1.2 * VT;
    f[o + 1] = sg * i - 1e-12 * (lexp(x, s2) - 1);
    J[(o + 1) * np + o] = sg * gm; J[(o + 1) * np + o + 1] = (sg > 0 ? gd : gd + gm) + 1e-12 * dexp(x, s2) + 1e-10;
  }
  lim(a, b, o) { a[o] = b[o] + clamp(a[o] - b[o], -2, 2); a[o + 1] = -plim(-a[o + 1], -b[o + 1], 1.2 * VT, 0.65); }
}
class Triode { // uçlar: vgk, vpk ; akımlar: ig, ip (Koren modeli)
  constructor(m) { this.m = 2; this.md = m; }
  ev(v, o, f, J, np) {
    const { mu, ex, kg, kp, kvb } = this.md, g = v[o], p = v[o + 1], b = (o + 1) * np + o; let i = 0, dg = 0, dp = 0;
    if (p > 0) {
      const S = Math.sqrt(kvb + p * p), x = kp * (1 / mu + g / S), E = Math.exp(x > 40 ? 40 : x), l = x > 40 ? x : Math.log1p(E), z = E / (1 + E), e = p / kp * l;
      if (e > 1e-30) { i = 2 * Math.pow(e, ex) / kg; const q = ex * i / e; dg = q * p * z / S; dp = q * (l / kp - p * p * g * z / (S * S * S)); }
    }
    f[o + 1] = i + p * 1e-9; J[b] = dg; J[b + 1] = dp + 1e-9;
    const s = 0.12, q = 2e-6; // ızgara akımı
    const y = q * dexp(g, s); f[o] = g > 9.6 ? q * lexp(g, s) : y * s; J[o * np + o] = y; J[o * np + o + 1] = 0;
  }
  lim(a, b, o) { a[o] = plim(a[o], b[o], 0.12, 0.6); a[o] = b[o] + clamp(a[o] - b[o], -5, 5); a[o + 1] = b[o + 1] + clamp(a[o + 1] - b[o + 1], -80, 80); }
}
class Neg { // P kanallı parçalar: N kanal modelinin aynası
  constructor(d) { this.d = d; this.m = d.m; }
  ev(v, o, f, J, np) { const m = this.m; for (let i = o; i < o + m; i++) v[i] = -v[i]; this.d.ev(v, o, f, J, np); for (let i = o; i < o + m; i++) { v[i] = -v[i]; f[i] = -f[i]; } }
  lim(a, b, o) { const m = this.m; for (let i = o; i < o + m; i++) { a[i] = -a[i]; b[i] = -b[i]; } this.d.lim(a, b, o); for (let i = o; i < o + m; i++) { a[i] = -a[i]; b[i] = -b[i]; } }
}
class Pentode { // uçlar: vg1k, vg2k, vpk ; akımlar: ig1, ig2, ip (Koren)
  constructor(m) { this.m = 3; this.md = m; }
  ev(v, o, f, J, np) {
    const md = this.md, g = v[o], s = v[o + 1], p = v[o + 2], q = 5e-6, r0 = o * np + o, r1 = r0 + np, r2 = r1 + np; let ip = 0, ig = 0, pg = 0, ps = 0, pp = 0, sg = 0;
    if (s > 0) {
      const x = md.kp * (1 / md.mu + g / s), E = Math.exp(x > 40 ? 40 : x), l = x > 40 ? x : Math.log1p(E), z = E / (1 + E), e = s / md.kp * l, c = g + s / md.mu;
      if (e > 1e-30) { const i = 2 * Math.pow(e, md.ex) / md.kg, u = p > 0 ? p / md.kvb : 0, t = Math.atan(u), d = md.ex * i / e * t; ip = i * t; pg = d * z; ps = d * (l / md.kp - g * z / s); if (p >= 0) pp = i / md.kvb / (1 + u * u); }
      if (c > 0) { const h = Math.sqrt(c) / md.kg2; ig = c * h; sg = 1.5 * h; }
    }
    const eg = q * dexp(g, 0.15); f[o] = g > 12 ? q * lexp(g, 0.15) : eg * 0.15; f[o + 1] = ig + s * 1e-9; f[o + 2] = ip + p * 1e-9;
    J[r0] = eg; J[r0 + 1] = J[r0 + 2] = 0; J[r1] = sg; J[r1 + 1] = sg / md.mu + 1e-9; J[r1 + 2] = 0; J[r2] = pg; J[r2 + 1] = ps; J[r2 + 2] = pp + 1e-9;
  }
  lim(a, b, o) { a[o] = plim(a[o], b[o], 0.15, 0.6); a[o] = b[o] + clamp(a[o] - b[o], -10, 10); for (let k = 1; k < 3; k++) a[o + k] = b[o + k] + clamp(a[o + k] - b[o + k], -100, 100); }
}
class PowerOut { // güç çıkışı: akım sınırı ve beslemeden çekilen akım. uçlar: x-çıkış (iki kez); akımlar: V-→çıkış, V+→V-
  constructor(ro, I) { this.m = 2; this.g = 1 / ro; this.I = I; this.s = Math.min(0.01, I / 50); }
  ev(v, o, f, J, np) {
    const u = v[o], t = Math.tanh(u * this.g / this.I), i = this.I * t + u * 1e-4, d = this.g * (1 - t * t) + 1e-4, a = i / this.s, s = this.s;
    f[o] = i; J[o * np + o] = d; J[o * np + o + 1] = 0; const e = a > 40 ? 1 : 1 / (1 + Math.exp(-a));
    f[o + 1] = a > 40 ? i : s * Math.log1p(Math.exp(a)); J[(o + 1) * np + o] = d * e; J[(o + 1) * np + o + 1] = 0;
  }
  lim(a, b, o) { if (Math.abs(b[o]) > this.I / this.g && a[o] * b[o] < 0) a[o] = 0; a[o + 1] = a[o]; }
}
class Ota { // uçlar: vd, bias-V- ; akımlar: çıkış, bias
  constructor() { this.m = 2; this.s = 2 * VT; this.vc = vcrit(this.s, 1e-15); }
  ev(v, o, f, J, np) {
    const s = this.s, ib = 1e-15 * lexp(v[o + 1], s), g = 1e-15 * dexp(v[o + 1], s), t = Math.tanh(v[o] / (2 * VT));
    f[o] = ib * t; J[o * np + o] = ib * (1 - t * t) / (2 * VT); J[o * np + o + 1] = g * t; f[o + 1] = ib; J[(o + 1) * np + o] = 0; J[(o + 1) * np + o + 1] = g + 1e-12;
  }
  lim(a, b, o) { a[o + 1] = plim(a[o + 1], b[o + 1], this.s, this.vc); }
}
class Vactrol { // uçlar: LED, LDR ; LDR direnci LED akımını gecikmeyle izler
  constructor(m) { this.m = 2; this.md = m; this.s = 2 * VT; this.vc = vcrit(this.s, 1e-15); this.g = 1e-7; }
  goal(i) { return 1e-7 + Math.min(1 / this.md.rmin, 1 / this.md.r1 * Math.pow(Math.max(0, i) * 1e3, this.md.ex)); }
  ev(v, o, f, J, np) { f[o] = 1e-15 * (lexp(v[o], this.s) - 1); J[o * np + o] = 1e-15 * dexp(v[o], this.s) + 1e-12; J[o * np + o + 1] = 0; f[o + 1] = v[o + 1] * this.g; J[(o + 1) * np + o] = 0; J[(o + 1) * np + o + 1] = this.g; }
  lim(a, b, o) { a[o] = plim(a[o], b[o], this.s, this.vc); }
  post(f, o, fs) { const t = this.goal(f[o]); this.g += (t - this.g) / ((t > this.g ? this.md.on : this.md.off) * fs); }
}
class Slew { // op-amp giriş katı: hız sınırı
  constructor(gm, I) { this.m = 1; this.gm = gm; this.I = I; }
  ev(v, o, f, J, np) { const t = Math.tanh(this.gm * v[o] / this.I); f[o] = -this.I * t; J[o * np + o] = -this.gm * (1 - t * t) - 1e-12; }
  /* doygun bölgeden karşı yöne atlayan adım sıfırda durdurulur; oradan Newton tek yönlü yakınsar */
  lim(a, b, o) { if (Math.abs(b[o]) > this.I / this.gm && a[o] * b[o] < 0) a[o] = 0; }
}
class Rail { // op-amp çıkışı besleme raylarına dayanınca
  constructor(hi, lo) { this.m = 1; this.hh = hi; this.hl = lo; this.span = 9; this.rail(9); }
  rail(span) { this.span = span; this.h = Math.max(0.05, span / 2 - this.hh); this.l = Math.max(0.05, span / 2 - this.hl); }
  ev(v, o, f, J, np) {
    const s = 0.03, x = v[o] - this.h, y = -v[o] - this.l, q = 1e-6;
    const a = x < -1.2 ? 0 : dexp(x, s), b = y < -1.2 ? 0 : dexp(y, s); // iki uçtan yalnız yakın olan hesaplanır
    f[o] = q * ((x > 2.4 ? lexp(x, s) : a * s) - (y > 2.4 ? lexp(y, s) : b * s)); J[o * np + o] = q * (a + b);
  }
  lim(a, b, o) { a[o] = plim(a[o], b[o], 0.03, this.h + 0.08); a[o] = -plim(-a[o], -b[o], 0.03, this.l + 0.08); }
}
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

/* ---------- Pot eğrileri ---------- */
function taper(t, k) { t = clamp(t, 0, 1); return k === 'log' ? (Math.pow(81, t) - 1) / 80 : k === 'ters' ? 1 - (Math.pow(81, 1 - t) - 1) / 80 : t; }

/* ---------- Devre: net listesinden simülatör ----------
   net = { n: düğüm sayısı (0=şase), parts:[{id,k,n:[düğümler],v,m,t,taper}], supply }
   k: R C L D Q J M T U A P(pot) S(anahtar) SD V I(giriş) O(çıkış) */
class Circuit {
  constructor(net, fs) {
    this.net = net; this.fs = fs; this.ctl = {}; this.probe = 0;
    for (const p of net.parts) if (p.k === 'P' || p.k === 'S' || p.k === 'SD') this.ctl[p.id] = p.t;
    this.stamp(); this.setup(); this.dc(); this.build(this.fs); this.settle();
  }
  /* Sürekli zaman tanımı: iletkenlikler, reaktif elemanlar, kaynaklar, lineer olmayan uçlar */
  stamp() {
    let N = this.net.n; const G = [], caps = [], inds = [], src = [], ports = [], devs = [], diodes = {}, rails = [];
    const g = (a, b, y) => { G.push([a, a, y], [b, b, y], [a, b, -y], [b, a, -y]); };
    const dev = (d, list) => { devs.push({ d, o: ports.length }); for (const q of list) ports.push(q); };
    this.inR = 0; this.inN = 0; this.outN = 0; this.vsrc = []; this.posts = []; const stiff = new Set([0]); for (const p of this.net.parts) if (p.k === 'V') stiff.add(p.n[0]);
    const core = (md, ip, im, out, vp, vn, rout) => {
      const x = N++, C = 30e-12, gm = 2 * Math.PI * md.gbw * C, I = md.sr * C;
      G.push([x, x, gm / md.a0]); caps.push({ a: x, b: 0, c: C, be: 1 });
      if (md.imax) dev(new PowerOut(rout, md.imax), [{ s: [[x, 1], [out, -1]], a: vn, b: out }, { s: [[x, 1], [out, -1]], a: vp, b: vn }]);
      else { G.push([out, out, 1 / rout], [out, x, -1 / rout]); if (md.iq) g(vp, vn, md.iq / 12); }
      if (md.track !== undefined) im = x;
      if (md.sr / this.fs > 60) G.push([x, ip, -gm], [x, im, gm]);
      else dev(new Slew(gm, I), [{ s: [[ip, 1], [im, -1]], a: x, b: 0 }]);
      const r = new Rail(md.hi, md.lo); rails.push({ r, vp, vn, dyn: !stiff.has(vp) || !stiff.has(vn) });
      dev(r, [{ s: [[x, 1], [vp, -0.5], [vn, -0.5]], a: x, b: 0 }]);
    };
    for (const p of this.net.parts) {
      const n = p.n, two = (a, b, c, d) => ({ s: [[a, 1], [b, -1]], a: c, b: d });
      switch (p.k) {
        case 'R': g(n[0], n[1], 1 / Math.max(0.01, p.v)); break;
        case 'C': if (n[0] !== n[1]) caps.push({ a: n[0], b: n[1], c: p.v }); break;
        case 'L': g(n[0], n[1], 1e-9); if (n[0] !== n[1]) inds.push({ a: n[0], b: n[1], l: p.v }); break;
        case 'D': {
          if (n[0] === n[1]) break;
          const rev = n[0] > n[1], a = rev ? n[1] : n[0], b = rev ? n[0] : n[1], key = a + '_' + b;
          if (!diodes[key]) { diodes[key] = new DiodePort(); dev(diodes[key], [two(a, b, a, b)]); }
          diodes[key].add(MODELS.D[p.m] || MODELS.D['1N4148'], rev); break;
        }
        case 'Q': dev(new Bjt((p.mo || MODELS.Q[p.m])), [two(n[0], n[2], n[0], n[2]), two(n[0], n[1], n[1], n[2])]); break;
        case 'J': dev((p.mo || MODELS.J[p.m]).pch ? new Neg(new Jfet((p.mo || MODELS.J[p.m]))) : new Jfet((p.mo || MODELS.J[p.m])), [two(n[0], n[2], n[0], n[2]), two(n[1], n[2], n[1], n[2])]); break;
        case 'M': dev((p.mo || MODELS.M[p.m]).pch ? new Neg(new Mosfet((p.mo || MODELS.M[p.m]))) : new Mosfet((p.mo || MODELS.M[p.m])), [two(n[0], n[2], n[0], n[2]), two(n[1], n[2], n[1], n[2])]); break;
        case 'T': dev(new Triode(MODELS.T[p.m]), [two(n[0], n[2], n[0], n[2]), two(n[1], n[2], n[1], n[2])]); break;
        case 'U': { const md = MODELS.U[p.m]; g(n[0], n[1], 1 / md.rin); core(md, n[0], n[1], n[2], n[3], n[4], 75); break; }
        case 'A': { // LM386: 0:+ 1:- 2:çıkış 3:V+ 4:GND 5:pin1 6:pin8
          const md = MODELS.A[p.m], q = 1 / 15000;
          g(n[0], n[4], 1 / 50000); g(n[1], n[4], 1 / 50000); g(n[5], n[6], 1 / 1350);
          G.push([n[6], n[6], 1 / 150], [n[6], n[1], -1 / 150]);
          G.push([n[5], n[5], q], [n[5], n[2], -q / 2], [n[5], n[3], q / 4]);
          core(md, n[0], n[5], n[2], n[3], n[4], md.ro); break;
        }
        case 'W': { // güç amfileri: 0:+ 1:- 2:çıkış 3:V+ 4:V-
          const md = MODELS.W[p.m];
          if (!md.gain) { g(n[0], n[1], 1 / 1e6); core(md, n[0], n[1], n[2], n[3], n[4], md.ro); break; }
          // sabit kazançlı: çıkış = V+/2 + kazanç·(+ − −); köprü çıkışlılarda orta nokta 0 V, salınım iki katı
          const ref = N++, vn = md.btl ? N++ : n[4]; g(n[0], n[4], 1 / md.rin); g(n[1], n[4], 1 / md.rin);
          G.push([ref, ref, 1], [ref, n[0], -md.gain], [ref, n[1], md.gain]); if (!md.btl) G.push([ref, n[3], -0.5], [ref, n[4], -0.5]);
          if (md.btl) G.push([vn, vn, 1], [vn, n[3], 1], [vn, n[4], -2]);
          core({ ...md, track: 1 }, ref, 0, n[2], n[3], vn, md.ro); break;
        }
        case 'Y': g(n[0], n[1], 1 / 26000); dev(new Ota(), [{ s: [[n[0], 1], [n[1], -1]], a: n[4], b: n[2] }, two(n[3], n[4], n[3], n[4])]); G.push([n[2], n[2], 1e-8]); break;
        case 'Z': { const md = MODELS.Z[p.m]; dev(new Mosfet(md), [two(n[0], n[3], n[0], n[3]), two(n[1], n[3], n[1], n[3])]); dev(new Neg(new Mosfet(md)), [two(n[0], n[2], n[0], n[2]), two(n[1], n[2], n[1], n[2])]); break; }
        case 'K': dev(new Pentode(MODELS.K[p.m]), [two(n[0], n[2], n[0], n[2]), two(n[3], n[2], n[3], n[2]), two(n[1], n[2], n[1], n[2])]); break;
        case 'OC': { const d = new Vactrol(MODELS.OC[p.m]); dev(d, [two(n[0], n[1], n[0], n[1]), two(n[2], n[3], n[2], n[3])]); this.posts.push([d, ports.length - 2]); break; }
        case 'B': { const md = MODELS.B[p.m], c = clamp(p.c ?? 1, 0, 1), y = 1 / (md.r * (1 + 8 * (1 - c) * (1 - c))), E = md.v * (0.6 + 0.43 * Math.pow(c, 0.6)); if (n[0] === n[1]) break; g(n[0], n[1], y); this.vsrc.push([n[0], E * y], [n[1], -E * y]); break; }
        case 'H': { // hoparlör: Re + Le + mekanik rezonans
          const md = MODELS.H[p.m], a = N++, b = N++, w = 2 * Math.PI * md.f0; g(n[0], a, 1 / md.re); inds.push({ a, b, l: md.le }); g(a, b, 1 / (md.re * 15)); if (md.qe) { g(b, n[1], md.qe / (md.re * md.qm)); caps.push({ a: b, b: n[1], c: md.qe / (w * md.re) }); inds.push({ a: b, b: n[1], l: md.re / (w * md.qe) }); } else g(b, n[1], 100); break;
        }
        case 'PU': { const md = MODELS.PU[p.m], a = N++; g(n[0], a, 1 / md.r); inds.push({ a, b: n[1], l: md.l }); g(a, n[1], 1 / 2e6); caps.push({ a: n[1], b: 0, c: md.c }); break; }
        case 'X': case 'XC': { // ideal trafo (iki jiratör) + sargı dirençleri + mıknatıslanma bobini
          const md = MODELS[p.k][p.m], tr = (p1, p2, s1, s2, q) => { const x = N++, k = 1e-3; G.push([p1, x, k], [p2, x, -k], [s1, x, -k * q], [s2, x, k * q], [x, p1, -k], [x, p2, k], [x, s1, k * q], [x, s2, -k * q], [x, x, 1e-9]); }, a = N++, s = N++;
          if (p.k === 'X') { g(n[0], a, 1 / md.rp); g(n[2], s, 1 / md.rs); inds.push({ a, b: n[1], l: md.lp }); g(a, n[1], 1 / md.rc); tr(a, n[1], s, n[3], md.n); }
          else { const b = N++; g(n[0], a, 2 / md.rp); g(n[2], b, 2 / md.rp); g(n[3], s, 1 / md.rs); inds.push({ a, b, l: md.lp }); g(a, b, 1 / md.rc); tr(a, n[1], n[1], b, 1); tr(a, n[1], s, n[4], md.n / 2); } break;
        }
        case 'RG': { // regülatör: 0 giriş, 1 GND, 2 çıkış
          const md = MODELS.RG[p.m]; if (md.inv) { const y = 1 / 55; G.push([n[2], n[2], y], [n[2], n[0], y], [n[2], n[1], -2 * y], [n[0], n[2], y], [n[0], n[0], y], [n[0], n[1], -2 * y]); break; }
          const ref = N++; g(ref, n[1], 1); this.vsrc.push([ref, md.v], [n[1], -md.v]); core({ gbw: 1e6, sr: 1e8, a0: 1e4, hi: md.drop, lo: 0, imax: md.imax, track: 1 }, ref, 0, n[2], n[0], n[1], 0.1); break;
        }
        case 'V': { const a = n[0]; G.push([a, a, 1]); this.vsrc.push([a, p.v]); break; }
        case 'I': this.inN = n[0]; this.inR = Math.max(1, p.v); G.push([n[0], n[0], 1 / this.inR]); break;
        case 'O': this.outN = n[0]; G.push([n[0], n[0], 1e-6]); break;
      }
    }
    for (let i = 1; i < N; i++) G.push([i, i, 1e-10]);
    Object.assign(this, { N, G, caps, inds, ports, devs, rails });
  }
  setup() {
    const np = this.np = this.ports.length, ns = this.ns = this.caps.length + this.inds.length;
    this.v = new Float64Array(np); this.vn = new Float64Array(np); this.v1 = new Float64Array(np); this.t = new Float64Array(ns); this.f = new Float64Array(np); this.J = new Float64Array(np * np);
    this.p = new Float64Array(np); this.M = new Float64Array(np * (np + 1)); this.st = new Float64Array(ns); this.cg = new Float64Array(ns); this.cr = new Float64Array(ns);
    this.dyn = this.rails.filter(r => r.dyn); this.nr = np + 2 + ns + this.dyn.length; this.nc = ns + 2; this.H = new Float64Array(this.nr * this.nc); this.K = new Float64Array(this.nr * np);
  }
  ctlG() { // potlar ve anahtarlar
    const L = [], g = (a, b, y) => L.push([a, a, y], [b, b, y], [a, b, -y], [b, a, -y]);
    for (const p of this.net.parts) {
      const t = this.ctl[p.id], n = p.n;
      if (p.k === 'P') { const x = taper(t, p.taper); g(n[0], n[1], 1 / (p.v * x + 1)); g(n[1], n[2], 1 / (p.v * (1 - x) + 1)); }
      else if (p.k === 'S') g(n[0], n[1], t > 0.5 ? 10 : 1e-10);
      else if (p.k === 'SD') { g(n[0], n[1], t > 0.5 ? 1e-10 : 10); g(n[0], n[2], t > 0.5 ? 10 : 1e-10); }
    }
    return L;
  }
  /* Matrisi ters çevirip örnek başına kullanılacak küçük matrisleri çıkarır */
  build(fs, dc) {
    const N = this.N, m = N - 1, h = 1 / fs, W = 2 * m, S = new Float64Array(m * W), add = (a, b, y) => { if (a && b) S[(a - 1) * W + b - 1] += y; };
    for (const [a, b, y] of this.G) add(a, b, y);
    for (const [a, b, y] of this.ctlG()) add(a, b, y);
    const cg = [], cr = [];
    for (const c of this.caps) { const th = c.be || dc ? 1 : 0.52, y = c.c / (th * h); cg.push(y); cr.push((1 - th) / th); add(c.a, c.a, y); add(c.b, c.b, y); add(c.a, c.b, -y); add(c.b, c.a, -y); }
    for (const c of this.inds) { const th = dc ? 1 : 0.52, y = Math.min(1e4, th * h / c.l); cg.push(y); cr.push(y / th); add(c.a, c.a, y); add(c.b, c.b, y); add(c.a, c.b, -y); add(c.b, c.a, -y); }
    for (let i = 0; i < m; i++) S[i * W + m + i] = 1;
    for (let c = 0; c < m; c++) {
      let pi = c, pv = Math.abs(S[c * W + c]);
      for (let r = c + 1; r < m; r++) { const q = Math.abs(S[r * W + c]); if (q > pv) { pv = q; pi = r; } }
      if (!(pv > 1e-30)) throw new Error('tekil');
      if (pi !== c) for (let k = 0; k < W; k++) { const t = S[c * W + k]; S[c * W + k] = S[pi * W + k]; S[pi * W + k] = t; }
      const iv = 1 / S[c * W + c]; for (let k = c; k < W; k++) S[c * W + k] *= iv;
      for (let r = 0; r < m; r++) if (r !== c) { const q = S[r * W + c]; if (q !== 0) for (let k = c; k < W; k++) S[r * W + k] -= q * S[c * W + k]; }
    }
    const inv = (a, b) => a && b ? S[(a - 1) * W + m + b - 1] : 0;
    this.inv = inv;
    const { np, ns, nr, nc } = this, rows = [];
    for (const q of this.ports) rows.push(q.s);
    rows.push([[this.outN, 1]], [[this.probe, 1]]);
    for (const c of this.caps) rows.push([[c.a, 1], [c.b, -1]]);
    for (const c of this.inds) rows.push([[c.a, 1], [c.b, -1]]);
    for (const q of this.dyn) rows.push([[q.vp, 1], [q.vn, -1]]);
    const cols = [];
    for (const c of this.caps) cols.push([[c.a, 1], [c.b, -1]]);
    for (const c of this.inds) cols.push([[c.a, -1], [c.b, 1]]);
    cols.push([[this.inN, 1 / this.inR]], this.vsrc);
    const dot = (r, c) => { let s = 0; for (const [a, x] of r) for (const [b, y] of c) s += x * y * inv(a, b); return s; };
    for (let i = 0; i < nr; i++) {
      for (let j = 0; j < nc; j++) this.H[i * nc + j] = dot(rows[i], cols[j]);
      for (let j = 0; j < np; j++) this.K[i * np + j] = dot(rows[i], [[this.ports[j].a, -1], [this.ports[j].b, 1]]);
    }
    this.cg.set(cg); this.cr.set(cr); this.cols = cols;
  }
  /* v = p + K f(v) denklemini Newton ile çözer */
  newton(max) {
    const { np, v, vn, f, J, p, K, M, devs } = this, W = np + 1, nd = devs.length; let it = 0;
    for (; it < max; it++) {
      for (let i = 0; i < nd; i++) devs[i].d.ev(v, devs[i].o, f, J, np);
      for (let i = 0, r = 0, ki = 0; i < np; i++, r += W, ki += np) { // M = I - K J, sağ taraf p + K (f - J v)
        let b = p[i];
        for (let q = 0; q < nd; q++) {
          const o = devs[q].o, m = devs[q].d.m;
          if (m === 1) { const k = K[ki + o], j = k * J[o * W]; M[r + o] = -j; b += k * f[o] - j * v[o]; }
          else if (m === 2) {
            const k0 = K[ki + o], k1 = K[ki + o + 1], a = o * W, c = a + np, j0 = k0 * J[a] + k1 * J[c], j1 = k0 * J[a + 1] + k1 * J[c + 1];
            M[r + o] = -j0; M[r + o + 1] = -j1; b += k0 * f[o] + k1 * f[o + 1] - j0 * v[o] - j1 * v[o + 1];
          } else { const e = o + m; for (let c = o; c < e; c++) { let jc = 0; for (let t = o; t < e; t++) jc += K[ki + t] * J[t * np + c]; M[r + c] = -jc; b += K[ki + c] * f[c] - jc * v[c]; } }
        }
        M[r + i] += 1; M[r + np] = b;
      }
      for (let c = 0, cw = 0; c < np; c++, cw += W) {
        let pi = cw, pv = Math.abs(M[cw + c]);
        for (let r = cw + W; r < np * W; r += W) { const q = Math.abs(M[r + c]); if (q > pv) { pv = q; pi = r; } }
        if (pi !== cw) for (let k = c; k < W; k++) { const t = M[cw + k]; M[cw + k] = M[pi + k]; M[pi + k] = t; }
        const iv = 1 / M[cw + c];
        for (let r = cw + W; r < np * W; r += W) { const q = M[r + c] * iv; if (q !== 0) for (let k = c + 1; k < W; k++) M[r + k] -= q * M[cw + k]; }
        M[cw + c] = iv;
      }
      for (let r = np - 1; r >= 0; r--) { const w = r * W; let s = M[w + np]; for (let k = r + 1; k < np; k++) s -= M[w + k] * vn[k]; vn[r] = s * M[w + r]; }
      for (let i = 0; i < nd; i++) devs[i].d.lim(vn, v, devs[i].o);
      let e = 0; const damp = it > 26 ? 0.2 : it > 12 ? 0.5 : 1;
      for (let i = 0; i < np; i++) { const d = vn[i] - v[i], a = d < 0 ? -d : d; if (!(a <= e)) e = a; vn[i] = d; }
      if (e < 1e-4) { // doğrusallaştırılmış akımlarla bitir
        for (let q = 0; q < nd; q++) {
          const o = devs[q].o, m = devs[q].d.m, a = o * W;
          if (m === 1) f[o] += J[a] * vn[o];
          else if (m === 2) { const b = a + np; f[o] += J[a] * vn[o] + J[a + 1] * vn[o + 1]; f[o + 1] += J[b] * vn[o] + J[b + 1] * vn[o + 1]; }
          else { const e = o + m; for (let t = o; t < e; t++) for (let c = o; c < e; c++) f[t] += J[t * np + c] * vn[c]; }
        }
        for (let i = 0; i < np; i++) v[i] += vn[i];
        return it;
      }
      for (let i = 0; i < np; i++) v[i] += damp * vn[i];
    }
    for (let i = 0; i < nd; i++) devs[i].d.ev(v, devs[i].o, f, J, np);
    return it;
  }
  volt(a, st, vin, k) { let s = 0; const { cols, inv, ports, f, ns } = this;
    for (let j = 0; j < cols.length; j++) { const w = j < ns ? st[j] : j === ns ? vin : k; if (w) for (const [b, y] of cols[j]) s += inv(a, b) * y * w; }
    for (let j = 0; j < ports.length; j++) s += f[j] * (inv(a, ports[j].b) - inv(a, ports[j].a)); return s; }
  /* Çalışma noktası: kaynakları kademeli açar */
  dc() {
    this.build(1e-7, true); const { np, nc, ns, H } = this, z = new Float64Array(ns); this.v.fill(0); this.dcOk = true;
    const spans = this.rails.map(({ vp, vn }) => { this.f.fill(0); return Math.max(0, this.volt(vp, z, 0, 1) - this.volt(vn, z, 0, 1)); });
    for (let s = 1; s <= 20; s++) {
      const k = s / 20; this.rails.forEach(({ r }, i) => r.rail(spans[i] * k));
      for (let i = 0; i < np; i++) this.p[i] = H[i * nc + ns + 1] * k;
      if (np) { const it = this.newton(200); if (s === 20 && it >= 200) this.dcOk = false; }
    }
    for (let q = 0; q < (this.dyn.length || this.posts.length ? 30 : 0); q++) {
      for (const e of this.dyn) { const t = Math.max(0.1, this.volt(e.vp, z, 0, 1) - this.volt(e.vn, z, 0, 1)); e.r.rail(e.r.span + (t - e.r.span) * 0.5); }
      for (const [d, o] of this.posts) d.g += (d.goal(this.f[o]) - d.g) * 0.5;
      for (let i = 0; i < np; i++) this.p[i] = H[i * nc + ns + 1]; if (np && this.newton(200) >= 200) this.dcOk = false;
    }
    this.nodeV = new Float64Array(this.N); for (let a = 1; a < this.N; a++) this.nodeV[a] = this.volt(a, z, 0, 1);
    this.v1.set(this.v); this.dcJ = this.J.slice();
  }
  settle() { // reaktif elemanları çalışma noktasına getir
    const V = this.nodeV, c = this.caps.length;
    this.caps.forEach((q, i) => { this.st[i] = this.cg[i] * (V[q.a] - V[q.b]); });
    this.inds.forEach((q, i) => { let s = 0; const m = this.np + 2 + c + i; s = 1e4 * (V[q.a] - V[q.b]); this.st[c + i] = s; });
  }
  rebuild() { this.build(this.fs); }
  satir(i, vin) { const { np, ns, nc, H, K, f, st } = this, o = i * nc, q = i * np; let s = H[o + ns] * vin + H[o + ns + 1]; for (let j = 0; j < ns; j++) s += H[o + j] * st[j]; for (let j = 0; j < np; j++) s += K[q + j] * f[j]; return s; }
  step(vin) {
    const { np, ns, nc, H, p, f, st, cg, cr, v, v1, t } = this, c = this.caps.length;
    for (let i = 0, o = 0; i < np; i++, o += nc) { let s = H[o + ns] * vin + H[o + ns + 1]; for (let j = 0; j < ns; j++) s += H[o + j] * st[j]; p[i] = s; }
    if (np) { // çözüme, gerilimlerin gidişinden tahmin edilen yerden başlar; ani değişimde tahmin yapılmaz
      const tah = this.iters < TI;
      for (let i = 0; i < np; i++) { const a = v[i]; if (tah) { const d = a - v1[i]; v[i] = a + (d > TS ? TS : d < -TS ? -TS : d); } v1[i] = a; }
      this.iters = this.newton(tah ? 12 : 40);
      if (tah && this.iters >= 12) { v.set(v1); this.iters = this.newton(40); }
    }
    const y = this.satir(np, vin); this.pv = this.probe ? this.satir(np + 1, vin) : 0;
    for (let i = 0; i < ns; i++) t[i] = this.satir(np + 2 + i, vin);
    for (let i = 0; i < this.dyn.length; i++) { const q = this.dyn[i].r, e = this.satir(np + 2 + ns + i, vin); q.rail(q.span + (Math.max(0.1, e) - q.span) * 0.2); }
    for (let i = 0; i < this.posts.length; i++) this.posts[i][0].post(f, this.posts[i][1], this.fs);
    for (let i = 0; i < c; i++) st[i] = cg[i] * t[i] * (1 + cr[i]) - cr[i] * st[i];
    for (let i = c; i < ns; i++) st[i] += cr[i] * t[i];
    return y;
  }
  /* Küçük sinyal frekans yanıtı (dB) */
  ac(freqs, node) {
    const m = this.N - 1, base = new Float64Array(m * m), add = (a, b, y) => { if (a && b) base[(a - 1) * m + b - 1] += y; };
    for (const [a, b, y] of this.G) add(a, b, y);
    for (const [a, b, y] of this.ctlG()) add(a, b, y);
    const np = this.np;
    for (let i = 0; i < np; i++) for (let j = 0; j < np; j++) { const g = this.dcJ[i * np + j]; if (g) for (const [n, c] of this.ports[j].s) { add(this.ports[i].a, n, g * c); add(this.ports[i].b, n, -g * c); } }
    const out = node || this.outN;
    return freqs.map(fq => {
      const w = 2 * Math.PI * fq, W = m + 1, R = new Float64Array(m * W), I = new Float64Array(m * W);
      for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) R[i * W + j] = base[i * m + j];
      const ad = (a, b, y) => { if (a && b) I[(a - 1) * W + b - 1] += y; }, tw = (a, b, y) => { ad(a, a, y); ad(b, b, y); ad(a, b, -y); ad(b, a, -y); };
      for (const c of this.caps) tw(c.a, c.b, w * c.c);
      for (const c of this.inds) tw(c.a, c.b, -1 / (w * c.l));
      if (!this.inN) return -120; R[(this.inN - 1) * W + m] = 1 / this.inR;
      for (let c = 0; c < m; c++) {
        let pi = c, pv = -1; for (let r = c; r < m; r++) { const q = Math.abs(R[r * W + c]) + Math.abs(I[r * W + c]); if (q > pv) { pv = q; pi = r; } }
        if (pi !== c) for (let k = c; k < W; k++) { let t = R[c * W + k]; R[c * W + k] = R[pi * W + k]; R[pi * W + k] = t; t = I[c * W + k]; I[c * W + k] = I[pi * W + k]; I[pi * W + k] = t; }
        const pr = R[c * W + c], pim = I[c * W + c], d = pr * pr + pim * pim;
        for (let r = c + 1; r < m; r++) {
          const ar = R[r * W + c], ai = I[r * W + c]; if (!ar && !ai) continue;
          const qr = (ar * pr + ai * pim) / d, qi = (ai * pr - ar * pim) / d;
          for (let k = c; k < W; k++) { const x = R[c * W + k], y = I[c * W + k]; R[r * W + k] -= qr * x - qi * y; I[r * W + k] -= qr * y + qi * x; }
        }
      }
      const xr = new Float64Array(m), xi = new Float64Array(m);
      for (let r = m - 1; r >= 0; r--) {
        let a = R[r * W + m], b = I[r * W + m]; for (let k = r + 1; k < m; k++) { a -= R[r * W + k] * xr[k] - I[r * W + k] * xi[k]; b -= R[r * W + k] * xi[k] + I[r * W + k] * xr[k]; }
        const pr = R[r * W + r], pm = I[r * W + r], d = pr * pr + pm * pm; xr[r] = (a * pr + b * pm) / d; xi[r] = (b * pr - a * pm) / d;
      }
      return out ? 20 * Math.log10(Math.hypot(xr[out - 1], xi[out - 1]) + 1e-9) : -120;
    });
  }
}

/* ---------- Örnekleme hızını yükseltme (alias önleme) ---------- */
class Over {
  constructor(os) {
    this.os = os; const T = this.T = 32 * os; this.h = new Float64Array(T); let s = 0;
    for (let i = 0; i < T; i++) { const x = i - (T - 1) / 2, fc = 0.44 / os, w = 0.42 - 0.5 * Math.cos(2 * Math.PI * (i + .5) / T) + 0.08 * Math.cos(4 * Math.PI * (i + .5) / T); this.h[i] = w * Math.sin(2 * Math.PI * fc * x) / (Math.PI * x); s += this.h[i]; }
    for (let i = 0; i < T; i++) this.h[i] /= s;
    this.u = new Float64Array(64); this.d = new Float64Array(2 * T); this.ui = 0; this.di = 0;
  }
  run(x, fn) {
    const { os, T, h, u, d } = this; if (os === 1) return fn(x);
    this.ui = (this.ui + 31) & 31; u[this.ui] = u[this.ui + 32] = x;
    for (let k = 0; k < os; k++) { let s = 0; for (let j = 0, o = this.ui; j < 32; j++) s += h[j * os + k] * u[o + j]; const y = fn(s * os); this.di = (this.di + T - 1) % T; d[this.di] = d[this.di + T] = y; }
    let s = 0; for (let j = 0, o = this.di; j < T; j++) s += h[j] * d[o + j]; return s;
  }
}

/* ---------- Dijital bloklar ---------- */
const P = (n, min, max, def, u, log) => ({ n, min, max, def, u: u || '', log: !!log });
const SHAPES = ['tanh', 'yumuşak', 'sert', 'katlama', 'diyot', 'sinüs', 'tam dalga', 'çizim'];
const FILT = ['alçak geçiren', 'yüksek geçiren', 'bant', 'çentik', 'tepe', 'alçak raf', 'yüksek raf'];
const BLOCKS = {
  gain: { n: 'Kazanç', p: { gain: P('Kazanç', -40, 40, 0, 'dB'), pan: P('Pan', -1, 1, 0) } },
  filter: { n: 'Filtre', p: { freq: P('Frekans', 30, 16000, 1200, 'Hz', 1), q: P('Q', 0.3, 20, 0.7, '', 1), gain: P('Tepe/raf', -24, 24, 0, 'dB') }, o: { type: FILT } },
  shape: { n: 'Dalga şekillendirici', p: { drive: P('Sürüş', 0, 60, 20, 'dB'), bias: P('Asimetri', -1, 1, 0), level: P('Seviye', -40, 12, -9, 'dB'), mix: P('Karışım', 0, 1, 1) }, o: { type: SHAPES } },
  tube: { n: 'Lamba katı', p: { drive: P('Sürüş', -12, 60, 18, 'dB'), sag: P('Çökme', 0, 1, 0.3), bias: P('Asimetri', -1, 1, 0.2), level: P('Seviye', -40, 12, -9, 'dB') }, o: { type: ['12AX7 ön kat', '6V6 / 6L6 güç katı', 'EL84 güç katı', 'EL34 güç katı'] } },
  tone: { n: 'Amfi ton katı', p: { bas: P('Bas', 0, 1, 0.5), mid: P('Orta', 0, 1, 0.5), treb: P('Tiz', 0, 1, 0.5) }, o: { type: ['Amerikan temiz', 'İngiliz rock', 'Modern yüksek kazanç', 'Class A parlak'] } },
  crush: { n: 'Bit kırıcı', p: { bits: P('Bit', 1, 16, 8), rate: P('Örnekleme', 200, 24000, 8000, 'Hz', 1), mix: P('Karışım', 0, 1, 1) } },
  comp: { n: 'Kompresör', p: { thr: P('Eşik', -60, 0, -28, 'dB'), ratio: P('Oran', 1, 20, 4, ':1', 1), att: P('Atak', 0.1, 100, 8, 'ms', 1), rel: P('Bırakma', 10, 1000, 140, 'ms', 1), make: P('Telafi', 0, 30, 8, 'dB') } },
  gate: { n: 'Gürültü kapısı', p: { thr: P('Eşik', -90, -20, -62, 'dB'), rel: P('Bırakma', 5, 600, 90, 'ms', 1) } },
  delay: { n: 'Gecikme', p: { time: P('Süre', 10, 1500, 380, 'ms', 1), fb: P('Tekrar', 0, 1.05, 0.4), tone: P('Ton', 500, 12000, 4500, 'Hz', 1), mix: P('Karışım', 0, 1, 0.35), pong: P('Ping-pong', 0, 1, 0) } },
  chorus: { n: 'Chorus / Flanger', p: { rate: P('Hız', 0.05, 10, 0.8, 'Hz', 1), depth: P('Derinlik', 0, 1, 0.45), base: P('Gecikme', 0.5, 30, 12, 'ms', 1), fb: P('Geri besleme', -0.95, 0.95, 0), mix: P('Karışım', 0, 1, 0.5) } },
  phaser: { n: 'Phaser', p: { rate: P('Hız', 0.03, 8, 0.4, 'Hz', 1), depth: P('Derinlik', 0, 1, 0.8), fb: P('Geri besleme', 0, 0.95, 0.4), mix: P('Karışım', 0, 1, 0.5) } },
  trem: { n: 'Tremolo', p: { rate: P('Hız', 0.2, 20, 5, 'Hz', 1), depth: P('Derinlik', 0, 1, 0.7), sq: P('Kare dalga', 0, 1, 0), st: P('Stereo', 0, 1, 0) } },
  ring: { n: 'Ring modülatör', p: { freq: P('Frekans', 5, 4000, 220, 'Hz', 1), mix: P('Karışım', 0, 1, 0.6) } },
  pitch: { n: 'Pitch', p: { semi: P('Yarım ses', -24, 24, 12), mix: P('Karışım', 0, 1, 0.5) } },
  reverb: { n: 'Reverb', p: { size: P('Süre', 0.2, 12, 2.2, 's', 1), damp: P('Ton', 500, 14000, 5000, 'Hz', 1), pre: P('Ön gecikme', 0, 150, 15, 'ms'), mix: P('Karışım', 0, 1, 0.28) } },
  cab: { n: 'Kabin', p: { mix: P('Karışım', 0, 1, 1), level: P('Seviye', -24, 24, 0, 'dB'), ab: P('A / B mik.', 0, 1, 0), lo: P('Alt kesim', 20, 500, 20, 'Hz', 1), hi: P('Üst kesim', 2000, 20000, 20000, 'Hz', 1) }, o: { type: ['4x12 kapalı', '1x12 açık', '1x8 küçük', 'Kendi IR dosyam', '1x12 tüvit', '2x12 açık', '4x12 büyük boy', '2x15 kapalı', '2x12 çan', 'Akustik gövde'] } },
  enst: { n: 'Enstrüman', p: { pno: P('Piyano', 0, 1, 1), arp: P('Arp', 0, 1, 0), koro: P('Koro', 0, 1, 0), org: P('Org', 0, 1, 0), yay: P('Yaylı', 0, 1, 0), can: P('Çan', 0, 1, 0), vln: P('Keman', 0, 1, 0), vla: P('Viyola', 0, 1, 0), clo: P('Çello', 0, 1, 0), trp: P('Trompet', 0, 1, 0), tbn: P('Trombon', 0, 1, 0), sax: P('Saksofon', 0, 1, 0), vib: P('Vibrato', 0, 1, 0.5), dry: P('Gitar', 0, 1, 0), sus: P('Uzatma', 0, 1, 0.35), ton: P('Parlaklık', 0, 1, 0.5), oct: P('Oktav', -2, 2, 0), sens: P('Eşik', -70, -20, -52, 'dB'), level: P('Seviye', -24, 18, 0, 'dB') } },
  code: { n: 'Formül', p: { a: P('a', 0, 1, 0.5), b: P('b', 0, 1, 0.5), c: P('c', 0, 1, 0.5), mix: P('Karışım', 0, 1, 1) } },
};
const norm = (d, v) => d.log ? Math.log(v / d.min) / Math.log(d.max / d.min) : (v - d.min) / (d.max - d.min);
const denorm = (d, t) => d.log ? d.min * Math.pow(d.max / d.min, t) : d.min + t * (d.max - d.min);
/* Düğmenin gerçek sınırları: b.rg bir ayarın aralığını daraltabilir, { gain: [-30, 6] } */
const dial = (b, k) => { const D = BLOCKS[b.type].p[k], r = b.rg && b.rg[k]; return r ? { ...D, min: r[0], max: r[1], def: Math.min(r[1], Math.max(r[0], D.def)) } : D; };
const db = x => Math.pow(10, x / 20);

function biquad(type, f, q, g, fs) {
  const w = 2 * Math.PI * Math.min(f, fs * 0.47) / fs, c = Math.cos(w), s = Math.sin(w), a = s / (2 * q), A = Math.pow(10, g / 40), r = 2 * Math.sqrt(A) * a; let b0, b1, b2, a0, a1, a2;
  a0 = 1 + a; a1 = -2 * c; a2 = 1 - a;
  switch (type) {
    case 0: b1 = 1 - c; b0 = b2 = b1 / 2; break;
    case 1: b1 = -1 - c; b0 = b2 = -b1 / 2; break;
    case 2: b0 = a; b1 = 0; b2 = -a; break;
    case 3: b0 = b2 = 1; b1 = -2 * c; break;
    case 4: b0 = 1 + a * A; b1 = -2 * c; b2 = 1 - a * A; a0 = 1 + a / A; a2 = 1 - a / A; break;
    case 5: b0 = A * (A + 1 - (A - 1) * c + r); b1 = 2 * A * (A - 1 - (A + 1) * c); b2 = A * (A + 1 - (A - 1) * c - r); a0 = A + 1 + (A - 1) * c + r; a1 = -2 * (A - 1 + (A + 1) * c); a2 = A + 1 + (A - 1) * c - r; break;
    default: b0 = A * (A + 1 + (A - 1) * c + r); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - r); a0 = A + 1 - (A - 1) * c + r; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - r;
  }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
/* Lambalı amfilerdeki üç düğmeli pasif ton katı (D. T. Yeh, 2006). Parçalar: tiz, bas, orta potu, eğim direnci, üç kapasitör */
const STACK = [[250e3, 250e3, 10e3, 100e3, 250e-12, 100e-9, 47e-9], [220e3, 1e6, 25e3, 33e3, 470e-12, 22e-9, 22e-9], [250e3, 1e6, 25e3, 47e3, 500e-12, 20e-9, 20e-9], [1e6, 1e6, 10e3, 100e3, 50e-12, 22e-9, 22e-9]];
function stackS(type, bas, m, t) { // s düzlemi katsayıları: pay b0..b3, payda a0..a3
  const [R1, R2, R3, R4, C1, C2, C3] = STACK[type] || STACK[0], l = Math.exp((bas - 1) * 3.4), c = C1 * C2 * C3, R33 = R3 * R3;
  return [[0, t * C1 * R1 + m * C3 * R3 + l * (C1 + C2) * R2 + (C1 + C2) * R3,
    t * C1 * R1 * R4 * (C2 + C3) - m * m * C3 * R33 * (C1 + C2) + m * C3 * (C1 * R1 * R3 + (C1 + C2) * R33) + l * (C1 * C2 * R2 * (R1 + R4) + C1 * C3 * R2 * R4) + l * m * C3 * R2 * R3 * (C1 + C2) + C1 * C2 * R3 * (R1 + R4) + C1 * C3 * R3 * R4,
    c * (l * m * R2 * R3 * (R1 + R4) + (m - m * m) * R33 * (R1 + R4) + t * R1 * R3 * R4 * (1 - m) + t * l * R1 * R2 * R4)],
  [1, C1 * R1 + (C1 + C2) * R3 + (C2 + C3) * R4 + m * C3 * R3 + l * (C1 + C2) * R2,
    m * C3 * (C1 * R1 * R3 - C2 * R3 * R4 + (C1 + C2) * R33) + l * m * C3 * R2 * R3 * (C1 + C2) - m * m * C3 * R33 * (C1 + C2) + l * R2 * (C1 * C2 * (R1 + R4) + C3 * R4 * (C1 + C2)) + C1 * R1 * R4 * (C2 + C3) + C1 * C2 * R3 * (R1 + R4) + C3 * R3 * R4 * (C1 + C2),
    c * (l * m * R2 * R3 * (R1 + R4) + (m - m * m) * R33 * (R1 + R4) - m * R1 * R3 * R4 + l * R1 * R2 * R4 + R1 * R3 * R4)]];
}
const stackMag = ([b, a], f) => { const w = 2 * Math.PI * f, g = q => Math.hypot(q[0] - q[2] * w * w, q[1] * w - q[3] * w ** 3); return g(b) / g(a); };
function stackZ([b, a], fs) { // çift doğrusal dönüşüm
  const k = 2 * fs, z = q => { const [p, r, s, t] = [q[0], q[1] * k, q[2] * k * k, q[3] * k ** 3]; return [p + r + s + t, 3 * p + r - s - 3 * t, 3 * p - r - s + 3 * t, p - r + s - t]; }, B = z(b), A = z(a);
  return [...B.map(x => x / A[0]), ...A.slice(1).map(x => x / A[0])];
}
/* Lamba eğrileri; hepsi sıfırda birim eğimli. Ön kat iki yanda farklı kırpar, güç katları itme-çekme çalışır */
const TUBES = [x => x >= 0 ? 1 - Math.exp(-x) : 1.4 * Math.tanh(x / 1.4) * (1 - 0.08 * Math.tanh(x * x)), x => x / Math.pow(1 + Math.abs(x) ** 2.4, 1 / 2.4), x => x / Math.pow(1 + Math.abs(x) ** 1.5, 1 / 1.5), x => x / Math.sqrt(1 + x * x)];
function drawnAt(c, x) { const p = (clamp(x, -1, 1) + 1) / 2 * (c.length - 1), i = Math.min(c.length - 2, p | 0); return c[i] + (c[i + 1] - c[i]) * (p - i); }
function shapeFn(type, curve) {
  switch (type) {
    case 0: return Math.tanh;
    case 1: return x => x / (1 + Math.abs(x));
    case 2: return x => clamp(x, -1, 1);
    case 3: return x => { let y = (x + 1) % 4; if (y < 0) y += 4; return y < 2 ? y - 1 : 3 - y; };
    case 4: return x => x >= 0 ? 1 - Math.exp(-x) : -0.6 * (1 - Math.exp(x * 1.6));
    case 5: return Math.sin;
    case 6: return x => Math.tanh(Math.abs(x)) * 2 - 1 + Math.exp(-Math.abs(x) * 20);
    default: { const c = curve && curve.length > 1 ? curve : [-1, 1]; return x => drawnAt(c, x); }
  }
}
/* Formül: x giriş, y önceki çıkış, t saniye, a b c düğmeler. eval kullanmaz; ifadeyi kendisi ayrıştırır. */
const FN = { sin: 1, cos: 1, tan: 1, tanh: 1, atan: 1, abs: 1, sign: 1, floor: 1, round: 1, exp: 1, log: 1, sqrt: 1, min: 2, max: 2, pow: 2, clamp: 3, noise: 0 };
function compile(src) {
  const s = String(src || 'x'), tk = []; const re = /\s*(?:(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)|([A-Za-z]\w*)|(<=|>=|==|!=|&&|\|\||[-+*\/%(),<>?:!^]))/y;
  let q = 0; while (q < s.length) { if (!s.slice(q).trim()) break; re.lastIndex = q; const m = re.exec(s); if (!m) throw new Error('Anlaşılmayan karakter: ' + s.slice(q).trim()[0]); q = re.lastIndex; tk.push(m[1] ? { n: +m[1] } : m[2] ? { w: m[2] } : { o: m[3] }); }
  let i = 0; const V = { x: 0, y: 0, t: 0, a: 0, b: 0, c: 0 }, is = o => tk[i] && tk[i].o === o, eat = o => is(o) ? (i++, true) : false, need = o => { if (!eat(o)) throw new Error(`"${o}" bekleniyordu`); };
  const OPS = [{ '||': (a, b) => () => a() || b() }, { '&&': (a, b) => () => a() && b() }, { '==': (a, b) => () => +(a() === b()), '!=': (a, b) => () => +(a() !== b()) },
    { '<': (a, b) => () => +(a() < b()), '>': (a, b) => () => +(a() > b()), '<=': (a, b) => () => +(a() <= b()), '>=': (a, b) => () => +(a() >= b()) },
    { '+': (a, b) => () => a() + b(), '-': (a, b) => () => a() - b() }, { '*': (a, b) => () => a() * b(), '/': (a, b) => () => a() / b(), '%': (a, b) => () => a() % b() }];
  const bin = l => { if (l === OPS.length) return un(); let a = bin(l + 1), o; while (tk[i] && (o = Object.hasOwn(OPS[l], tk[i].o) && OPS[l][tk[i].o])) { i++; a = o(a, bin(l + 1)); } return a; };
  const un = () => { if (eat('-')) { const a = un(); return () => -a(); } if (eat('+')) return un(); if (eat('!')) { const a = un(); return () => +!a(); } const a = at(); if (eat('^')) { const b = un(); return () => Math.pow(a(), b()); } return a; };
  const at = () => {
    const k = tk[i++]; if (!k) throw new Error('Formül yarım kalmış');
    if (k.n !== undefined) return () => k.n;
    if (k.o === '(') { const e = ex(); need(')'); return e; }
    if (k.w === 'pi') return () => Math.PI;
    if (k.w && Object.hasOwn(V, k.w)) { const w = k.w; return { x: () => V.x, y: () => V.y, t: () => V.t, a: () => V.a, b: () => V.b, c: () => V.c }[w]; }
    if (k.w && Object.hasOwn(FN, k.w)) {
      need('('); const A = []; if (!is(')')) do A.push(ex()); while (eat(',')); need(')'); if (A.length !== FN[k.w]) throw new Error(`${k.w} ${FN[k.w]} değer ister`);
      const [a, b, c] = A; if (k.w === 'noise') return () => Math.random() * 2 - 1; if (k.w === 'clamp') return () => clamp(a(), b(), c()); const f = Math[k.w]; return b ? () => f(a(), b()) : () => f(a());
    }
    throw new Error(k.w ? 'Bilinmeyen ad: ' + k.w : `"${k.o}" burada olamaz`);
  };
  const ex = () => { const a = bin(0); if (eat('?')) { const b = ex(); need(':'); const c = ex(); return () => a() ? b() : c(); } return a; };
  const e = ex(); if (i < tk.length) throw new Error('Fazladan ifade var');
  return (x, y, t, a, b, c) => { V.x = x; V.y = y; V.t = t; V.a = a; V.b = b; V.c = c; return e(); };
}
/* Kabin için yapay IR: gerçek bir kayıttan değil, tipik hoparlör eğrisinden üretilir */
function cabIR(type, fs) {
  const n = 1024, ir = new Float64Array(n); ir[0] = 1;
  const F = [[[1, 75, .9, 0], [4, 120, 1, 5], [4, 420, .9, -5], [4, 2600, 1.2, 6], [0, 4800, .8, 0], [0, 5200, .9, 0]],
    [[1, 95, .8, 0], [4, 180, 1, 3], [4, 700, .8, -3], [4, 3200, 1.3, 6], [0, 5600, .8, 0], [0, 6400, .7, 0]],
    [[1, 170, 1, 0], [4, 900, .8, 4], [4, 2200, 1.4, 5], [0, 4300, .8, 0], [0, 4600, .8, 0]], [],
    [[1, 85, 1.1, 0], [4, 160, 1.1, 4], [4, 520, .9, 2], [4, 1900, 1.1, 4], [0, 4200, .7, 0], [0, 5200, .8, 0]],
    [[1, 78, .8, 0], [4, 130, 1, 3], [4, 480, .8, -4], [4, 3600, 1.1, 7], [0, 6200, .9, 0], [0, 7200, .8, 0]],
    [[1, 62, 1.1, 0], [4, 105, 1.2, 6], [4, 380, .9, -5], [4, 2100, 1.1, 5], [4, 3600, 2, 3], [0, 4700, .9, 0], [0, 4900, .9, 0]],
    [[1, 42, .9, 0], [4, 75, .9, 6], [4, 320, .8, -3], [4, 1500, .9, 4], [0, 3100, .8, 0], [0, 3600, .8, 0]],
    [[1, 90, .8, 0], [4, 210, .9, 2], [4, 800, .9, -3], [4, 2400, 1.4, 5], [4, 4300, 1.8, 5], [0, 6000, 1, 0], [0, 6800, .8, 0]],
    [[1, 70, .8, 0], [4, 104, 5, 7], [4, 205, 4, 5], [4, 390, 4, 3], [4, 1100, .7, -8], [4, 3200, .7, -3], [6, 6500, .7, 6], [0, 13000, .7, 0]]][type] || [];
  for (const [ty, f, q, g] of F) { const k = biquad(ty, f, q, g, fs); let a = 0, b = 0; for (let i = 0; i < n; i++) { const x = ir[i], y = k[0] * x + a; a = k[1] * x - k[3] * y + b; b = k[2] * x - k[4] * y; ir[i] = y; } }
  // kabin içi erken yansımalar
  const src = ir.slice(); for (const [ms, g] of [[0.63, -.22], [1.37, .13], [2.9, -.07]]) { const d = Math.round(ms * fs / 1000); for (let i = d; i < n; i++) ir[i] += g * src[i - d]; }
  return ir;
}

/* Kare 2^k boyutlu FFT; tablolar bir kez hesaplanır */
class FFT {
  constructor(n) { this.n = n; this.c = new Float64Array(n / 2); this.s = new Float64Array(n / 2); for (let i = 0; i < n / 2; i++) { this.c[i] = Math.cos(2 * Math.PI * i / n); this.s[i] = -Math.sin(2 * Math.PI * i / n); } this.rv = new Uint32Array(n); let b = Math.log2(n); for (let i = 0; i < n; i++) this.rv[i] = (this.rv[i >> 1] >> 1) | (i & 1 ? 1 << (b - 1) : 0); }
  run(re, im, inv) {
    const { n, c, s, rv } = this, sg = inv ? -1 : 1; for (let i = 0; i < n; i++) { const j = rv[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let L = 2; L <= n; L *= 2) { const h = L / 2, st = n / L; for (let i = 0; i < n; i += L) for (let k = 0, w = 0; k < h; k++, w += st) { const a = i + k, b = a + h, cr = c[w], ci = s[w] * sg, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; } }
    if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
}
/*ENSTRUMAN*/
/* ir: { fs, l, r? } → çalışma hızındaki kanallar */
function irAt(ir, fs) {
  return [ir.l, ir.r].filter(Boolean).map(x => {
    const q = (ir.fs || fs) / fs; if (Math.abs(q - 1) < 1e-4) return Float64Array.from(x); const n = Math.max(1, Math.floor(x.length / q)), y = new Float64Array(n), fc = Math.min(1, 1 / q), W = 16 / fc;
    for (let i = 0; i < n; i++) { const c = i * q; let a = 0; for (let j = Math.max(0, Math.ceil(c - W)); j <= Math.min(x.length - 1, c + W); j++) { const d = c - j, u = Math.PI * d * fc; a += x[j] * (Math.abs(u) < 1e-9 ? 1 : Math.sin(u) / u) * (0.5 + 0.5 * Math.cos(Math.PI * d / W)); } y[i] = a * fc * q; } return y;
  });
}
/* 100 Hz – 5 kHz arasındaki en yüksek kazancı sabitler; stereo dengeyi korur */
function irNorm(ch, fs) {
  let n = 1024, m = 0; while (n < ch[0].length) n *= 2; const F = new FFT(n);
  for (const x of ch) { const a = new Float64Array(n), b = new Float64Array(n); a.set(x.subarray(0, n)); F.run(a, b); for (let k = Math.ceil(100 * n / fs); k < 5000 * n / fs; k++) m = Math.max(m, Math.hypot(a[k], b[k])); }
  return ch.map(x => x.map(v => v * 1.4 / (m || 1)));
}
/* Gecikmesiz uzun evrişim: ilk 128 örnek doğrudan, kalanı bölünmüş FFT ile. irs: 1 (mono) ya da 2 (stereo) kanal */
const CB = 128, F256 = new FFT(2 * CB);
class Conv {
  constructor(A, B) {
    const nc = Math.max(A.length, B ? B.length : 1), T = Math.max(A[0].length, B ? B[0].length : 0); this.P = Math.max(0, Math.ceil(T / CB) - 1); this.nc = nc; this.m = 0;
    const prep = X => Array.from({ length: nc }, (_, c) => { const h = X[c] || X[0], hd = new Float64Array(CB), re = new Float64Array(this.P * 2 * CB), im = new Float64Array(this.P * 2 * CB); hd.set(h.subarray(0, CB)); for (let k = 0; k < this.P; k++) { const a = re.subarray(k * 2 * CB, (k + 1) * 2 * CB), b = im.subarray(k * 2 * CB, (k + 1) * 2 * CB); a.set(h.subarray(Math.min(h.length, (k + 1) * CB), Math.min(h.length, (k + 2) * CB))); F256.run(a, b); } return { hd, re, im }; });
    this.A = prep(A); this.B = B && prep(B); this.H = this.B ? prep(A) : this.A;
    this.x = [new Float64Array(2 * CB), new Float64Array(2 * CB)]; this.j = 0; this.fr = new Float64Array(this.P * 2 * CB); this.fi = new Float64Array(this.P * 2 * CB); this.fp = 0; this.t = [new Float64Array(CB), new Float64Array(CB)]; this.l = this.r = 0; this.q = 0; this.wr = new Float64Array(2 * CB); this.wi = new Float64Array(2 * CB);
  }
  blend(m) { if (!this.B || Math.abs(m - this.m) < 1e-3) return; this.m = m; for (let c = 0; c < this.nc; c++) for (const k of ['hd', 're', 'im']) { const h = this.H[c][k], a = this.A[c][k], b = this.B[c][k]; for (let i = 0; i < h.length; i++) h[i] = a[i] + (b[i] - a[i]) * m; } }
  run(L, R) {
    const { x, j, nc, H } = this, a = x[0], b = x[1]; a[CB + j] = L; b[CB + j] = R; this.q = L === R ? this.q + 1 : 0; const mono = nc === 1 && this.q > (this.P + 2) * CB;
    let l = this.t[0][j], r = this.t[1][j]; const h = H[0].hd, g = H[nc - 1].hd; for (let k = 0, i = CB + j; k < CB; k++, i--) l += h[k] * a[i]; if (mono) r = l; else for (let k = 0, i = CB + j; k < CB; k++, i--) r += g[k] * b[i];
    this.l = l; this.r = r; if (++this.j === CB) { this.j = 0; if (this.P) this.block(); a.copyWithin(0, CB); b.copyWithin(0, CB); }
  }
  block() {
    const { P, fr, fi, wr, wi, x, nc, H } = this, N = 2 * CB; this.fp = (this.fp + P - 1) % P; const o = this.fp * N; wr.set(x[0]); wi.set(x[1]); F256.run(wr, wi); fr.set(wr, o); fi.set(wi, o);
    for (let c = 0; c < nc; c++) {
      const { re, im } = H[c]; wr.fill(0); wi.fill(0);
      for (let k = 0; k < P; k++) { const u = ((this.fp + k) % P) * N, w = k * N; for (let i = 0; i < N; i++) { const A = fr[u + i], B = fi[u + i], C = re[w + i], D = im[w + i]; wr[i] += A * C - B * D; wi[i] += A * D + B * C; } }
      F256.run(wr, wi, true); if (nc === 1 || c === 0) this.t[0].set(wr.subarray(CB)); if (nc === 1 || c === 1) this.t[1].set(wi.subarray(CB));
    }
  }
}

class DBlock {
  constructor(b, fs, os) {
    this.b = b; this.fs = fs; this.type = b.type; this.val = {}; this.old = {};
    const D = BLOCKS[b.type].p; this.D = D; this.keys = Object.keys(D);
    for (const k of this.keys) this.val[k] = this.old[k] = b.p[k] ?? D[k].def;
    this.z = [new Float64Array(12), new Float64Array(12)]; this.ph = 0; this.env = 0; this.g = 1; this.w = 0; this.n = 0;
    const buf = s => { let n = 1; while (n < s * fs) n *= 2; return [new Float32Array(n), new Float32Array(n)]; };
    const t = b.type, o = b.o || {};
    if (t === 'delay') this.d = buf(1.7); if (t === 'chorus') this.d = buf(0.08); if (t === 'pitch') this.d = buf(0.2);
    if (t === 'shape') { this.fn = shapeFn(o.type | 0, b.curve); this.ov = [new Over(Math.max(2, os)), new Over(Math.max(2, os))]; this.d = [new Float32Array(64), new Float32Array(64)]; this.lat = 31; }
    if (t === 'tube') { this.fn = TUBES[o.type | 0] || TUBES[0]; this.ov = [new Over(Math.max(2, os)), new Over(Math.max(2, os))]; this.lat = 31; }
    if (t === 'tone') { const s = stackS(o.type | 0, .5, .5, .5); let e = 0; for (let k = 0; k < 24; k++) e += stackMag(s, 90 * Math.pow(50, k / 23)) ** 2; this.mk = 1 / Math.sqrt(e / 24); }
    if (t === 'reverb') { this.len = [1423, 1777, 2137, 2503, 2939, 3389, 3761, 4177].map(x => Math.round(x * fs / 48000)); this.d = this.len.map(x => new Float32Array(x)); this.ix = new Int32Array(8); this.lp = new Float64Array(8); this.o = new Float64Array(8); this.pd = buf(0.16)[0]; }
    if (t === 'cab') { const own = (o.type | 0) === 3, x = own && b.ir ? irAt(b.ir, fs) : [cabIR(own ? 0 : o.type | 0, fs)], y = own && b.ir2 ? irAt(b.ir2, fs) : null; this.cv = new Conv(irNorm(x, fs), y && irNorm(y, fs)); this.two = !!y; }
    if (t === 'enst') this.en = new Enstruman(fs);
    if (t === 'code') { try { this.fn = compile(b.code); } catch (e) { this.fn = x => x; } }
  }
  /* İki kanal aynıysa kırpma bir kez hesaplanır; kanallar ayrılınca sağın belleği soldan kopyalanır */
  mono(L, R, s, n) {
    let e = true; for (let i = s; i < s + n && e; i++) e = L[i] === R[i];
    if (e) this.eq = (this.eq ?? 1e9) + n; else { if (this.mo) { const [a, b] = this.ov; b.u.set(a.u); b.d.set(a.d); b.ui = a.ui; b.di = a.di; this.z[1].set(this.z[0]); if (this.d) this.d[1].set(this.d[0]); } this.eq = 0; }
    return this.mo = this.eq > 0.2 * this.fs;
  }
  read(d, pos) { const m = d.length - 1, i = Math.floor(pos), f = pos - i; return d[i & m] * (1 - f) + d[(i + 1) & m] * f; }
  /* target: bu alt blok için parametre değerleri; örnekler arasında doğrusal geçiş yapılır */
  run(L, R, s, n, tg) {
    const { fs, val: v, old: o, type } = this; for (const k of this.keys) { o[k] = v[k]; v[k] = tg[k]; }
    const lerp = (k, i) => o[k] + (v[k] - o[k]) * (i + 1) / n, ch = [L, R], TP = 2 * Math.PI;
    switch (type) {
      case 'gain': { const a = db(o.gain), b = db(v.gain); for (let i = 0; i < n; i++) { const g = a + (b - a) * (i + 1) / n, p = lerp('pan', i); L[s + i] *= g * Math.min(1, 1 - p); R[s + i] *= g * Math.min(1, 1 + p); } break; }
      case 'filter': {
        const k = biquad((this.b.o || {}).type | 0, v.freq, v.q, v.gain, fs);
        for (let c = 0; c < 2; c++) { const x = ch[c], z = this.z[c]; for (let i = s; i < s + n; i++) { const q = x[i], y = k[0] * q + k[1] * z[0] + k[2] * z[1] - k[3] * z[2] - k[4] * z[3]; z[1] = z[0]; z[0] = q; z[3] = z[2]; z[2] = y; x[i] = y; } } break;
      }
      case 'shape': {
        const dr = db(v.drive), lv = db(v.level), bi = v.bias * 0.8, f = this.fn, off = f(bi), g = x => f(x * dr + bi) - off, mo = this.mono(L, R, s, n);
        for (let c = 0; c < (mo ? 1 : 2); c++) { const x = ch[c], z = this.z[c]; for (let i = 0; i < n; i++) { let q = x[s + i]; let y = this.ov[c].run(q, g); const D = this.d[c], w = this.w + i; D[w & 63] = q; q = D[(w + 33) & 63]; const hp = y - z[0] + 0.9985 * z[1]; z[0] = y; z[1] = hp; const m = lerp('mix', i); x[s + i] = q * (1 - m) + hp * lv * m; } } if (mo) for (let i = s; i < s + n; i++) R[i] = L[i]; this.w += n; break;
      }
      case 'tube': {
        /* Çökme: sert vuruşta besleme düşer, kat erken kırpar ve çalışma noktası kayar; ses 100 ms kadar sonra toparlanır */
        const dr = db(v.drive), lv = db(v.level), up = 1 - Math.exp(-1 / (fs * 0.006)), dn = 1 - Math.exp(-1 / (fs * 0.11)), f = this.fn, mo = this.mono(L, R, s, n);
        for (let i = 0; i < n; i++) {
          const x = Math.max(Math.abs(L[s + i]), Math.abs(R[s + i])) * dr, e = x / (1 + x); this.env += (e - this.env) * (e > this.env ? up : dn);
          const V = 1 - 0.5 * v.sag * this.env, bi = v.bias * 0.7 - 0.45 * v.sag * this.env, off = f(bi), k = dr / V;
          for (let c = 0; c < (mo ? 1 : 2); c++) { const z = this.z[c], y = this.ov[c].run(ch[c][s + i], x => V * (f(x * k + bi) - off)), hp = y - z[0] + 0.998 * z[1]; z[0] = y; z[1] = hp; ch[c][s + i] = hp * lv; }
        } if (mo) for (let i = s; i < s + n; i++) R[i] = L[i]; break;
      }
      case 'tone': {
        const k = stackZ(stackS((this.b.o || {}).type | 0, v.bas, v.mid, v.treb), fs), mk = this.mk;
        for (let c = 0; c < 2; c++) { const x = ch[c], z = this.z[c]; for (let i = s; i < s + n; i++) { const q = x[i] * mk, y = k[0] * q + z[0]; z[0] = k[1] * q - k[4] * y + z[1]; z[1] = k[2] * q - k[5] * y + z[2]; z[2] = k[3] * q - k[6] * y; x[i] = y; } } break;
      }
      case 'crush': { const st = Math.pow(2, v.bits - 1); for (let i = s; i < s + n; i++) { this.ph += v.rate / fs; const h = this.ph >= 1; if (h) this.ph %= 1; for (let c = 0; c < 2; c++) { if (h) this.z[c][0] = Math.round(ch[c][i] * st) / st; ch[c][i] += (this.z[c][0] - ch[c][i]) * v.mix; } } break; }
      case 'comp': case 'gate': {
        const at = Math.exp(-1000 / (fs * (type === 'gate' ? 0.5 : v.att))), rl = Math.exp(-1000 / (fs * v.rel)), dc = Math.exp(-1 / (fs * 0.02)), mk = type === 'comp' ? db(v.make) : 1;
        for (let i = s; i < s + n; i++) {
          const x = Math.max(Math.abs(L[i]), Math.abs(R[i])); this.env = x > this.env ? x : x + (this.env - x) * dc; const l = 20 * Math.log10(this.env + 1e-7); let g;
          if (type === 'comp') { g = l > v.thr ? db((v.thr - l) * (1 - 1 / v.ratio)) : 1; this.g = g + (this.g - g) * (g < this.g ? at : rl); }
          else { if (l > v.thr) this.open = 1; else if (l < v.thr - 6) this.open = 0; g = this.open ? 1 : 0; this.g = g + (this.g - g) * (g > this.g ? at : rl); }
          L[i] *= this.g * mk; R[i] *= this.g * mk;
        } break;
      }
      case 'delay': {
        const [a, b] = this.d, m = a.length - 1, k = 1 - Math.exp(-TP * v.tone / fs), z = this.z; this.tm = this.tm ?? v.time;
        for (let i = 0; i < n; i++) {
          this.tm += (v.time - this.tm) * 0.0004; const w = this.w++, pos = w - this.tm * fs / 1000 + m + 1, x = L[s + i], y = R[s + i], p = v.pong;
          let l = this.read(a, pos), r = this.read(b, pos); z[0][0] += (l - z[0][0]) * k; z[1][0] += (r - z[1][0]) * k; const fl = z[0][0], fr = z[1][0];
          a[w & m] = Math.tanh((x + p * y) / (1 + p) + v.fb * (fl * (1 - p) + fr * p)); b[w & m] = Math.tanh(y * (1 - p) + v.fb * (fr * (1 - p)) + p * fl);
          const q = lerp('mix', i); L[s + i] = x + l * q; R[s + i] = y + r * q;
        } break;
      }
      case 'chorus': {
        const m = this.d[0].length - 1;
        for (let i = 0; i < n; i++) {
          const w = this.w++; this.ph = (this.ph + v.rate / fs) % 1;
          for (let c = 0; c < 2; c++) { const x = ch[c][s + i], lf = Math.sin(TP * (this.ph + c * 0.25)), ms = lerp('base', i) * (1 + 0.9 * lerp('depth', i) * lf * (v.base > 6 ? 0.35 : 1)) + 0.1, y = this.read(this.d[c], w - ms * fs / 1000 + m + 1), q = v.mix; this.d[c][w & m] = x + y * v.fb; ch[c][s + i] = x * (1 - q) + y * q; }
        } break;
      }
      case 'phaser': {
        for (let i = 0; i < n; i++) { this.ph = (this.ph + v.rate / fs) % 1;
          for (let c = 0; c < 2; c++) { const z = this.z[c], lf = Math.sin(TP * (this.ph + c * 0.12)), f = 700 * Math.pow(6, v.depth * lf), t = Math.tan(Math.PI * Math.min(f, fs * .4) / fs), a = (t - 1) / (t + 1), x = ch[c][s + i]; let y = x + z[10] * v.fb;
            for (let k = 0; k < 6; k++) { const q = a * y + z[k]; z[k] = y - a * q; y = q; } z[10] = y; const q = v.mix; ch[c][s + i] = x * (1 - q) + y * q; } } break;
      }
      case 'trem': {
        for (let i = 0; i < n; i++) { this.ph = (this.ph + v.rate / fs) % 1; for (let c = 0; c < 2; c++) { const sn = Math.sin(TP * (this.ph + (c ? v.st * 0.5 : 0))), q = sn + (Math.tanh(sn * 12) - sn) * v.sq; ch[c][s + i] *= 1 - lerp('depth', i) * (0.5 - 0.5 * q); } } break;
      }
      case 'ring': for (let i = 0; i < n; i++) { this.ph = (this.ph + lerp('freq', i) / fs) % 1; const q = Math.sin(TP * this.ph), m = v.mix; L[s + i] *= 1 - m + m * q; R[s + i] *= 1 - m + m * q; } break;
      case 'pitch': {
        const m = this.d[0].length - 1, win = 0.055 * fs, rt = Math.pow(2, v.semi / 12);
        for (let i = 0; i < n; i++) { const w = this.w++; this.ph = (this.ph + (1 - rt) / win + 1) % 1; const p2 = (this.ph + 0.5) % 1, g1 = Math.sin(Math.PI * this.ph) ** 2, g2 = 1 - g1;
          for (let c = 0; c < 2; c++) { const d = this.d[c], x = ch[c][s + i]; d[w & m] = x; const y = this.read(d, w - 2 - this.ph * win + m + 1) * g1 + this.read(d, w - 2 - p2 * win + m + 1) * g2; ch[c][s + i] = x * (1 - v.mix) + y * v.mix; } } break;
      }
      case 'reverb': {
        const { d, len, ix, lp, o: u, pd } = this, m = pd.length - 1, k = 1 - Math.exp(-TP * v.damp / fs), g = len.map(x => Math.pow(10, -3 * x / (fs * v.size)));
        for (let i = 0; i < n; i++) {
          const w = this.w++, x = L[s + i], y = R[s + i]; pd[w & m] = (x + y) * 0.5; const e = pd[(w - Math.round(v.pre * fs / 1000) + m + 1) & m] * 0.35;
          let sum = 0; for (let j = 0; j < 8; j++) { const q = d[j][ix[j]]; lp[j] += (q - lp[j]) * k; u[j] = lp[j] * g[j]; sum += u[j]; } sum *= 0.25;
          for (let j = 0; j < 8; j++) { d[j][ix[j]] = u[j] - sum + (j & 1 ? -e : e); if (++ix[j] >= len[j]) ix[j] = 0; }
          const q = lerp('mix', i); L[s + i] = x * (1 - q * .5) + (u[0] + u[2] - u[4] + u[6]) * 1.6 * q; R[s + i] = y * (1 - q * .5) + (u[1] - u[3] + u[5] + u[7]) * 1.6 * q;
        } break;
      }
      case 'cab': {
        const { cv, z } = this, lv = db(v.level); cv.blend(this.two ? v.ab : 0); const f1 = v.lo > 21 && biquad(1, v.lo, 0.7, 0, fs), f2 = v.hi < 19500 && biquad(0, v.hi, 0.7, 0, fs);
        for (let i = 0; i < n; i++) {
          cv.run(L[s + i], R[s + i]); const m = lerp('mix', i);
          for (let c = 0; c < 2; c++) { const x = ch[c][s + i], q = z[c]; let y = c ? cv.r : cv.l; for (let k = 0; k < 2; k++) { const F = k ? f2 : f1; if (F) { const o = k * 2, w = F[0] * y + q[o]; q[o] = F[1] * y - F[3] * w + q[o + 1]; q[o + 1] = F[2] * y - F[4] * w; y = w; } } ch[c][s + i] = x * (1 - m) + y * lv * m; }
        } break;
      }
      case 'enst': this.en.run(L, R, s, n, v); break;
      case 'code': for (let i = 0; i < n; i++) { const t = this.n++ / fs; for (let c = 0; c < 2; c++) { const x = ch[c][s + i], z = this.z[c]; let y = +this.fn(x, z[0], t, lerp('a', i), lerp('b', i), lerp('c', i)); if (!(Math.abs(y) < 8)) y = y > 0 ? 8 : y < 0 ? -8 : 0; z[0] = y; ch[c][s + i] = x + (y - x) * v.mix; } } break;
    }
  }
}
const LFOS = ['sinüs', 'üçgen', 'kare', 'testere', 'rastgele'];
class Digital {
  constructor(fx, fs, os) { this.tmp = new Float32Array(32); this.fx = fx; this.fs = fs; this.bl = fx.blocks.map(b => new DBlock(b, fs, os)); this.ph = [0, 0]; this.rnd = [0, 0]; this.env = 0; this.sm = this.bl.map(q => ({ ...q.val })); }
  get lat() { const n = [0, 0]; for (const q of this.bl) if (q.lat && q.b.on !== false) { const s = q.b.o?.side | 0; if (s !== 2) n[0] += q.lat; if (s !== 1) n[1] += q.lat; } return Math.max(...n); }
  set(bid, k, v) { const b = this.fx.blocks.find(b => b.id === bid); if (b) b.p[k] = v; }
  run(L, R, N) {
    const { fs, fx } = this;
    for (let s = 0; s < N; s += 32) {
      const n = Math.min(32, N - s), src = {}; let pk = 0; for (let i = s; i < s + n; i++) pk = Math.max(pk, Math.abs(L[i])); this.env += (pk - this.env) * (pk > this.env ? 0.25 : 0.008);
      (fx.lfo || []).forEach((l, i) => { this.ph[i] += l.rate * n / fs; if (this.ph[i] >= 1) { this.ph[i] %= 1; this.rnd[i] = Math.random() * 2 - 1; } const p = this.ph[i]; src['lfo' + (i + 1)] = [Math.sin(2 * Math.PI * p), 1 - 4 * Math.abs(p - 0.5), p < .5 ? 1 : -1, 2 * p - 1, this.rnd[i]][l.shape | 0]; });
      src.env = Math.min(1, this.env * 3);
      for (let j = 0; j < this.bl.length; j++) {
        const q = this.bl[j], b = q.b, tg = {}, sm = this.sm[j]; if (b.on === false) continue;
        for (const k of q.keys) { const D = q.D[k], m = b.mod && b.mod[k]; sm[k] += ((b.p[k] ?? D.def) - sm[k]) * 0.15; tg[k] = m && m.src && src[m.src] !== undefined ? denorm(D, clamp(norm(D, sm[k]) + m.amt * src[m.src], 0, 1)) : sm[k]; }
        /* side: 1 blok yalnız sol, 2 yalnız sağ kanala uygulanır */
        const sd = b.o ? b.o.side | 0 : 0; if (sd) { const X = sd === 1 ? R : L, Y = sd === 1 ? L : R, t = this.tmp; for (let i = 0; i < n; i++) { t[i] = X[s + i]; X[s + i] = Y[s + i]; } q.run(L, R, s, n, tg); for (let i = 0; i < n; i++) X[s + i] = t[i]; } else q.run(L, R, s, n, tg);
      }
    }
  }
}
class CircuitFx { // fx.cab: devrenin ardındaki kabin { t: tür, lv: dB }
  constructor(fx, fs, os) { if (fx.cab && fx.cab.t >= 0) { this.cab = new DBlock({ type: 'cab', p: { level: fx.cab.lv }, o: { type: fx.cab.t } }, fs, os); this.cv = { mix: 1, level: fx.cab.lv, ab: 0, lo: 20, hi: 20000 }; this.cl = fx.cab.lv; } this.os = os; this.lat = os > 1 ? 31 : 0; this.c = new Circuit(fx.net, fs * os); this.ov = new Over(os); this.po = new Over(os); this.tg = { ...this.c.ctl }; this.x = this.y = 0; this.pb = new Float32Array(128); this.fn = x => { const y = this.c.step(x); if (this.c.probe) this.lp = this.c.pv; return y; }; }
  set(id, _, v) { this.tg[id] = v; }
  run(L, R, N) {
    const c = this.c; let ch = false; for (const k in this.tg) { const d = this.tg[k] - c.ctl[k]; if (d) { c.ctl[k] = Math.abs(d) < 0.002 ? this.tg[k] : c.ctl[k] + d * 0.35; ch = true; } } if (ch) c.rebuild();
    for (let i = 0; i < N; i++) { const o = this.ov.run((L[i] + R[i]) * 0.5, this.fn); this.y = o - this.x + 0.9992 * this.y; this.x = o; L[i] = R[i] = this.y; if (c.probe) this.pb[i] = this.lp; }
    if (this.cab) { this.cv.level += (this.cl - this.cv.level) * 0.2; this.cab.run(L, R, 0, N, this.cv); }
  }
}

/* ---------- Metronom ve looper ---------- */
class Metro {
  constructor(fs) { this.fs = fs; this.on = false; this.bpm = 100; this.beats = 4; this.lv = 0.5; this.o = new Float32Array(128); this.bar = -1; this.beat = 0; this.was = false; this.ph = 0; this.e = 0; this.w = 0; }
  get len() { return this.fs * 60 / clamp(this.bpm, 30, 300); }
  run(N) {
    const { o, fs } = this; this.bar = -1; if (this.on && !this.was) { this.beat = -1; this.ph = this.len; } this.was = this.on;
    for (let i = 0; i < N; i++) {
      if (this.on) { if (this.ph >= this.len) { this.ph -= this.len; this.beat = (this.beat + 1) % this.beats; if (!this.beat) this.bar = i; this.e = 1; this.w = 0; this.f = this.beat ? 1000 : 1600; } this.ph++; }
      if (this.e > 1e-4) { o[i] = Math.sin(this.w) * this.e * this.lv * 0.6; this.w += 2 * Math.PI * this.f / fs; this.e *= 1 - 55 / fs; } else o[i] = 0;
    }
  }
}
/* Durumlar: 0 boş, 1 ölçü başını bekliyor, 2 ilk kayıt, 3 çalıyor, 4 üstüne kayıt, 5 durdu */
class Looper {
  constructor(fs, sec) { this.fs = fs; this.max = Math.floor(fs * sec); this.b = [0, 1].map(() => new Float32Array(this.max)); this.u = [0, 1].map(() => new Float32Array(this.max)); this.F = Math.round(fs * 0.005); this.reset(); this.lv = 1; this.pre = false; this.align = false; }
  reset() { this.st = 0; this.len = this.pos = this.target = this.tail = 0; this.a = this.og = 0; this.uc = this.up = 0; this.un = 0; }
  cmd(k, me) {
    const s = this.st, sync = me.on && this.align;
    if (k === 'main') { if (s === 0) { this.len = 0; this.st = sync ? 1 : 2; } else if (s === 1) this.st = 0; else if (s === 2) { if (sync) { const q = me.len, n = Math.max(1, Math.round(this.len / q)); this.target = Math.min(this.max, Math.round(n * q)); if (this.len >= this.target) this.close(); } else this.close(); } else if (s === 3) { this.st = 4; this.uc = 0; this.up = this.pos; this.un = 1; } else if (s === 4) this.st = 3; else { this.st = 3; this.pos = 0; } }
    else if (k === 'stop') { if (s === 1) this.st = 0; else if (s === 2) { if (this.len > this.F * 4) { this.close(); this.st = 5; } else this.reset(); } else if (s > 2) this.st = 5; }
    else if (k === 'undo') { if (s > 2 && this.un && this.og < 1e-3) { if (s === 4) this.st = 3; for (let c = 0; c < 2; c++) { const b = this.b[c], u = this.u[c]; for (let i = 0, p = this.up; i < this.uc; i++) { const t = b[p]; b[p] = u[p]; u[p] = t; if (++p >= this.len) p = 0; } } this.un = 3 - this.un; } }
    else if (k === 'clear') this.reset();
  }
  /* Başlangıcı, kapanıştan sonra gelen sesle harmanlayarak dikişi yumuşatır */
  close() { const F = this.F, n = this.target || this.len, ex = this.len - n; if (n < F * 4) return this.reset(); for (let c = 0; c < 2; c++) for (let i = 0; i < Math.min(F, ex); i++) { const w = i / F; this.b[c][i] = this.b[c][i] * w + this.b[c][n + i] * (1 - w); } this.tail = Math.min(F, ex); this.len = n; this.pos = ex % n; this.target = 0; this.st = 3; this.a = 1; }
  run(L, R, N, bar) {
    const [p, q] = this.b, [up, uq] = this.u, k = 1 / this.F;
    for (let i = 0; i < N; i++) {
      if (this.st === 1 && i === bar) this.st = 2;
      if (this.st === 2) { p[this.len] = L[i]; q[this.len] = R[i]; this.len++; if (this.len >= (this.target || this.max)) this.close(); }
      else if (this.st >= 3) {
        const x = L[i], y = R[i], o = this.pos; if (this.tail < this.F) { const w = this.tail++ / this.F; p[o] = p[o] * w + x * (1 - w); q[o] = q[o] * w + y * (1 - w); }
        this.a = clamp(this.a + (this.st === 5 ? -k : k), 0, 1); const l = p[o], r = q[o], g = this.a * this.lv; L[i] = x + l * g; R[i] = y + r * g;
        this.og = clamp(this.og + (this.st === 4 ? k : -k), 0, 1); if (this.og > 0) { if (this.uc < this.len) { up[o] = l; uq[o] = r; this.uc++; } p[o] = l + x * this.og; q[o] = r + y * this.og; }
        if (this.st !== 5 || this.a > 0) { if (++this.pos >= this.len) this.pos = 0; }
      }
    }
  }
}
/* ---------- Pedal zinciri ---------- */
/* ln: 0 ayrılmadan önce, 1 ilk çıkış, 2 ikinci çıkış, 3 birleşince */
class Engine {
  constructor(fs) { this.fs = fs; this.ch = []; this.inG = 1; this.outG = 1; this.sel = null; this.probe = 0; const Z = () => new Float32Array(128); this.tl = Z(); this.tr = Z(); this.pl = Z(); this.pr = Z(); this.l2 = Z(); this.r2 = Z(); this.rl = Z(); this.rr = Z(); this.err = null; this.lim = 1;
    this.S = 4096; this.sc = [0, 1, 2].map(() => new Float32Array(this.S)); this.mute = 0; this.mode = 0; this.si = 0; this.pin = 0; this.pout = 0; this.metro = new Metro(fs); this.loop = null;
    this.par = { on: false, n: 2, a: 0, b: 0, c: 0, pa: 0, pb: 0, pc: 0, inv: false }; this.pg = [1, 1, 1, 1, 0, 0]; this.dl = [0, 1, 2].map(() => [new Float32Array(1024), new Float32Array(1024)]); this.l3 = new Float32Array(this.l2.length); this.r3 = new Float32Array(this.l2.length); this.dw = 0; }
  make(d) { return d.kind === 'circuit' ? new CircuitFx(d, this.fs, d.os || 2) : new Digital(d, this.fs, d.os || 2); }
  /* list: [{id,on,rev,fx}] rev değişmediyse çalışan nesne korunur, değiştiyse eskisinden yenisine kısa geçiş yapılır */
  chain(list) {
    const old = new Map(this.ch.map(c => [c.id, c]));
    this.ch = list.map(d => { const o = old.get(d.id), ln = d.ln | 0; if (o && o.rev === d.rev) { o.on = d.on; o.trim = d.trim; o.ln = ln; return o; } let p = null; try { p = d.fx ? this.make(d.fx) : null; } catch (e) { this.err = { id: d.id, m: String(e.message) }; } return { id: d.id, rev: d.rev, ln, on: d.on, trim: d.trim, g: db(d.trim || 0), p, m: o && o.p && p ? o.m : 0, fx: d.fx, pv: o && o.m > 0.01 && p ? o.p : null, pg: o ? o.g : 1, xf: 0 }; });
    this.applyProbe();
  }
  live(id, d) {
    const c = this.ch.find(c => c.id === id); if (!c || !c.p) return;
    if (d.ctl) for (const k in d.ctl) c.p.tg[k] = d.ctl[k]; if (d.cl !== undefined) c.p.cl = d.cl;
    if (d.blocks) { for (const n of d.blocks) { const b = c.p.fx.blocks.find(b => b.id === n.id); if (b) Object.assign(b, n); } c.p.fx.lfo = d.lfo; }
  }
  loopCmd(k, sec) { if (k === 'alloc') { this.loop = this.loop || new Looper(this.fs, sec || 60); return; } if (this.loop) this.loop.cmd(k, this.metro); }
  applyProbe() { for (const c of this.ch) if (c.p && c.p.c) { const n = c.id === this.sel ? this.probe : 0; if (c.p.c.probe !== n) { c.p.c.probe = n < c.p.c.N ? n : 0; c.p.c.rebuild(); } } }
  ped(c, L, R, N) {
    const { tl, tr, S, sc } = this, b0 = this.si, sel = c.id === this.sel; if (sel) { this.got = true; for (let i = 0; i < N; i++) sc[0][(b0 + i) % S] = L[i]; }
    const olc = sel && c.p && c.p.c && c.p.c.probe && !c.on && c.m <= 0.001; // kapalı pedalda prob: devre ölçüm için çalışır, sesi zincire karışmaz
    if (olc) { const { pl, pr } = this; pl.set(L.subarray(0, N)); pr.set(R.subarray(0, N)); c.p.run(pl, pr, N); let y = 0; for (let i = 0; i < N; i++) y += Math.abs(pl[i]); if (!(y < 1e6)) { try { c.p = this.make(c.fx); this.applyProbe(); } catch (e) { c.p = null; } } }
    else if (c.p && (c.on || c.m > 0.001)) {
      for (let i = 0; i < N; i++) { tl[i] = L[i]; tr[i] = R[i]; }
      const { pl, pr } = this; if (c.pv) { pl.set(tl); pr.set(tr); c.pv.run(pl, pr, N); }
      c.p.run(L, R, N); let bad = false; const tg = db(c.trim || 0), xk = 1 / (0.015 * this.fs);
      for (let i = 0; i < N; i++) {
        c.m += ((c.on ? 1 : 0) - c.m) * 0.004; if (!(Math.abs(L[i]) < 1e4) || !(Math.abs(R[i]) < 1e4)) { bad = true; break; } c.g += (tg - c.g) * 0.002; let l = L[i] * c.g, r = R[i] * c.g;
        if (c.pv) { const w = c.xf = Math.min(1, c.xf + xk), a = pl[i] * c.pg, b = pr[i] * c.pg; if (Math.abs(a) < 1e4 && Math.abs(b) < 1e4) { l = a + (l - a) * w; r = b + (r - b) * w; } }
        L[i] = tl[i] + (l - tl[i]) * c.m; R[i] = tr[i] + (r - tr[i]) * c.m;
      }
      if (c.xf >= 1) c.pv = null;
      if (bad) { for (let i = 0; i < N; i++) { L[i] = tl[i]; R[i] = tr[i]; } c.pv = null; c.bad = (c.bad | 0) + 1; c.p = null; if (c.bad < 3) try { c.p = this.make(c.fx); this.applyProbe(); } catch (e) {} if (!c.p) this.err = { id: c.id, m: 'kararsız' }; }
    }
    if (sel) { const q = c.p && c.p.c && c.p.c.probe ? c.p.pb : L; for (let i = 0; i < N; i++) sc[1][(b0 + i) % S] = q[i]; }
  }
  lat(n) { let s = 0; for (const c of this.ch) if (c.ln === n && c.on && c.p) s += c.p.lat | 0; return s; }
  split(L, R, N) { // çıkışlar: ln 1, 2 ve 4 (üçüncü). ln 3 birleşimden sonrasıdır; eski kayıtlar bozulmasın diye numarası değişmedi
    const { l2, r2, l3, r3, dl, par: P, pg } = this, K = P.n === 3 ? 3 : 2, X = [[L, R], [l2, r2], [l3, r3]], LN = [1, 2, 4]; for (let k = 1; k < K; k++) { X[k][0].set(L.subarray(0, N)); X[k][1].set(R.subarray(0, N)); }
    const la = [], D = [], tg = [0, 0, 0, 0, 0, 0]; for (let k = 0; k < K; k++) { for (const c of this.ch) if (c.ln === LN[k]) this.ped(c, X[k][0], X[k][1], N); la[k] = this.lat(LN[k]); }
    const mx = Math.max(...la); for (let k = 0; k < K; k++) { const v = 'abc'[k], g = +P[v] || 0, p = +P['p' + v] || 0; D[k] = Math.min(1000, mx - la[k]); if (P['m' + v] || g <= -59) continue; const s = (k === 1 && P.inv) || (k === 2 && P.inc) ? -1 : 1; tg[2 * k] = s * db(g) * Math.min(1, 1 - p); tg[2 * k + 1] = s * db(g) * Math.min(1, 1 + p); }
    for (let i = 0; i < N; i++) {
      const w = this.dw++ & 1023; let l = 0, r = 0;
      for (let k = 0; k < 3; k++) { const a = dl[k][0], b = dl[k][1]; a[w] = k < K ? X[k][0][i] : 0; b[w] = k < K ? X[k][1][i] : 0; const u = k < K ? (w - D[k]) & 1023 : w; pg[2 * k] += (tg[2 * k] - pg[2 * k]) * 0.002; pg[2 * k + 1] += (tg[2 * k + 1] - pg[2 * k + 1]) * 0.002; l += a[u] * pg[2 * k]; r += b[u] * pg[2 * k + 1]; }
      L[i] = l; R[i] = r;
    }
  }
  run(iL, iR, L, R, N) {
    const { S, sc, metro, loop } = this; let a = 0; for (let i = 0; i < N; i++) { const p = iL[i] * this.inG, q = iR[i] * this.inG; L[i] = this.mode === 1 ? q : p; R[i] = this.mode === 0 ? p : q; this.sc[2][(this.si + i) % this.S] = L[i]; const x = Math.abs(L[i]); if (x > a) a = x; } this.pin = Math.max(this.pin, a);
    this.got = false; const b0 = this.si; metro.run(N); if (loop && loop.pre) loop.run(L, R, N, metro.bar);
    for (const c of this.ch) if (!this.par.on || c.ln === 0) this.ped(c, L, R, N);
    if (this.par.on) { this.split(L, R, N); for (const c of this.ch) if (c.ln === 3) this.ped(c, L, R, N); }
    if (loop && !loop.pre) loop.run(L, R, N, metro.bar);
    a = 0; for (let i = 0; i < N; i++) { let l = L[i] * this.outG, r = R[i] * this.outG; const x = Math.max(Math.abs(l), Math.abs(r)); if (x > a) a = x; const g = x > 0.95 ? 0.95 / x : 1; this.lim = g < this.lim ? g : this.lim + (1 - this.lim) * 0.0003; const u = this.mute ? 0 : this.lim; l *= u; r *= u; if (!this.got) sc[0][(b0 + i) % S] = sc[1][(b0 + i) % S] = l; this.rl[i] = l; this.rr[i] = r; const k = metro.o[i]; L[i] = clamp(l + k, -1, 1); R[i] = clamp(r + k, -1, 1); } this.pout = Math.max(this.pout, a);
    this.si = (b0 + N) % S;
  }
  status() { const l = this.loop, m = this.metro; return { bt: m.on ? m.beat : -1, lp: l ? [l.st, l.pos / this.fs, l.len / this.fs, l.un, l.max / this.fs] : null }; }
  raw() { const o = new Float32Array(this.S); for (let i = 0; i < this.S; i++) o[i] = this.sc[2][(this.si + i) % this.S]; return o; }
  scope() { const o = [new Float32Array(2048), new Float32Array(2048)]; for (let k = 0; k < 2; k++) for (let i = 0; i < 2048; i++) o[k][i] = this.sc[k][(this.si + this.S - 2048 + i) % this.S]; return o; }
}
/* Parça toleransı: net listesinin rastgele bir üretim örneği. o: { r, c, p, s } yüzde; worst: +1/−1 uç */
function vary(net, o, rnd) {
  const u = t => 1 + (rnd() * 2 - 1) * (t || 0) / 100;
  return { ...net, parts: net.parts.map(p => {
    if (p.k === 'R') return { ...p, v: p.v * u(o.r) }; if (p.k === 'C' || p.k === 'L') return { ...p, v: p.v * u(o.c) }; if (p.k === 'P') return { ...p, v: p.v * u(o.p) }; const m = MODELS[p.k] && MODELS[p.k][p.m];
    if (o.s && p.k === 'Q') return { ...p, mo: { ...m, bf: m.bf * u(o.s) } }; if (o.s && p.k === 'J') return { ...p, mo: { ...m, idss: m.idss * u(o.s), vp: m.vp * u(o.s / 2) } }; if (o.s && p.k === 'M') return { ...p, mo: { ...m, vth: m.vth * u(o.s / 3), k: m.k * u(o.s) } }; return p;
  }) };
}
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
return { Notalar, Enstruman, vary, rng, dial, stackS, stackMag, stackZ, STACK, Conv, FFT, irAt, irNorm, Metro, Looper, MODELS, BLOCKS, LFOS, SHAPES, FILT, Circuit, CircuitFx, Digital, DBlock, Engine, Over, taper, norm, denorm, compile, shapeFn, biquad, cabIR, clamp, db };
})();
if (typeof module !== 'undefined') module.exports = PE;
