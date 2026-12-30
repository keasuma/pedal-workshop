/* Ses işleyicisi tarayıcının AudioWorklet ortamında çalışır: atob, window, performance, process yoktur. Her hazır pedal o ortamda açılıp çalınır: node test/worklet.test.js */
const vm = require('vm'), fs = require('fs'), path = require('path'), PE = require('../dist/engine.js'); global.PE = PE; global.SCH = require('../src/netlist.js'); const LIB = require('../src/library.js'); let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? '  ok ' : 'FAIL', n, x); };
const kod = fs.readFileSync(path.join(__dirname, '../dist/worklet.js'), 'utf8');
for (const EN of [false, true]) {
  const msg = []; let C; const g = vm.createContext({ sampleRate: 48000, EN, AudioWorkletProcessor: class { constructor() { this.port = { postMessage: m => msg.push(m) }; } }, registerProcessor: (n, c) => { C = c; } }); vm.runInContext(kod, g); const w = new C(), F = 48000, N = F * .8 / 128 | 0;
  const L = [...LIB.CIR.map((c, i) => [c[0], LIB.circuit(i)]), ...LIB.DIG.map((c, i) => [c[0], LIB.digital(i), c[4]])], hata = [], sessiz = [];
  for (const [ad, p, tur] of L) {
    const fx = p.kind === 'circuit' ? { kind: 'circuit', net: SCH.netlist(p.sch).net, os: 1, cab: p.cab || null } : { kind: 'digital', os: 1, blocks: p.blocks, lfo: p.lfo }; msg.length = 0;
    w.port.onmessage({ data: { t: 'chain', list: [{ id: ad, rev: 1, on: true, trim: 0, fx }] } }); let fark = 0, tepe = 0, k = 0;
    for (let b = 0; b < N; b++) { const x = new Float32Array(128), o = [new Float32Array(128), new Float32Array(128)]; for (let i = 0; i < 128; i++, k++) { const t = k / F - .05; x[i] = t < 0 ? 0 : .2 * Math.exp(-2 * t) * (Math.sin(1382.3 * t) + .5 * Math.sin(2764.6 * t) + .3 * Math.sin(4146.9 * t)); } w.process([[x]], [o]); for (let i = 0; i < 128; i++) { fark = Math.max(fark, Math.abs(o[0][i] - x[i])); tepe = Math.max(tepe, Math.abs(o[0][i])); } }
    if (msg.some(m => m.t === 'err')) hata.push(ad); if (tur === 'Enstrüman' && (fark < .02 || tepe < .02)) sessiz.push(ad);
  }
  ok(`${EN ? 'İngilizce' : 'Türkçe'}: ${L.length} pedal ses işleyicisinde açılıyor`, !hata.length, hata.join(', ')); ok('enstrümanlar gitarı olduğu gibi geçirmiyor', !sessiz.length, sessiz.join(', '));
}
console.log(bad ? bad + ' HATA' : 'hepsi geçti'); process.exit(bad ? 1 : 0);
