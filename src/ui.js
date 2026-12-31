{
'use strict';
const DIL = globalThis.EN ? 'en' : 'tr'; // arayüz dili; İngilizce kopya derlemede arac/dil.js ile üretilir
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), cp = LIB.cp, { KIND, pins, netlist, val, ad } = SCH, { BLOCKS, MODELS, clamp } = PE;
let toastT; const toast = m => { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 4500); };
const isCtl = k => k === 'P' || k === 'S' || k === 'SD';
const NAMES = Object.fromEntries(LIB.CIR.map((c, i) => [c[0], i])), DN = Object.fromEntries(LIB.DIG.map((c, i) => [c[0], i]));

/* ================= Kabin IR kütüphanesi =================
   Bloklar yalnızca anahtarı tutar; ses verisi ayrı saklanır ki geri alma geçmişi şişmesin */
let IRS = {}; try { IRS = JSON.parse(localStorage.getItem('pedal-ir')) || {}; } catch (e) {}
const irData = new Map(), f2b = f => { const u = new Uint8Array(f.buffer, f.byteOffset, f.byteLength); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, b2f = s => new Float32Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
const okIr = q => { try { return q && typeof q.n === 'string' && [q.l, ...(q.r ? [q.r] : [])].every(x => { const f = b2f(x); return f.length > 0 && f.length <= 8192 && f.every(v => Math.abs(v) < 100); }); } catch (e) { return false; } };
const irKey = q => { let h = 5381; const s = q.l + (q.r || ''); for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return 'ir' + h.toString(36) + s.length.toString(36); };
const irSave = () => { try { localStorage.setItem('pedal-ir', JSON.stringify(IRS)); return true; } catch (e) { return false; } };
const irAdd = q => { const k = irKey(q); IRS[k] = { n: q.n.slice(0, 60), l: q.l, ...(q.r ? { r: q.r } : {}) }; return k; };
const irMerge = o => { if (!o || typeof o !== 'object') return; let n = 0; for (const k in o) if (/^ir\w+$/.test(k) && !Object.hasOwn(IRS, k) && okIr(o[k])) { IRS[k] = { n: o[k].n.slice(0, 60), l: o[k].l, ...(o[k].r ? { r: o[k].r } : {}) }; n++; } if (n) irSave(); };
const irGet = k => { if (!k || !Object.hasOwn(IRS, k)) return undefined; if (!irData.has(k)) irData.set(k, { fs: 48000, l: b2f(IRS[k].l), ...(IRS[k].r ? { r: b2f(IRS[k].r) } : {}) }); return irData.get(k); };
const irClean = b => { if (Array.isArray(b.ir)) { const q = { n: String(b.irn || 'IR'), l: f2b(Float32Array.from(b.ir.slice(0, 8192), Number)) }; if (okIr(q)) { b.irk = irAdd(q); irSave(); } } delete b.ir; delete b.irn; for (const k of ['irk', 'irk2']) if (b[k] !== undefined && !/^ir\w+$/.test(b[k])) delete b[k]; };
const irsOf = list => { const o = {}; for (const p of list) for (const q of [p, p.ab?.alt]) for (const b of q?.blocks || []) for (const k of [b.irk, b.irk2]) if (k && IRS[k]) o[k] = IRS[k]; return o; };
const okMap = m => m && ['cc', 'note', 'pc', 'key'].includes(m.s) && typeof m.t === 'string' && m.t.length < 80 && (m.n = m.s === 'key' ? String(m.n).slice(0, 30) : m.n | 0, m.ch = m.ch | 0, m.lo = clamp(+m.lo || 0, 0, 1), m.hi = clamp(isFinite(m.hi) ? +m.hi : 1, 0, 1), m.md = m.md === 'izle' ? 'izle' : 'bas', true);

/*GORUNUM*/
/* ================= Durum, geri alma, saklama ================= */
const start = () => ({ v: 1, par: { on: false, n: 1, a: 0, b: 0, c: 0, pa: 0, pb: 0, pc: 0, inv: false }, midi: [], chain: [LIB.circuit(NAMES['Tube Screamer']), LIB.circuit(NAMES['RAT']), LIB.digital(DN['Chorus']), LIB.digital(DN['4x12 Cabinet']), LIB.digital(DN['Analog Delay']), LIB.digital(DN['Reverb'])].map((p, i) => (p.on = i !== 1 && i !== 2, clean(p))) });
let rig, sel, undo = [], redo = [], lastKey = '', lastT = 0;
const okPedal = p => p && typeof p.id === 'string' && /^[\w-]+$/.test(p.id) && (p.kind === 'circuit' ? Array.isArray(p.sch?.parts) && p.sch.parts.every(q => KIND[q.k] && Number.isInteger(q.x) && Number.isInteger(q.y) && /^[\w-]+$/.test(q.id) && (!q.m || MODELS[q.k]?.[q.m])) && Array.isArray(p.sch.wires) && p.sch.wires.every(w => w.length === 4 && w.every(Number.isInteger)) : p.kind === 'digital' && Array.isArray(p.blocks) && p.blocks.every(b => Object.hasOwn(BLOCKS, b.type) && /^[\w-]+$/.test(b.id)) && Array.isArray(p.lfo));
const part = p => p.kind === 'circuit' ? { sch: p.sch, trim: p.trim, os: p.os, cab: p.cab || null } : { blocks: p.blocks, lfo: p.lfo, trim: p.trim, os: p.os };
/* Pedalın yeri (ln): 0 ayrılmadan önce, 1, 2 ve 4 çıkışlar (4 = üçüncü), 3 birleşince */
const CIK = [1, 2, 4], SIRA = [0, 1, 2, 4, 3], cik = () => CIK.slice(0, rig.par.n), yerler = () => [0, ...cik(), 3];
const clean = p => { p.ln = SIRA.includes(p.ln) ? p.ln : 0; if (p.ab) { const q = { id: p.id, kind: p.kind, ...p.ab.alt, ab: undefined }; if (okPedal(q)) p.ab = { cur: p.ab.cur === 'B' ? 'B' : 'A', alt: part(clean(q)) }; else delete p.ab; } if (p.blocks) p.blocks.forEach(irClean); p.name = String(p.name || 'Pedal').slice(0, 40); p.color = /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : LIB.COL[0]; lookClean(p); p.trim = clamp(+p.trim || 0, -40, 24); LIB.etiket(p.tpl, p); if (p.ab) LIB.etiket(p.tpl, p.ab.alt); if (p.kind === 'circuit' && p.cab && [-1, 0, 1, 2, 4, 5, 6, 7, 8, 9].includes(p.cab.t)) p.cab = { t: p.cab.t, lv: clamp(+p.cab.lv || 0, -24, 24) }; else delete p.cab; p.os = [1, 2, 4].includes(p.os) ? p.os : 2; p.on = !!p.on; if (p.blocks) for (const b of p.blocks) { b.p = Object.fromEntries(Object.entries(BLOCKS[b.type].p).map(([k, D]) => [k, isFinite(b.p?.[k]) ? clamp(+b.p[k], D.min, D.max) : D.def])); if (b.rg) { const r = {}; for (const [k, q] of Object.entries(b.rg)) { const D = Object.hasOwn(BLOCKS[b.type].p, k) && BLOCKS[b.type].p[k]; if (D && Array.isArray(q) && q.length === 2 && q.every(isFinite) && q[0] < q[1] && q[0] >= D.min && q[1] <= D.max) { r[k] = [+q[0], +q[1]]; b.p[k] = clamp(b.p[k], ...r[k]); } } if (Object.keys(r).length) b.rg = r; else delete b.rg; } b.mod = b.mod || {}; b.pin = (b.pin || []).filter(k => Object.hasOwn(BLOCKS[b.type].p, k)); b.o = { type: (b.o?.type | 0), ...([1, 2].includes(b.o?.side) ? { side: b.o.side } : {}) }; if (b.ad) { b.ad = Object.fromEntries(b.pin.filter(k => typeof b.ad[k] === 'string' && b.ad[k]).map(k => [k, b.ad[k].slice(0, 16)])); if (!Object.keys(b.ad).length) delete b.ad; } } return p; };
const load = s => { const d = JSON.parse(s); if (!d || !Array.isArray(d.chain) || !d.chain.every(okPedal)) throw new Error('biçim'); irMerge(d.irs); delete d.irs; d.chain.forEach(clean); const q = d.par || {}, n = (v, a, b) => clamp(+v || 0, a, b); d.par = { on: !!q.on, n: !q.on ? 1 : q.n === 3 ? 3 : 2, a: n(q.a, -60, 12), b: n(q.b, -60, 12), c: n(q.c, -60, 12), pa: n(q.pa, -1, 1), pb: n(q.pb, -1, 1), pc: n(q.pc, -1, 1), inv: !!q.inv, inc: !!q.inc, ma: !!q.ma, mb: !!q.mb, mc: !!q.mc }; if (d.par.n < 3) d.chain.forEach(p => { if (p.ln === 4) p.ln = d.par.n > 1 ? 2 : 0; }); d.midi = Array.isArray(d.midi) ? d.midi.filter(okMap) : []; return d; };
try { rig = load(localStorage.getItem('pedal-rig')); } catch (e) { rig = start(); }
let mine = []; try { mine = JSON.parse(localStorage.getItem('pedal-mine')).filter(okPedal).map(clean); } catch (e) {}
sel = rig.chain[0]?.id;
const cur = () => rig.chain.find(p => p.id === sel);
let snap = JSON.stringify(rig), saveT;
/* Her değişiklikten sonra çağrılır; aynı key ile art arda gelenler tek geri alma adımıdır */
function commit(key = '') {
  const s = JSON.stringify(rig); if (s === snap) return; const n = Date.now();
  if (!key || key !== lastKey || n - lastT > 900) { undo.push(snap); if (undo.length > 120) undo.shift(); } redo = []; lastKey = key; lastT = n; snap = s; save(); btns();
}
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem('pedal-rig', JSON.stringify(rig)); localStorage.setItem('pedal-mine', JSON.stringify(mine)); } catch (e) {} }, 300); };
function hist(a, b) { dc = null; hear = null; if (!a.length) return; b.push(snap); snap = a.pop(); rig = JSON.parse(snap); lastKey = ''; if (!cur()) sel = rig.chain[0]?.id; pick = new Set(); save(); all(); }
const btns = () => { if ($('un')) { $('un').disabled = !undo.length; $('re').disabled = !redo.length; } };

/* ================= Ses ================= */
const A = { ctx: null, node: null, post: () => {}, fallback: false }; let src = 'mic', stream, file, meter = null, recd = null, cpuT = '', probe = null;
const nets = new Map();
const netOf = p => { const k = JSON.stringify(p.sch); let c = nets.get(p.id); if (!c || c.k !== k) nets.set(p.id, c = { k, ...netlist(p.sch) }); return c; };
function fxOf(p) {
  if (p.kind === 'circuit') { const n0 = netOf(p); if (!n0.ok) return { rev: 'x', fx: null }; const n = hear?.id === p.id ? { net: PE.vary(n0.net, tol, PE.rng(hear.seed)) } : n0, st = { ...n.net, parts: n.net.parts.map(({ t, ...q }) => q) }; return { rev: p.os + JSON.stringify(st) + (p.cab ? 'k' + p.cab.t : ''), fx: { kind: 'circuit', net: n.net, os: p.os, cab: p.cab } }; }
  return { rev: p.os + JSON.stringify(p.blocks.map(b => [b.id, b.type, b.o, b.curve, b.code, b.irk, b.irk2])), fx: { kind: 'digital', blocks: p.blocks.map(b => b.type === 'cab' && b.o.type === 3 ? { ...b, ir: irGet(b.irk) || irGet(b.irk2), ir2: b.irk && b.irk2 ? irGet(b.irk2) : undefined } : b), lfo: p.lfo, os: p.os } };
}
const sent = {}; let first = false;
function sync() { // zinciri motora yolla
  if (!A.ctx) return; const list = rig.chain.map(p => { const f = fxOf(p); return { id: p.id, ln: rig.par.on ? p.ln : 0, on: p.on, trim: p.trim, ...f }; });
  const slim = list.map(d => sent[d.id] === d.rev ? { ...d, fx: undefined } : d); for (const k in sent) delete sent[k]; for (const d of list) sent[d.id] = d.rev;
  A.post({ t: 'set', v: { par: rig.par } }); A.post({ t: 'chain', list: slim }); for (const p of rig.chain) live(p); sendProbe();
}
function live(p) { if (!A.ctx) return; A.post({ t: 'live', id: p.id, d: p.kind === 'circuit' ? { ctl: Object.fromEntries(p.sch.parts.filter(q => isCtl(q.k)).map(q => [q.id, +q.t])), cl: p.cab ? p.cab.lv : 0 } : { blocks: p.blocks.map(b => ({ id: b.id, p: b.p, mod: b.mod, on: b.on })), lfo: p.lfo } }); }
function sendProbe() { const p = cur(); let n = 0; if (p?.kind === 'circuit' && probe) { n = netOf(p).at(...probe); if (n < 0) { probe = null; n = 0; } } A.post({ t: 'set', v: { sel, probe: n } }); }
let chnW = '0', micN = 0, bolucu = null; const yenidenAc = () => { if (A.ctx) { stopAll(); setTimeout(() => $('go').click(), 300); } };
const sendSet = () => { A.post({ t: 'set', v: { inG: PE.db(+$('ig').value), outG: PE.db(+$('og').value), mode: kanal().mode } }); };
async function boot() {
  if (A.native = $('sys').value) return bootNative();
  const C = window.AudioContext || window.webkitAudioContext; A.ctx = new C({ latencyHint: 0, ...(hizSec() ? { sampleRate: hizSec() } : {}) }); const out = $('dout').value; if (out && A.ctx.setSinkId) await A.ctx.setSinkId(out).catch(() => {});
  const code = $('eng').textContent.replace(/<\\\/script/g, '</script') + '\n' + $('wk').textContent; let ok = false;
  if (A.ctx.audioWorklet) for (const u of [...(location.protocol === 'app:' ? [() => 'worklet.js'] : []), () => URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), () => 'data:text/javascript;charset=utf-8,' + encodeURIComponent(code), () => 'worklet.js']) { try { await A.ctx.audioWorklet.addModule(u()); ok = true; break; } catch (e) { console.warn('worklet', e.name, e.message); } }
  if (ok) { A.node = new AudioWorkletNode(A.ctx, 'pedal', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] }); A.node.port.onmessage = e => onMsg(e.data); A.post = m => A.node.port.postMessage(m); A.node.onprocessorerror = () => toast('Ses motoru durdu. Sesi kapatıp yeniden başlat.'); }
  else { // AudioWorklet engellenmişse ana iş parçacığında çalış
    A.fallback = true; const h = { e: new PE.Engine(A.ctx.sampleRate), busy: 0, n: 0, rec: null }, N = 1024, RL = new Float32Array(N), RR = new Float32Array(N); A.node = A.ctx.createScriptProcessor(N, 2, 2); A.post = m => hostMessage(h, cp2(m), onMsg);
    A.node.onaudioprocess = e => { const t = performance.now(), I = [0, 1].map(c => e.inputBuffer.getChannelData(c)), O = [0, 1].map(c => e.outputBuffer.getChannelData(c)); for (let s = 0; s < N; s += 128) { h.e.run(I[0].subarray(s, s + 128), I[1].subarray(s, s + 128), O[0].subarray(s, s + 128), O[1].subarray(s, s + 128), 128); RL.set(h.e.rl, s); RR.set(h.e.rr, s); } O.L = RL; O.R = RR; h.busy += performance.now() - t; hostTick(h, O, onMsg); };
  }
  A.node.connect(A.ctx.destination); for (const k in sent) delete sent[k]; sendSet(); sync(); sendTempo(1);
}
const cp2 = m => structuredClone(m);
let srcNode, riffBuf;
function stopSrc() { if (srcNode) { try { srcNode.stop?.(); } catch (e) {} srcNode.disconnect(); bolucu?.disconnect(); bolucu = null; srcNode = null; } stream?.getTracks().forEach(t => t.stop()); stream = null; }
/* Çok kanallı girişte seçilen çifti ayırıp motora ver */
function micBagla() { const c = A.ctx, i = kanal().ic; srcNode.disconnect(); bolucu?.disconnect(); bolucu = c.createChannelSplitter(micN); const m = c.createChannelMerger(2); srcNode.connect(bolucu); bolucu.connect(m, i, 0); bolucu.connect(m, Math.min(i + 1, micN - 1), 1); m.connect(A.node); kanalDene(bolucu); }
/* Windows kartın kanallarını ikiye indirip verebilir; o zaman üçüncü ve sonrası tam sıfır gelir ve gitar duyulmazdı: ilk ikiye dön */
async function kanalDene(b) {
  const L = Array.from({ length: micN }, (_, i) => { const a = A.ctx.createAnalyser(); b.connect(a, i); return a; }), x = new Float32Array(2048), g = L.map(() => 0);
  for (let k = 0; k < 12; k++) { await new Promise(r => setTimeout(r, 100)); if (b !== bolucu || !A.ctx) return; L.forEach((a, i) => { a.getFloatTimeDomainData(x); for (const v of x) g[i] = Math.max(g[i], Math.abs(v)); }); }
  L.forEach(a => { try { b.disconnect(a); } catch (e) {} }); if (Math.max(g[0], g[1]) > 0 && !g.slice(2).some(v => v > 0)) { srcNode.disconnect(); bolucu = null; micN = 2; srcNode.connect(A.node); kanallar(); sendSet(); cardShow(); }
}
async function openSrc() {
  stopSrc(); const c = A.ctx; if (!c) return; if (A.native) return srcNative();
  if (src === 'mic') {
    const go = (id, n = 2) => navigator.mediaDevices.getUserMedia({ audio: { deviceId: id ? { exact: id } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false, latency: 0, channelCount: { ideal: n } } });
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Burada ses girişi kullanılamıyor');
    stream = await go($('din').value); await devices();
    if (!$('din').value) { const k = kartUcu(cards.filter(cardHit), 'audioinput'); if (k) { $('din').value = k.deviceId; const cur0 = stream.getAudioTracks()[0].getSettings().deviceId; if (cur0 !== k.deviceId) { stream.getTracks().forEach(t => t.stop()); stream = await go(k.deviceId); } toast('Ses kartı giriş olarak seçildi.'); } else toast('Ses kartı görünmüyor, varsayılan giriş kullanılıyor. Dahili mikrofonsa ötmemesi için kulaklık tak.'); }
    // ikiden çok girişli kart: bütün kanalları açmayı dene, olmazsa ilk ikisiyle kal
    const T0 = stream.getAudioTracks()[0], cm = Math.min(32, T0.getCapabilities?.().channelCount?.max || 2); micN = T0.getSettings().channelCount || 2;
    if (cm > 2 && micN < cm) { const id = T0.getSettings().deviceId; T0.stop(); stream = await go(id, cm).catch(() => go(id)); micN = stream.getAudioTracks()[0].getSettings().channelCount || 2; }
    kanallar(); sendSet();
    stream.getAudioTracks()[0].onended = () => { toast('Giriş bağlantısı koptu. Kabloyu kontrol et; yeniden takınca ses kendiliğinden başlar.'); stopAll(); cardLost = true; };
    srcNode = c.createMediaStreamSource(stream);
  } else {
    if (src === 'file' && !file) { $('af').click(); return; }
    srcNode = c.createBufferSource(); srcNode.buffer = src === 'file' ? file : (riffBuf = riffBuf || riff(c)); srcNode.loop = true; srcNode.start();
  }
  if (src === 'mic' && micN > 2) { srcNode.channelInterpretation = 'discrete'; micBagla(); } else srcNode.connect(A.node);
}
async function devices() {
  if (!navigator.mediaDevices?.enumerateDevices) return; const l = await navigator.mediaDevices.enumerateDevices().catch(() => []);
  for (const [id, kind] of [['din', 'audioinput'], ['dout', 'audiooutput']]) { const s = $(id), v = s.value; s.replaceChildren(new Option('Varsayılan', ''), ...l.filter(d => d.kind === kind && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications' && d.label).map(d => new Option(d.label, d.deviceId))); if ([...s.options].some(o => o.value === v)) s.value = v; } cardShow(l);
}
/* Karplus-Strong ile üretilen kuru gitar rifi */
function riff(c) {
  const fs = c.sampleRate, T = 7.2, b = c.createBuffer(1, fs * T, fs), y = b.getChannelData(0), n = (m, t, d, g = 1) => { const f = 440 * Math.pow(2, (m - 69) / 12), P = fs / f - 0.5, N = P | 0, fr = P - N, z = new Float32Array(N + 2); let l = 0; for (let i = 0; i < N + 2; i++) { l += (Math.random() * 2 - 1 - l) * 0.55; z[i] = l; } let q = 0, pr = 0; const s0 = t * fs | 0, E = d * fs | 0, k = Math.round(N * 0.18); for (let i = 0; i < E; i++) { const j = (q + 1) % (N + 2), a = z[q], v = a * (1 - fr) + z[j] * fr, o = 0.996 * (0.5 * v + 0.5 * pr); pr = v; const pick = a - z[(q + k) % (N + 2)]; if (s0 + i < y.length) y[s0 + i] += pick * 0.3 * g * Math.min(1, (E - i) / (0.02 * fs)); z[q] = o; q = j; } };
  const e = .3; [[40, 0], [40, 1], [52, 2], [40, 3], [50, 4], [40, 5], [47, 6], [50, 7]].forEach(([m, i]) => n(m, i * e, e * .95)); [[45, 52, 57], [43, 50, 55]].forEach((ch, i) => ch.forEach((m, j) => n(m, 2.4 + i * .6 + j * .012, .58, .7))); [64, 67, 69, 71, 69, 67, 64, 62].forEach((m, i) => n(m, 3.6 + i * .3, i === 7 ? 1.4 : .45, .9));
  let m = 0; for (const v of y) m = Math.max(m, Math.abs(v)); for (let i = 0; i < y.length; i++) y[i] *= 0.32 / m; return b;
}
function stopAll() { stopSrc(); if (recd) $('rec').click(); A.ctx?.close(); A.ctx = null; A.post = () => {}; $('go').textContent = 'Sesi başlat';  $('go').classList.remove('stop'); cardShow(); $('stat').textContent = 'Ses kapalı'; stripShow({ lp: null, bt: -1 }); $('im').style.width = $('om').style.width = 0; first = false; }
$('go').onclick = async () => {
  if (A.ctx) return stopAll(); $('go').disabled = true;
  try { await boot(); await A.ctx.resume(); $('go').textContent = 'Sesi durdur'; $('go').classList.add('stop'); await openSrc(); stat(); cardShow(); }
  catch (e) { const m = { NotAllowedError: 'Ses girişine izin yok. Windows Ayarlar, Gizlilik, Mikrofon bölümünde masaüstü uygulamalarına izin ver (tarayıcıdaysan sayfa iznini aç).', NotFoundError: 'Ses girişi bulunamadı. Ses kartı takılı mı?', NotReadableError: 'Giriş başka bir program tarafından kullanılıyor.' }[e.name] || 'Ses açılamadı: ' + e.message; if (src === 'mic' && A.ctx) { toast(m); $('stat').textContent = 'Giriş yok'; } else { stopAll(); toast(m); } }
  $('go').disabled = false;
};
$('src').onchange = async e => { src = e.target.value; srcUi(); if (src === 'file' && !file) return $('af').click(); if (A.ctx) await openSrc().catch(e => toast(e.name === 'NotAllowedError' ? 'Ses girişine izin verilmedi.' : 'Giriş açılamadı: ' + e.message)); };
const srcUi = () => { $('lin').hidden = !!$('sys').value; $('lbuf').hidden = !$('sys').value || $('sys').value === 'JACK'; $('lmode').hidden = !window.pedalNative || !!$('sys').value; $('lout').hidden = !!$('sys').value || !('setSinkId' in (window.AudioContext || function () {}).prototype); };
$('din').onchange = () => { kartSec($('din')); micN = 0; kanallar(); A.ctx && openSrc().catch(e => toast('Giriş açılamadı: ' + e.message)); }; $('dout').onchange = e => A.ctx?.setSinkId?.(e.target.value).catch(e => toast('Çıkış seçilemedi: ' + e.message)); $('chn').onchange = () => { if (A.native && kanal().ic !== A.ic) yenidenAc(); else { if (A.ctx && !A.native && src === 'mic' && srcNode && micN > 2) micBagla(); sendSet(); } };
$('ig').oninput = $('og').oninput = () => { $('igo').textContent = $('ig').value + ' dB'; $('ogo').textContent = $('og').value + ' dB'; sendSet(); try { localStorage.setItem('pedal-io', JSON.stringify([$('ig').value, $('og').value, src, chnW])); } catch (e) {} };
$('chn').addEventListener('change', () => { kanalSec(); $('ig').oninput(); });
$('af').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const c = A.ctx || new OfflineAudioContext(1, 1, 48000); file = await c.decodeAudioData(await f.arrayBuffer()); src = $('src').value = 'file'; if (A.ctx) await openSrc(); else toast('Dosya hazır. "Sesi başlat" ile çal.'); } catch (x) { toast('Bu dosya ses olarak açılamadı.'); } };
navigator.mediaDevices?.addEventListener?.('devicechange', devices);
function stat() { const c = A.ctx; if (!c) return; const l = ((c.baseLatency || 0) + (c.outputLatency || 0)) * 1000; $('stat').textContent = `${(c.sampleRate / 1000).toFixed(1)} kHz, çıkış gecikmesi ${l.toFixed(0)} ms${cpuT}${A.fallback ? ', yedek motor' : ''}`; }
function onMsg(m) {
  if (m.t === 'm') { meter = m; watchHealth(m); const d = x => clamp((20 * Math.log10(x + 1e-6) + 60) / 60 * 100, 0, 100); for (const [i, v] of [['im', m.i], ['om', m.o]]) { $(i).style.width = d(v) + '%'; if (i === 'im') $('cim').style.width = d(v) + '%'; $(i).classList.toggle('hot', v > 0.95); } if (m.raw) tune(m.raw); stripShow(m); requestAnimationFrame(draw); }
  else if (m.t === 'cpu') { cpuV = m.v; cpuT = `, işlemci %${Math.round(m.v * 100)}`; stat(); if (m.v > 0.9) toast('İşlemci yetişmiyor: ağır bir pedalı kapat ya da kalitesini 1x yap. Ayrıntı: Kılavuz, Ses bozuluyorsa.'); }
  else if (m.t === 'err') { const p = rig.chain.find(p => p.id === m.id); toast(`${p?.name || 'Pedal'}: ${m.m === 'kararsız' ? 'devre kararsız hale geldi ve susturuldu. Geri besleme yolunu kontrol et.' : 'devre çözülemedi. Kısa devre var mı?'}`); }
  else if (m.t === 'rec' && recd) { recd.push(...m.d); if (m.end) { const d = recd; recd = null; wav(d); } }
}
async function give(name, blob) {
  if (window.claude?.use) { const d = await claude.use('downloads').catch(() => null); if (d) return d.save({ filename: name, data: blob }).catch(() => toast('Kaydedilmedi.')); }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3);
}
function wav(ch) {
  const n = ch.reduce((s, x) => s + x.length, 0), h = new DataView(new ArrayBuffer(44)), fs = A.ctx?.sampleRate || lastFs, S = (o, s) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0))); if (!n) return;
  S(0, 'RIFF'); h.setUint32(4, 36 + n * 2, true); S(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 2, true); h.setUint32(24, fs, true); h.setUint32(28, fs * 4, true); h.setUint16(32, 4, true); h.setUint16(34, 16, true); S(36, 'data'); h.setUint32(40, n * 2, true);
  give('kayit.wav', new Blob([h, ...ch], { type: 'audio/wav' }));
}
let lastFs = 48000; $('rec').onclick = () => { if (!A.ctx) return toast('Önce sesi başlat.'); lastFs = A.ctx.sampleRate; const on = $('rec').getAttribute('aria-pressed') !== 'true'; $('rec').setAttribute('aria-pressed', on); $('rec').textContent = on ? 'Kaydı bitir' : 'Kaydet'; if (on) recd = []; A.post({ t: 'rec', on }); };
$('tuner').onclick = () => { const on = $('tun').hidden; $('tun').hidden = !on; $('tuner').setAttribute('aria-pressed', on); $('tun').textContent = A.ctx ? '–' : 'Sesi başlat'; A.post({ t: 'tuner', on }); A.post({ t: 'set', v: { mute: on ? 1 : 0 } }); };
function pitch(x, fs) { // McLeod benzeri normalize öz ilinti
  let e = 0; for (const v of x) e += v * v; if (e / x.length < 2e-6) return 0; const M = Math.min(x.length >> 1, fs / 55 | 0), W = x.length - M, r = new Float32Array(M + 1);
  for (let l = fs / 1200 | 0; l <= M; l++) { let a = 0, b = 0; for (let i = 0; i < W; i += 1) { a += x[i] * x[i + l]; b += x[i] * x[i] + x[i + l] * x[i + l]; } r[l] = 2 * a / (b + 1e-12); }
  let mx = 0; for (const v of r) mx = Math.max(mx, v); if (mx < 0.8) return 0; for (let l = (fs / 1200 | 0) + 1; l < M; l++) if (r[l] > 0.9 * mx && r[l] >= r[l - 1] && r[l] >= r[l + 1]) { const a = r[l - 1], b = r[l], c = r[l + 1]; return fs / (l + 0.5 * (a - c) / (a - 2 * b + c || 1)); } return 0;
}
let tk = 0; function tune(x) { if (tk++ % 3) return; const f = pitch(x, A.ctx.sampleRate); if (!f) return; const m = 69 + 12 * Math.log2(f / 440), n = Math.round(m), c = Math.round((m - n) * 100); $('tun').textContent = `${['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'][(n % 12 + 12) % 12]} ${Math.abs(c) < 4 ? '✓' : c > 0 ? '+' + c : '−' + -c}`; $('tun').style.color = Math.abs(c) < 4 ? 'var(--ok)' : 'var(--acc)'; }

/* ================= Düğmeler ================= */
/* Bir pedalın yüzündeki kontroller */
function ctls(p) {
  if (p.kind === 'circuit') return p.sch.parts.filter(q => isCtl(q.k)).map(q => ({ k: q.id, n: q.name || (q.k === 'P' ? 'Pot' : 'Switch'), sw: q.k !== 'P', get: () => +q.t, set: v => q.t = v, txt: () => q.k === 'P' ? `%${Math.round(q.t * 100)}` : q.t > .5 ? 'açık' : 'kapalı', def: 0.5 }));
  return p.blocks.flatMap(b => (b.pin || []).map(k => { const D = PE.dial(b, k); return { k: b.id + '.' + k, n: b.ad?.[k] || LIB.YUZAD[b.type][k], get: () => PE.norm(D, b.p[k]), set: v => b.p[k] = PE.denorm(D, v), txt: () => fmt(D, b.p[k]), def: PE.norm(D, D.def) }; }));
}
const fmt = (D, v) => { const a = Math.abs(v); if (D.n === 'Oktav') { const o = Math.round(v); return o ? (o > 0 ? '+' : '−') + Math.abs(o) : '0'; } return (D.max === 1 && !D.u && D.min === 0 ? `%${Math.round(v * 100)}` : (a >= 100 ? Math.round(v) : a >= 10 ? v.toFixed(1) : v.toFixed(2)) + (D.u ? ' ' + D.u : '')).replace('-', '−'); };
function turn(p, c, v) { c.set(clamp(v, 0, 1)); const w = $('board').querySelector(`[data-id="${p.id}"] [data-k="${CSS.escape(c.k)}"]`); if (w) showKnob(w, c); live(p); commit('k' + p.id + c.k); if (p.id === sel) knobEdit(c.k); }
function bindKnobs(root, p) {
  const list = [...ctls(p), ...kabCtl(p)]; root.querySelectorAll('[data-k]').forEach(el => {
    const c = list.find(c => c.k === el.dataset.k); if (!c) return;
    const put = v => turn(p, c, v);
    el.onpointerdown = e => { if (e.button) return; e.stopPropagation(); if (sel !== p.id) choose(p.id); if (c.sw) return; e.preventDefault();
      let y = e.clientY, x = e.clientX, v = c.get(); const mv = m => { v = clamp(v + (y - m.clientY + (m.clientX - x) * .5) / (m.shiftKey ? 900 : 180), 0, 1); y = m.clientY; x = m.clientX; put(v); }, up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); };
    el.onclick = e => { e.stopPropagation(); if (c.sw) put(c.get() > .5 ? 0 : 1); }; el.ondblclick = e => { e.stopPropagation(); if (!c.sw) put(c.def); };
    el.onwheel = e => { if (c.sw) return; e.preventDefault(); put(c.get() - Math.sign(e.deltaY) * .02); };
    el.onkeydown = e => { const d = { ArrowUp: .02, ArrowRight: .02, ArrowDown: -.02, ArrowLeft: -.02, PageUp: .1, PageDown: -.1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); put(c.sw ? +(d > 0) : c.get() + d); } };
  });
}
function showKnob(el, c) { const t = c.get(); el.innerHTML = (c.sw ? swSvg(t > .5) : knobSvg(t, el.closest('.ped')?.dataset.kn, !!el.closest('.yuz') && c.k !== '~kabin')) + (c.k === '~kabin' ? '' : `<span>${esc(el.closest('.yuz') ? dugmeAd(c.n) : c.n)}</span>`); if (c.k !== '~kabin') fitLab(el.lastChild); el.title = `${c.n}: ${c.txt()}`; el.setAttribute('aria-valuenow', Math.round(t * 100)); el.setAttribute('aria-valuetext', c.txt()); el.setAttribute('aria-label', c.n); }

/* ================= Pedal tahtası ================= */
function board() {
  const sx = $('board').scrollLeft;
  const P = rig.par, one = p => { const c = ctls(p).slice(0, 9), F = faceOf(p, `<span class="led"></span><div class="kn">${c.map(c => `<div class="knob" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" data-k="${esc(c.k)}"></div>`).join('')}</div>`, c); return `<article class="ped ${F.l.g === 'pedal' ? `n${Math.min(c.length, 9)} ${c.length > 4 ? 'w' : ''}` : F.l.g} ${p.on ? 'on' : ''} ${p.id === sel ? 'sel' : ''}" data-id="${p.id}" data-kn="${F.l.k}" draggable="true" tabindex="0" title="${p.kind === 'circuit' ? 'Devre' : 'Dijital efekt'}" style="${F.style};--n:${Math.min(c.length, 9)}">${F.body}<button class="foot" aria-label="${esc(p.name)} aç/kapat" aria-pressed="${p.on}" title="Aç/kapat"></button></article>`; }, at = n => rig.chain.filter(p => p.ln === n).map(one).join('');
  if (P.on) rig.chain = SIRA.flatMap(n => rig.chain.filter(p => p.ln === n));
  $('board').innerHTML = `<div class="jack"><b></b>Gitar</div>` + (P.on ? at(0) + `<div class="adds ort" data-ln="0"><button class="addp" id="addq" title="Bütün çıkışlara ortak">Pedal ekle</button></div><div class="par p${P.n}">${cik().map((ln, i) => `<div class="lane" data-ln="${ln}"><b class="cond">${i + 1}. çıkış</b>${at(ln) || '<span class="dry">Temiz gitar geçiyor</span>'}<button class="addl" data-ln="${ln}">Pedal ekle</button></div>`).join('')}</div><div class="mixr"><h3>Hoparlörde</h3>${cik().map((_, i) => { const g = 'abc'[i], n = `${i + 1}. çıkış`; return `<div class="mxo${P['m' + g] ? ' sus' : ''}"><label>${n} <output>${pdb(P[g])}</output><input type="range" data-pr="${g}" min="-60" max="12" step="0.5" value="${P[g]}"></label><label>Yönü <output>${ppan(P['p' + g])}</output><input type="range" data-pr="p${g}" min="-1" max="1" step="0.05" value="${P['p' + g]}"></label><div class="mxb"><button data-ms="${g}" aria-pressed="${!!P['m' + g]}" aria-label="${n} sustur">Sustur</button><button data-sl="${g}" aria-pressed="${tek(g)}" aria-label="Yalnız ${n} çalsın">Tek duy</button></div></div>`; }).join('')}<label class="ck"><input type="checkbox" data-pr="inv" ${P.inv ? 'checked' : ''}> 2. çıkışı ters çevir</label>${P.n > 2 ? `<label class="ck"><input type="checkbox" data-pr="inc" ${P.inc ? 'checked' : ''}> 3. çıkışı ters çevir</label>` : ''}</div>` + at(3) : rig.chain.map(one).join('')) + `<div class="adds"${P.on ? ' data-ln="3"' : ''}><button class="addp" id="addp">Pedal ekle</button><div class="cks" role="group" aria-label="Çıkış sayısı"><span>Çıkış sayısı</span><div><button id="ckd" aria-label="Çıkış sayısını azalt" title="Çıkış sayısını azalt" ${P.n < 2 ? 'disabled' : ''}>−</button><output id="ckn">${P.n}</output><button id="cku" aria-label="Çıkış sayısını artır" title="Çıkış sayısını artır" ${P.n > 2 ? 'disabled' : ''}>+</button></div></div></div><div class="jack"><b></b>Çıkış</div>`;
  $('board').scrollLeft = sx; $('addp').onclick = () => library(P.on ? 3 : undefined); parBind();
  $('board').querySelectorAll('.ped').forEach(el => {
    const p = rig.chain.find(p => p.id === el.dataset.id), c = [...ctls(p), ...kabCtl(p)]; el.querySelectorAll('[data-kab]').forEach(b => b.onclick = e => { e.stopPropagation(); kabGec(p, +b.dataset.kab); commit(); sync(); board(); if (p.id === sel && p.kind === 'digital') digEd(); $('board').querySelector(`[data-id="${p.id}"] [data-kab="${b.dataset.kab}"]`)?.focus(); }); el.querySelector('.foot').dataset.mt = 'f:' + p.id; el.querySelectorAll('[data-k]').forEach(k => showKnob(k, c.find(c => c.k === k.dataset.k))); bindKnobs(el, p);
    el.onclick = () => choose(p.id); el.onkeydown = e => { if (e.target === el && e.key === 'Enter') choose(p.id); };
    el.querySelector('.foot').onclick = e => { e.stopPropagation(); p.on = !p.on; commit(); sync(); board(); };
    el.ondragstart = e => { if (el.querySelector('.knob:hover')) return e.preventDefault(); e.dataTransfer.setData('text/plain', p.id); e.dataTransfer.effectAllowed = 'move'; };
    el.ondragover = e => { e.preventDefault(); el.classList.add('drop'); }; el.ondragleave = () => el.classList.remove('drop');
    el.ondrop = e => { e.preventDefault(); if (e.dataTransfer.files.length) return; e.stopPropagation(); const i = rig.chain.findIndex(q => q.id === e.dataTransfer.getData('text/plain')); if (i < 0) return board(); const [q] = rig.chain.splice(i, 1); q.ln = p.ln; let j = rig.chain.indexOf(p); rig.chain.splice(j < 0 ? i : j, 0, q); commit(); sync(); board(); };
  });
  fitNames($('board')); // düğmeler çizildikten sonra: isim kalan yere sığdırılır
}
function knobEdit(k) { if (cur()?.kind === 'digital') { const [b, q] = k.split('.'); const el = document.querySelector(`#dig [data-b="${b}"] [data-p="${q}"]`); if (el && document.activeElement !== el.querySelector('input')) prShow(el, cur().blocks.find(x => x.id === b), q); } else { const s = $('pt'); if (s && pick.has(k)) { const q = cur().sch.parts.find(q => q.id === k); s.value = q.t; } later(); } }
function faces() { const p = cur(); if (!p) return; const el = $('board').querySelector(`[data-id="${p.id}"]`), c = [...ctls(p), ...kabCtl(p)]; el?.querySelectorAll('[data-k]').forEach(k => { const q = c.find(c => c.k === k.dataset.k); if (q) showKnob(k, q); }); }
function choose(id) { if (sel === id) return; sel = id; ac = dc = acB = null; pick = new Set(); tool = null; probe = null; view = null; all(1); }
let libCat = ''; // son seçilen tür; 2. çıkış boşken Enstrüman
function library(ln) {
  const it = (c, i, t) => { const q = t === 'm' ? mine[i] : { name: c[0], tpl: c[0], color: c[1], kind: t === 'c' ? 'circuit' : 'digital' }, l = lookOf(q); const yz = t !== 'm' && (YUZ[c[0]] || ENS[c[0]]); return `<button data-${t}="${i}" data-q="${esc(`${c[0]} ${ad(c[0])} ${c[3]} ${t === 'm' ? '' : (t === 'c' ? 'Devre ' : 'Dijital ') + (Object.keys(LIB.OLD).find(k => LIB.OLD[k] === c[0]) || '')}`)}">${yz ? `<i class="yzm">${yuzMini(c[0])}</i>` : `<i class="${l.band ? 'band' : ''} ${l.g}" style="--c:${q.color};--i:${l.ink};--b:${l.cloth};--l:${l.logo}">${artSvg(l.a)}<em lang="${dil(q)}" style='${faceCss(l.use)}'>${esc(ad(c[0]))}</em></i>`}<small>${t === 'm' ? '' : `<b>${t === 'c' ? 'Devre' : 'Dijital'}</b> `}${esc(c[3])}</small></button>`; };
  const all = [...LIB.CIR.map((c, i) => [c, i, 'c']), ...LIB.DIG.map((c, i) => [c, i, 'd'])], bos = q => q[0][0].startsWith('Boş'), boxes = l => `<div class="lib">${l.map(q => it(...q)).join('')}</div>`, sec = k => boxes(all.filter(q => LIB.CAT[q[0][0]] === k).sort((a, b) => bos(a) - bos(b)));
  const grp = [...LIB.CATS.map(k => [k, sec(k)]), ...(mine.length ? [['Benim pedallarım', boxes(mine.map((p, i) => [[p.name, p.color, 0, p.kind === 'circuit' ? 'Kendi devren' : 'Kendi dijital efektin'], i, 'm']))]] : [])];
  if (!grp.some(g => g[0] === libCat)) libCat = '';
  $('dlg').innerHTML = `<div class="in"><div class="lhd"><div class="row"><h2 class="g">Pedal ekle</h2><input id="lq" type="search" placeholder="Pedal ara" aria-label="Pedal ara" autocomplete="off"><button data-x>Kapat</button></div><div class="cats" role="group" aria-label="Tür">${[['', 'Hepsi'], ...grp.map(g => [g[0], ad(g[0])])].map(([k, n]) => `<button data-cat="${k}" aria-pressed="${k === libCat}">${n}</button>`).join('')}</div></div>${grp.map(([k, h]) => `<section class="lsec" data-sec="${k}"><h3>${ad(k)}</h3>${h}</section>`).join('')}<p class="note" id="lno" hidden>Bu adla pedal yok.</p></div>`;
  const low = t => t.toLocaleLowerCase(DIL), show = () => { const q = low($('lq').value.trim()); let n = 0; $('dlg').querySelectorAll('.lsec').forEach(s => { let k = 0; s.querySelectorAll('.lib button').forEach(b => { b.hidden = !low(b.dataset.q).includes(q); k += !b.hidden; }); s.hidden = !k || !q && !!libCat && s.dataset.sec !== libCat; n += k; }); $('lno').hidden = n > 0; $('dlg').querySelectorAll('[data-cat]').forEach(b => b.setAttribute('aria-pressed', !q && b.dataset.cat === libCat)); };
  dlg(); fitNames($('dlg')); show(); $('lq').oninput = () => { show(); $('dlg').scrollTop = 0; };
  $('dlg').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.x !== undefined) return; const d = b.dataset; if (d.cat !== undefined) { libCat = d.cat; $('lq').value = ''; show(); $('dlg').scrollTop = 0; return; } const p = d.c ? clean(LIB.circuit(+d.c)) : d.d ? clean(LIB.digital(+d.d)) : fresh(mine[+d.m]); p.name = ad(p.name); $('dlg').close(); add(p, ln); };
}
const fresh = p => { p = cp(p); p.id = LIB.id(); return p; };
function add(p, ln) { let i = rig.chain.findIndex(q => q.id === sel); p.ln = rig.par.on ? ln ?? rig.chain[i]?.ln ?? 0 : 0; if (rig.par.on && ln !== undefined && rig.chain[i]?.ln !== ln) i = rig.chain.findLastIndex(q => SIRA.indexOf(q.ln) <= SIRA.indexOf(ln)), i = i < 0 ? -2 : i;  rig.chain.splice(i === -2 ? 0 : i < 0 ? rig.chain.length : i + 1, 0, p); commit(); sel = null; choose(p.id); sync(); $('board').querySelector('.sel')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
function dlg() { const d = $('dlg'); d.onclick = null; d.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', () => d.close())); if (!d.open) d.showModal(); d.scrollTop = 0; }

/* ================= Devre çizimi ================= */
const U = 16; let pick = new Set(), tool = null, view = null, volts = false, ac = null, hover = null, wireSel = new Set(), clip = null;
const Z = 'M-32 0H-16L-13-7-8 7-3-7 2 7 7-7 12 7 16 0H32', tri = 'M-32 0H-8M-8-14V14';
const SYM = {
  R: `<path d="${Z}"/>`, C: '<path d="M-32 0H-4M-4-11V11M4-11V11M4 0H32"/>', L: '<path d="M-32 0H-20c0-13 10-13 10 0 0-13 10-13 10 0 0-13 10-13 10 0 0-13 10-13 10 0H32"/>',
  P: `<path d="${Z}M0-32V-9M-4-16L0-8 4-16"/>`, D: '<path d="M-32 0H-8M8 0H32M8-10V10"/><path class="fl" d="M-8-10L8 0-8 10Z"/>', S: '<path d="M-32 0H-14M14 0H32"/><circle cx="-12" r="2.5"/><circle cx="12" r="2.5"/>', SD: '<path d="M-32 0H-14M14-16H32M14 16H32"/><circle cx="-12" r="2.5"/><circle cx="12" cy="-16" r="2.5"/><circle cx="12" cy="16" r="2.5"/>',
  Q: `<circle cx="2" r="20"/><path d="${tri}M-8-6L16-20V-32M-8 6L16 20V32"/>`, J: '<circle cx="2" r="20"/><path d="M-32 0H-8M-6-14V14M-6-9H16V-32M-6 9H16V32"/><path class="fl" d="M-7 0l-9-5v10Z"/>', M: '<circle cx="2" r="20"/><path d="M-32 0H-12M-12-12V12M-6-15V-7M-6-4V4M-6 7V15M-6-11H16V-32M-6 11H16V32M16 11V0H4"/><path class="fl" d="M-5 0l9-4.500v9Z"/>',
  T: '<circle cx="2" r="21"/><path d="M-32 0H-16M-12 0H-6M-2 0H4M8 0H14M-10-12H14M16-32V-12H2M-8 14V11H16V32"/>',
  U: '<path d="M-30-32V32L32 0ZM-48-16H-30M-48 16H-30M32 0H48M0-32V-17M0 32V17"/>', A: '<path d="M-48-48V48L48 0ZM-64-16H-48M-64 16H-48M48 0H64M-32-48V-40M-32 48V40M0-48V-24M32-48V-8"/>',
  W: '<path d="M-30-32V32L32 0ZM-48-16H-30M-48 16H-30M32 0H48M0-32V-17M0 32V17"/><path stroke-width="3.2" d="M-30-32V32L32 0Z"/>', Y: '<path d="M-30-32V32L32 0ZM-48-16H-30M-48 16H-30M0-32V-17M0 32V17M46 0H48"/><circle cx="33" r="7"/><circle cx="39" r="7"/>',
  Z: '<path d="M-48 0H-24M-24-26V26L20 0ZM29 0H48M0-32V-12M0 32V12"/><circle cx="24.500" r="4.500"/>', K: '<circle cx="4" r="22"/><path d="M-32 0H-18M-14 0H-8M-4 0H2M6 0H12M-8-7H-3M1-7H6M10-7H48V0M-10-14H16M16-32V-14M-8 13V10H16V32"/>',
  B: '<path d="M-32 0H-9M-9-12V12M-3-6V6M3-12V12M9-6V6M9 0H32M-19-9V-3M-22-6H-16"/>', H: '<path d="M-32 0H-9M9 0H32M-9-7H9V7H-9ZM-9-7L-17-17H17L9-7"/>', PU: '<path d="M-32 0H-20c0-13 10-13 10 0 0-13 10-13 10 0 0-13 10-13 10 0 0-13 10-13 10 0H32M-18 7H18M-18 11H18"/>',
  X: '<path d="M-32-32H-12V-24c12 0 12 12 0 12 12 0 12 12 0 12 12 0 12 12 0 12 12 0 12 12 0 12V32H-32M32-32H12V-24c-12 0-12 12 0 12-12 0-12 12 0 12-12 0-12 12 0 12-12 0-12 12 0 12V32H32M-2-26V26M2-26V26"/>', XC: '<path d="M-32-48H-12V-24c12 0 12 12 0 12 12 0 12 12 0 12 12 0 12 12 0 12 12 0 12 12 0 12V48H-32M-32 0H-12M32-32H12V-24c-12 0-12 12 0 12-12 0-12 12 0 12-12 0-12 12 0 12-12 0-12 12 0 12V32H32M-2-26V26M2-26V26"/>',
  RG: '<path d="M-48 0H-28M28 0H48M0 32V18M-28-18H28V18H-28Z"/>', OC: '<path d="M-48-16H-16V16H-48M48-16H16V-9M16 9V16H48M16-9l-5 3 10 4-10 4 10 4-5 3M-3-4l8-4M-3 4l8-4M-28-26H28V26H-28Z"/><path class="fl" d="M-22-6H-10L-16 5ZM-22 6H-10"/>',
  G: '<path d="M0 0V8M-11 8H11M-7 13H7M-3 18H3"/>', V: '<path d="M0 0V-9M-8-9H8"/>', N: '<path d="M0 0l7-8H40V8H7Z"/>',
  I: '<path d="M0 0H-14"/><circle cx="-26" r="12"/><circle class="fl" cx="-26" r="4"/>', O: '<path d="M0 0H14"/><circle cx="26" r="12"/><path d="M20 0h12M27-5l5 5-5 5"/>',
};
const disp = p => p.k === 'V' ? (+val(p.v) > 0 ? '+' : '') + String(p.v).replace(/V$/, '').replace('-', '−') + ' V' : KIND[p.k].v && p.k !== 'I' ? String(p.v) + ({ C: 'F', L: 'H' }[p.k] || (p.k === 'R' && /^\d+$/.test(p.v) ? 'Ω' : '')) : ad(p.m || '');
const TW = new Set(['R', 'C', 'L', 'D', 'S', 'P', 'SD', 'B', 'H', 'PU']);
function partSvg(p, cls = '') {
  const amp = SCH.AMPS.includes(p.k), two = TW.has(p.k), T = (x, y, s, a = 'middle', c = '') => `<text x="${x}" y="${y}" text-anchor="${a}" class="${c}">${esc(s)}</text>`; let t = '', body = SYM[p.k], v = disp(p), up = p.r % 2;
  if (p.k === 'Q') { const n = MODELS.Q[p.m].pnp; body += n ? '<path class="fl" d="M-6 5l10-0.500-5 8Z"/>' : '<path class="fl" d="M14 19l-10-.5 5-8Z"/>'; }
  if (p.k === 'D' && /LED/.test(p.m)) body += '<path d="M2-13l6-7m0 5v-5h-5M9-11l6-7m0 5v-5h-5"/>'; if (p.k === 'S') body += p.t > .5 ? '<path d="M-10 0H10"/>' : '<path d="M-10-1L9-12"/>'; if (p.k === 'SD') body += `<path d="M-10 0L10 ${p.t > .5 ? 15 : -15}"/>`;
  if (amp) { const s = p.f ? -1 : 1, x = p.k === 'A' ? -39 : -22; t += T(x, 16 * s + 5, '+') + T(x, -16 * s + 4, '−'); }
  if (two) { if (up) { const wr = p.k === 'P' && pins(p)[1][0] > p.x, s = wr ? -1 : 1; const o = p.k === 'H' ? 22 : 15; t += T(o * s, -2, p.name || '', s > 0 ? 'start' : 'end') + T(o * s, 12, v, s > 0 ? 'start' : 'end', 'v'); } else { const dn = p.k === 'P' && pins(p)[1][1] < p.y; t += dn ? T(0, 23, `${p.name || ''}  ${v}`) : T(0, p.k === 'H' ? -22 : -13, `${p.name || ''}  ${v}`); } }
  else if (p.k === 'K') t += T(-4, 38, `${p.name || ''} ${v}`, 'end'); else if (p.k === 'X' || p.k === 'XC') t += T(0, p.k === 'X' ? 48 : 64, `${p.name || ''}  ${v}`); else if (p.k === 'RG') t += T(0, 5, v.slice(0, 9)) + T(0, -24, p.name || '', 'middle', 'v'); else if (p.k === 'OC') t += T(0, -32, `${p.name || ''}  ${v}`);
  else if ('QJMT'.includes(p.k)) t += T(p.r === 2 ? -28 : 28, -1, p.name || '', p.r === 2 ? 'end' : 'start') + T(p.r === 2 ? -28 : 28, 13, v, p.r === 2 ? 'end' : 'start', 'v');
  else if ('UWYZ'.includes(p.k)) t += (p.k === 'Y' ? T(4, -20, 'bias', 'start', 'v') + T(14, 30, `${p.name || ''} ${v}`, 'start') : '') || (p.k === 'Z' ? T(8, 29, `${p.name || ''} ${v}`, 'start') : T(16, -22, `${p.name || ''} ${v}`, 'start')); else if (p.k === 'A') t += T(-10, 5, 'LM386') + T(4, -52, '1', 'start', 'v') + T(36, -52, '8', 'start', 'v');
  else if (p.k === 'V') t += T(0, -15, v); else if (p.k === 'N') t += T(24, 5, p.name || ''); else if (p.k === 'I') t += T(-26, -18, 'Gitar'); else if (p.k === 'O') t += T(26, -18, 'Çıkış');
  const q = pins(p), m = p.k === 'G' ? [-12, 0, 12, 20] : p.k === 'V' ? [-14, -26, 14, 0] : 'NIO'.includes(p.k) ? [-40, -14, 40, 14] : 0, bx = m || [Math.min(...q.map(a => (a[0] - p.x) * U), -12), Math.min(...q.map(a => (a[1] - p.y) * U), -12), Math.max(...q.map(a => (a[0] - p.x) * U), 12), Math.max(...q.map(a => (a[1] - p.y) * U), 12)];
  const rot = p.k === 'V' || p.k === 'G' || p.k === 'N' || p.k === 'I' || p.k === 'O' ? '' : `transform="${amp ? '' : ''}rotate(${p.r * 90}) scale(1 ${p.f && !amp ? -1 : 1})"`;
  return `<g class="${cls}" data-part="${p.id}" transform="translate(${p.x * U} ${p.y * U})"><g class="sch"><rect x="${bx[0]}" y="${bx[1]}" width="${bx[2] - bx[0]}" height="${bx[3] - bx[1]}" fill="transparent" stroke="none"/><g ${rot}>${body}</g>${t}</g></g>`;
}
function bounds(s) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const f = (x, y) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }; s.parts.forEach(p => { pins(p).forEach(q => f(...q)); f(p.x, p.y); }); s.wires.forEach(w => { f(w[0], w[1]); f(w[2], w[3]); }); return a > c ? [0, 0, 30, 20] : [a, b, c, d]; }
function fit() { const cv = $('cv'); if (!cv || !cur()) return; const [a, b, c, d] = bounds(cur().sch), W = cv.clientWidth || 700, H = cv.clientHeight || 500, w = (c - a + 9) * U, h = (d - b + 8) * U, z = Math.min(1.5, Math.max(.3, Math.min(W / w, H / h))); view = { z, x: (a - 4) * U - (W / z - w) / 2, y: (b - 3.5) * U - (H / z - h) / 2 }; }
function moved(s, ids, wset, dx, dy) { // parçaları taşırken bağlı telleri dik açılı olarak uzatır
  if (!dx && !dy) return s; const n = { parts: s.parts.map(p => ids.has(p.id) ? { ...p, x: p.x + dx, y: p.y + dy } : p), wires: [] }, mv = new Set(), st = new Set(); s.parts.forEach(p => pins(p).forEach(q => (ids.has(p.id) ? mv : st).add(q + '')));
  s.wires.forEach((w, i) => { if (wset.has(i)) { mv.add(w[0] + ',' + w[1]); mv.add(w[2] + ',' + w[3]); } });
  s.wires.forEach((w, i) => { const A = mv.has(w[0] + ',' + w[1]), B = mv.has(w[2] + ',' + w[3]), x1 = w[0] + (A ? dx : 0), y1 = w[1] + (A ? dy : 0), x2 = w[2] + (B ? dx : 0), y2 = w[3] + (B ? dy : 0); if (x1 === x2 || y1 === y2) { if (x1 !== x2 || y1 !== y2) n.wires.push([x1, y1, x2, y2]); } else if ((w[1] === w[3]) === A) n.wires.push([x1, y1, x1, y2], [x1, y2, x2, y2]); else n.wires.push([x1, y1, x2, y1], [x2, y1, x2, y2]); });
  mv.forEach(k => { if (st.has(k)) { const [x, y] = k.split(',').map(Number); if (dx) n.wires.push([x, y, x + dx, y]); if (dy) n.wires.push([x + dx, y, x + dx, y + dy]); } }); return n;
}
let shown = null, drag = null;
function drawSch() {
  const p = cur(), g = $('g'); if (!p || p.kind !== 'circuit' || !g) return; const s = shown || p.sch; if (!view) fit();
  $('svg').setAttribute('viewBox', `${view.x} ${view.y} ${$('cv').clientWidth / view.z} ${$('cv').clientHeight / view.z}`);
  const n = netOf(p), bad = new Set(n.msgs.filter(m => m.id).map(m => m.id)), deg = {}; const bump = k => deg[k] = (deg[k] || 0) + 1; s.parts.forEach(q => pins(q).forEach(k => bump(k + ''))); s.wires.forEach(w => { bump(w[0] + ',' + w[1]); bump(w[2] + ',' + w[3]); });
  const dots = Object.keys(deg).filter(k => { const [x, y] = k.split(',').map(Number); return deg[k] + 2 * s.wires.filter(w => SCH.on(w, x, y) && !(w[0] === x && w[1] === y) && !(w[2] === x && w[3] === y)).length > 2; });
  let h = s.wires.map((w, i) => `<g data-wire="${i}"><path d="M${w[0] * U} ${w[1] * U}L${w[2] * U} ${w[3] * U}" stroke="transparent" stroke-width="13"/><path class="wire ${wireSel.has(i) ? 'sel' : ''}" d="M${w[0] * U} ${w[1] * U}L${w[2] * U} ${w[3] * U}"/></g>`).join('');
  h += s.parts.map(q => partSvg(q, (pick.has(q.id) ? 'sel ' : '') + (bad.has(q.id) ? 'bad' : ''))).join('') + dots.map(k => { const [x, y] = k.split(','); return `<circle class="dot" r="3.6" cx="${x * U}" cy="${y * U}"/>`; }).join('');
  if (!tool || tool.wire) h += s.parts.map(q => pins(q).map(([x, y]) => `<circle class="pin" data-pin="${x},${y}" r="3.6" cx="${x * U}" cy="${y * U}"/>`).join('')).join('');
  if (volts && dc?.nodeV && !shown) { const seen = new Set(); s.parts.forEach(q => pins(q).forEach(([x, y]) => { const k = n.at(x, y); if (k > 0 && !seen.has(k)) { seen.add(k); h += `<text class="volt" x="${x * U + 6}" y="${y * U - 6}">${dc.nodeV[k].toFixed(Math.abs(dc.nodeV[k]) < 1 ? 2 : 1).replace('-', '−')} V</text>`; } })); }
  if (probe) h += `<g transform="translate(${probe[0] * U} ${probe[1] * U})"><circle r="8" fill="none" stroke="var(--acc)" stroke-width="3"/><path d="M6-6L22-22" stroke="var(--acc)" stroke-width="4" stroke-linecap="round"/></g>`;
  if (tool?.place && hover) h += partSvg({ ...tool.place, x: hover[0], y: hover[1] }, 'ghost');
  if (tool?.wire && hover) { const q = tool.wire; h += `<path class="wire ghost" fill="none" d="M${q.map(a => a[0] * U + ' ' + a[1] * U).join('L')}${el(q[q.length - 1], hover).map(a => `L${a[0] * U} ${a[1] * U}`).join('')}"/>`; }
  if (drag?.box) { const [a, b, c, d] = drag.box; h += `<rect x="${Math.min(a, c)}" y="${Math.min(b, d)}" width="${Math.abs(a - c)}" height="${Math.abs(b - d)}" fill="var(--acc)" fill-opacity=".12" stroke="var(--acc)"/>`; }
  g.innerHTML = h; $('hint').textContent = tool?.place ? 'Yerleştirmek için tıkla. R döndürür, F çevirir, Esc bırakır.' : tool?.wire ? 'Köşe için boşluğa, bitirmek için bir bacağa ya da tele tıkla. Esc bırakır.' : tool?.probe ? 'Sinyalini görmek istediğin tele ya da bacağa tıkla.' : 'Bir bacaktan başlayarak tel çek. Tekerlek yakınlaştırır, boşluğa sağ tuşla sürüklemek kaydırır.';
}
const el = (a, b) => a[0] === b[0] || a[1] === b[1] ? [b] : Math.abs(a[0] - b[0]) >= Math.abs(a[1] - b[1]) ? [[b[0], a[1]], b] : [[a[0], b[1]], b];
const isNode = (s, x, y) => s.parts.some(p => pins(p).some(q => q[0] === x && q[1] === y)) || s.wires.some(w => SCH.on(w, x, y));
function endWire(pts) { const s = cur().sch; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if (a[0] !== b[0] || a[1] !== b[1]) s.wires.push([...a, ...b]); } tool = null; edited(); }
function newPart(k) { const K = KIND[k], s = cur().sch, p = { id: LIB.id(), k, x: 0, y: 0, r: 0, f: 0 }; if (K.v) p.v = K.v; if (K.m) p.m = K.m; if (isCtl(k)) p.t = .5; if (k === 'N') p.name = 'Vb'; else if (K.pre && !'IO'.includes(k)) { let n = 1; while (s.parts.some(q => q.name === K.pre + n)) n++; p.name = K.pre + n; } return p; }
function edited(key) { if (view) view.own = 1; shown = null; commit(key); board(); side(); drawSch(); sync(); later(); msgs(); }
function pt(e) { const r = $('svg').getBoundingClientRect(); return [view.x + (e.clientX - r.left) / view.z, view.y + (e.clientY - r.top) / view.z]; }
const gr = e => pt(e).map(v => Math.round(v / U));
function bindCanvas() {
  const v = $('svg');
  v.onpointerdown = e => {
    v.focus({ preventScroll: true }); const s = cur().sch, [x, y] = hover = gr(e), pan = e.button === 1 || e.button === 2; if (e.button > 2) return; v.setPointerCapture(e.pointerId);
    if (pan) { drag = { pan: [e.clientX, e.clientY, view.x, view.y] }; return; }
    if (tool?.place) { const p = { ...tool.place, x, y }; s.parts.push(p); if ('IO'.includes(p.k) || !e.shiftKey && e.pointerType === 'touch') tool = null; else tool = { place: { ...newPart(p.k), r: p.r, f: p.f, ...(p.v ? { v: p.v } : {}), ...(p.m ? { m: p.m } : {}) } }; pick = new Set([p.id]); wireSel.clear(); edited(); pal(); return; }
    if (tool?.probe) { if (isNode(s, x, y)) { probe = [x, y]; tool = null; pal(); sendProbe(); side(); drawSch(); if (!A.ctx) toast('Dalgayı görmek için sesi başlat.'); } else toast('Bir tele ya da bacağa tıkla.'); return; }
    if (tool?.wire) { const q = tool.wire; if (q.length) { q.push(...el(q[q.length - 1], [x, y])); if (isNode(s, x, y)) endWire(q); else drawSch(); } else { q.push([x, y]); drawSch(); } return; }
    const pin = e.target.closest('[data-pin]'), part = e.target.closest('[data-part]'), wire = e.target.closest('[data-wire]');
    if (pin) { tool = { wire: [pin.dataset.pin.split(',').map(Number)] }; tool.drag = [e.clientX, e.clientY]; drawSch(); return; }
    if (part) { const id = part.dataset.part; if (e.shiftKey) { pick.has(id) ? pick.delete(id) : pick.add(id); } else if (!pick.has(id)) { pick = new Set([id]); wireSel.clear(); } drag = { mv: [x, y], d: [0, 0] }; side(); drawSch(); return; }
    if (wire) { const i = +wire.dataset.wire; if (e.shiftKey) wireSel.has(i) ? wireSel.delete(i) : wireSel.add(i); else if (!wireSel.has(i)) { wireSel = new Set([i]); pick.clear(); } drag = { mv: [x, y], d: [0, 0] }; side(); drawSch(); return; }
    if (e.pointerType === 'touch') { drag = { pan: [e.clientX, e.clientY, view.x, view.y] }; return; }
    const [a, b] = pt(e); if (!e.shiftKey) { pick.clear(); wireSel.clear(); } drag = { box: [a, b, a, b] }; side(); drawSch();
  };
  v.onpointermove = e => {
    const h = gr(e), ch = !hover || h[0] !== hover[0] || h[1] !== hover[1]; hover = h;
    if (drag?.pan) { view.own = 1; view.x = drag.pan[2] - (e.clientX - drag.pan[0]) / view.z; view.y = drag.pan[3] - (e.clientY - drag.pan[1]) / view.z; drawSch(); }
    else if (drag?.mv) { const d = [h[0] - drag.mv[0], h[1] - drag.mv[1]]; if (d[0] !== drag.d[0] || d[1] !== drag.d[1]) { drag.d = d; shown = moved(cur().sch, pick, wireSel, ...d); drawSch(); } }
    else if (drag?.box) { const [a, b] = pt(e); drag.box[2] = a; drag.box[3] = b; drawSch(); } else if ((tool?.place || tool?.wire) && ch) drawSch();
  };
  v.onpointerup = v.onpointercancel = e => {
    if (tool?.drag) { const m = Math.hypot(e.clientX - tool.drag[0], e.clientY - tool.drag[1]); delete tool.drag; if (m > 12) { const q = tool.wire, [x, y] = gr(e); q.push(...el(q[0], [x, y])); if (x !== q[0][0] || y !== q[0][1]) return endWire(q); } }
    if (drag?.mv && shown) { cur().sch = shown; if (probe && !isNode(shown, ...probe)) probe = null; drag = null; wireSel.clear(); edited(); }
    if (drag?.box) { const [a, b, c, d] = drag.box.map(q => q / U), x0 = Math.min(a, c), x1 = Math.max(a, c), y0 = Math.min(b, d), y1 = Math.max(b, d); cur().sch.parts.forEach(p => { if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) pick.add(p.id); }); cur().sch.wires.forEach((w, i) => { if (Math.min(w[0], w[2]) >= x0 && Math.max(w[0], w[2]) <= x1 && Math.min(w[1], w[3]) >= y0 && Math.max(w[1], w[3]) <= y1) wireSel.add(i); }); }
    drag = null; side(); drawSch();
  };
  v.ondblclick = e => { if (tool?.wire?.length > 1) endWire(tool.wire); else { const q = e.target.closest('[data-part]'); if (q) $('pv')?.select(); } };
  v.oncontextmenu = e => e.preventDefault(); v.onwheel = e => { e.preventDefault(); const [x, y] = pt(e); zoom(Math.exp(-clamp(e.deltaY, -120, 120) * .0016), x, y); };
}
function zoom(k, x, y) { const c = $('cv'); x = x ?? view.x + c.clientWidth / view.z / 2; y = y ?? view.y + c.clientHeight / view.z / 2; const z = clamp(view.z * k, .2, 4); view.x = x - (x - view.x) * view.z / z; view.y = y - (y - view.y) * view.z / z; view.z = z; view.own = 1; drawSch(); }
const act = {
  rot() { if (tool?.place) { tool.place.r = (tool.place.r + 1) % 4; return drawSch(); } const s = cur().sch; if (!pick.size) return toast('Önce bir parça seç.'); s.parts.forEach(p => { if (pick.has(p.id)) p.r = (p.r + 1) % 4; }); edited(); },
  flip() { if (tool?.place) { tool.place.f ^= 1; return drawSch(); } if (!pick.size) return toast('Önce bir parça seç.'); cur().sch.parts.forEach(p => { if (pick.has(p.id)) p.f ^= 1; }); edited(); },
  del() { const s = cur().sch; if (!pick.size && !wireSel.size) return; s.parts = s.parts.filter(p => !pick.has(p.id)); s.wires = s.wires.filter((_, i) => !wireSel.has(i)); pick.clear(); wireSel.clear(); if (probe && !isNode(s, ...probe)) probe = null; edited(); },
  copy() { const s = cur().sch; if (pick.size) clip = cp({ parts: s.parts.filter(p => pick.has(p.id)), wires: s.wires.filter((_, i) => wireSel.has(i)) }); },
  paste() { if (!clip) return; const s = cur().sch, b = bounds(clip), h = hover || [b[0] + 2, b[1] + 2], dx = h[0] - b[0], dy = h[1] - b[1]; pick = new Set(); wireSel = new Set(); clip.parts.forEach(p => { const q = { ...newPart(p.k), ...p, id: LIB.id(), x: p.x + dx, y: p.y + dy }; if (p.k !== 'N' && KIND[p.k].pre) q.name = newPart(p.k).name; s.parts.push(q); pick.add(q.id); }); clip.wires.forEach(w => { wireSel.add(s.wires.length); s.wires.push([w[0] + dx, w[1] + dy, w[2] + dx, w[3] + dy]); }); edited(); },
};
addEventListener('keydown', e => {
  const t = e.target, inp = /INPUT|TEXTAREA|SELECT/.test(t.tagName) && t.type !== 'range' || document.querySelector('dialog[open]'); const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey; if (inp) return;
  if (c && k === 'z') { e.preventDefault(); return e.shiftKey ? hist(redo, undo) : hist(undo, redo); } if (c && k === 'y') { e.preventDefault(); return hist(redo, undo); }
  if (!c && !e.altKey && !e.repeat) { if (k === 't' && cur()) return slot(cur().ab?.cur === 'B' ? 'A' : 'B'); if (k === 'l') return lcmd('main'); if (k === 'm') return $('mon').click(); }
  if (cur()?.kind !== 'circuit') return; if (c && k === 'a') { e.preventDefault(); pick = new Set(cur().sch.parts.map(p => p.id)); wireSel = new Set(cur().sch.wires.keys()); side(); return drawSch(); }
  if (c && k === 'c') return act.copy(); if (c && k === 'v') { e.preventDefault(); return act.paste(); } if (c) return;
  if (k === 'r') act.rot(); else if (k === 'f') act.flip(); else if (k === 'w') { tool = { wire: [] }; pal(); drawSch(); } else if (k === 'delete' || k === 'backspace') { e.preventDefault(); act.del(); } else if (k === 'escape') { tool = null; shown = null; drag = null; pal(); drawSch(); }
});

/* ================= Sol palet ve orta alan ================= */
let palQ = '';
const GROUPS = [['', ['R', 'C', 'P', 'L', 'G', 'V', 'B', 'N', 'I', 'O']], ['Yarı iletkenler', ['D', 'Q', 'J', 'M']], ['Entegreler', ['U', 'Y', 'Z', 'RG']], ['Güç amfileri', ['AMP']], ['Lamba ve trafo', ['T', 'K', 'X', 'XC']], ['Ses ve diğer', ['H', 'PU', 'OC', 'S', 'SD']]];
const VB = { A: '-66 -50 132 100', I: '-48 -26 58 52', O: '-10 -26 58 52', XC: '-50 -50 100 100' }, ico = k => `<svg viewBox="${VB[k] || ('UWYZKOC RG'.includes(k) ? '-50 -38 100 76' : '-34 -34 68 68')}"><g class="sch">${SYM[k]}</g></svg>`;
const low = s => String(s).toLocaleLowerCase(DIL).replace(/[\s-]/g, '');
/*ACIKLAMA*/
const opened = new Set(); // soldaki listede modelleri açılmış parça türleri
function palList() {
  const q = low(palQ), it = (k, m) => `<button data-a="${k}" data-tip="${esc(k + '|' + (m || ''))}" ${m ? `data-m="${esc(m)}"` : ''} aria-pressed="${tool?.place?.k === k && (!m || tool.place.m === m)}">${ico(k)}<span>${esc(ad(m) || KIND[k].n)}${m ? `<br><small>${esc(MODELS[k][m].d)}</small>` : ''}</span></button>`; let h = '';
  if (q) { const ks = Object.keys(KIND), a = ks.filter(k => low(KIND[k].n).includes(q)), b = ks.filter(k => MODELS[k]).flatMap(k => Object.keys(MODELS[k]).filter(m => low(ad(m)).includes(q) || low(MODELS[k][m].d).includes(q)).map(m => [k, m])).sort((x, y) => low(y[1]).startsWith(q) - low(x[1]).startsWith(q)); h = a.map(k => it(k)).join('') + b.slice(0, 80).map(x => it(...x)).join('') || '<p class="note">Bulunamadı.</p>'; }
  else h = `<button data-w data-tip="tel" aria-pressed="${!!tool?.wire}"><svg viewBox="-34 -26 68 52"><g class="sch"><path class="wire" d="M-30 14H0V-14H30"/></g></svg>Tel (W)</button>` + GROUPS.map(([n, l]) => (n ? `<h4>${n}</h4>` : '') + l.map(k => { if (k === 'AMP') { const o = opened.has('AMP'), N = ['A', 'W'].reduce((s, k) => s + Object.keys(MODELS[k]).length, 0); return `<div class="pg"><button data-x="AMP" data-tip="AMP|" class="amp" aria-expanded="${o}">${ico('W')}<span>Güç amfisi</span><i>${N}</i>${ic(o ? 'up' : 'down')}</button></div>${o ? `<div class="pm">${['A', 'W'].map(k => modelList(k, '', m => it(k, m))).join('')}</div>` : ''}`; } const n = MODELS[k] ? Object.keys(MODELS[k]).length : 0, o = opened.has(k); return n > 1 ? `<div class="pg">${it(k)}<button data-x="${k}" aria-expanded="${o}" aria-label="${KIND[k].n}: ${n} model" title="${n} modeli ${o ? 'gizle' : 'göster'}">${n}${ic(o ? 'up' : 'down')}</button></div>${o ? `<div class="pm">${modelList(k, '', m => it(k, m))}</div>` : ''}` : it(k); }).join('')).join('');
  $('pl').innerHTML = h; $('pl').querySelectorAll('button').forEach(b => b.onclick = () => { const x = b.dataset.x; if (x) { opened.has(x) ? opened.delete(x) : opened.add(x); palList(); $('pl').querySelector(`[data-x="${x}"]`).focus(); return; } const k = b.dataset.a, m = b.dataset.m; tool = k ? (tool?.place?.k === k && (!m || tool.place.m === m) ? null : { place: { ...newPart(k), ...(m ? { m } : {}) } }) : tool?.wire ? null : { wire: [] }; palList(); drawSch(); });
}
function pal() {
  const p = cur(); if (!p) { $('pal').innerHTML = ''; return; }
  if (p.kind === 'circuit') {
    $('pal').innerHTML = `<h3>Parçalar</h3><input type="search" id="pq" placeholder="Ara: TL072, pil…" aria-label="Parça ara" value="${esc(palQ)}"><div id="pl"></div>`; $('pq').oninput = e => { palQ = e.target.value; palList(); }; $('pq').onkeydown = e => { if (e.key === 'Enter') $('pl').querySelector('button')?.click(); }; palList();
  } else {
    $('pal').innerHTML = '<h3>Bloklar</h3>' + Object.entries(BLOCKS).map(([k, b]) => `<button data-b="${k}" data-tip="blok|${k}">${b.n}</button>`).join('');
    $('pal').querySelectorAll('button').forEach(b => b.onclick = () => { const t = b.dataset.b, D = BLOCKS[t].p; p.blocks.push({ id: LIB.id(), type: t, on: true, p: Object.fromEntries(Object.keys(D).map(k => [k, D[k].def])), o: { type: 0 }, mod: {}, pin: Object.keys(D).slice(0, 2), ...(t === 'code' ? { code: 'tanh(x * (1 + a*30))' } : {}) }); digEd(); $('dig').scrollTop = 1e6; });
  }
}
const digEd = key => { commit(key); board(); mid(); side(); sync(); };
function mid() {
  const p = cur(); if (!p) { $('mid').innerHTML = '<div style="margin:auto;text-align:center;padding:30px"><h2 style="font-size:32px">Zincir boş</h2><p class="note" style="margin:8px 0 16px">Hazır bir devreyle ya da boş bir şemayla başla.</p><button class="pri" id="em">Pedal ekle</button></div>'; $('em').onclick = library; return; }
  const top = $('dig')?.scrollTop, C = p.kind === 'circuit';
  $('mid').innerHTML = `<div class="tools"><input type="text" id="pn" aria-label="Pedal adı" maxlength="40" value="${esc(p.name)}"><button id="lk">${ic('look')}Görünüm</button><span style="flex:1"></span><button class="io" id="un" title="Geri al (Ctrl+Z)" aria-label="Geri al">${ic('undo')}</button><button class="io" id="re" title="Yinele (Ctrl+Y)" aria-label="Yinele">${ic('redo')}</button>
  ${rig.par.on ? `<label class="lnl">Yeri <select id="pln">${yerler().map((v, i) => `<option value="${v}" ${p.ln === v ? 'selected' : ''}>${v === 0 ? 'Ayrılmadan önce' : v === 3 ? 'Birleşince' : `${i}. çıkış`}</option>`).join('')}</select></label>` : ''}<span class="seg" title="İki sürüm arasında geç (T)"><button id="sa" aria-pressed="${p.ab?.cur !== 'B'}" aria-label="A sürümü">A</button><button id="sb" aria-pressed="${p.ab?.cur === 'B'}" aria-label="B sürümü">B</button></span>${p.ab ? '<button id="seq" title="B sürümünün seviyesini A ile aynı yapar">Seviyeleri eşitle</button><button id="sx" title="Şu an duyduğun sürüm kalır, öteki silinir">Bunu seç</button>' : ''}
  <button class="io" id="ml" title="Zincirde sola taşı" aria-label="Zincirde sola taşı">${ic('left')}</button><button class="io" id="mr" title="Zincirde sağa taşı" aria-label="Zincirde sağa taşı">${ic('right')}</button><button class="io" id="du" title="Pedalı kopyala" aria-label="Pedalı kopyala">${ic('copy')}</button><button id="sv" title="Pedal ekle penceresinde görünür">${ic('save')}Sakla</button><button class="io" id="rm" title="Pedalı sil" aria-label="Pedalı sil">${ic('del')}</button></div>`
  + (C ? `<div class="tools"><button id="tr" title="R">${ic('rot')}Döndür</button><button id="tf" title="F">${ic('flip')}Çevir</button><button id="td" title="Seçili parçayı sil (Delete)">${ic('del')}Parçayı sil</button><button id="tp" aria-pressed="${!!tool?.probe}">Prob</button><button id="tv" aria-pressed="${volts}">Voltajlar</button><button id="tt" aria-pressed="${tol.on}">Tolerans</button><button id="ty">Bunu yap</button><span style="flex:1"></span><button class="io" id="zo" aria-label="Uzaklaştır">${ic('minus')}</button><button class="io" id="zi" aria-label="Yakınlaştır">${ic('plus')}</button><button class="io" id="zf" title="Şemayı ekrana sığdır" aria-label="Sığdır">${ic('fit')}</button></div><div id="cv"><svg id="svg" tabindex="0" aria-label="Devre şeması"><defs><pattern id="gp" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="0" cy="0" r="1.1" fill="var(--line)"/><circle cx="16" cy="0" r="1.1" fill="var(--line)"/><circle cx="0" cy="16" r="1.1" fill="var(--line)"/><circle cx="16" cy="16" r="1.1" fill="var(--line)"/></pattern></defs><rect x="-4000" y="-4000" width="12000" height="12000" fill="url(#gp)"/><g id="g"></g></svg><span id="hint"></span></div><div id="msg"></div>` : `<div id="dig"></div>`);
  $('pn').oninput = e => { p.name = e.target.value || 'Pedal'; commit('nm' + p.id); board(); }; $('lk').onclick = lookDlg;
  $('un').onclick = () => hist(undo, redo); $('re').onclick = () => hist(redo, undo); btns(); const i = rig.chain.indexOf(p), mv = d => { const nb = rig.chain[i + d]; if (rig.par.on && nb?.ln !== p.ln) { const y = yerler(); p.ln = y[clamp(y.indexOf(p.ln) + d, 0, y.length - 1)]; commit(); board(); mid(); sync(); return; } rig.chain.splice(i, 1); rig.chain.splice(i + d, 0, p); commit(); board(); mid(); sync(); };
  $('ml').disabled = rig.par.on ? !p.ln && i < 1 : i < 1; $('mr').disabled = rig.par.on ? p.ln === 3 && i >= rig.chain.length - 1 : i >= rig.chain.length - 1; $('sa').onclick = () => slot('A'); $('sb').onclick = () => slot('B'); if (p.ab) { $('seq').onclick = matchAB; $('sx').onclick = () => { delete p.ab; commit(); mid(); later(); toast('Öteki sürüm silindi. Geri al ile dönebilirsin.'); }; } if ($('pln')) $('pln').onchange = e => { p.ln = +e.target.value; commit(); board(); mid(); sync(); }; $('ml').onclick = () => mv(-1); $('mr').onclick = () => mv(1); $('du').onclick = () => add(fresh(p)); $('sv').onclick = () => { mine = mine.filter(q => q.name !== p.name); mine.push(fresh(p)); save(); toast(`"${p.name}" pedallarıma eklendi.`); };
  $('rm').onclick = () => { rig.chain.splice(i, 1); sel = (rig.chain[i] || rig.chain[i - 1])?.id; view = null; pick.clear(); probe = null; commit(); all(); toast('Pedal silindi. Geri al ile dönebilirsin.'); };
  if (C) { $('tr').onclick = act.rot; $('tf').onclick = act.flip; $('td').onclick = act.del; $('tp').onclick = () => { if (probe) { probe = null; sendProbe(); tool = null; } else tool = tool?.probe ? null : { probe: 1 }; $('tp').setAttribute('aria-pressed', !!tool); pal(); side(); drawSch(); }; $('ty').onclick = buildDlg; $('tt').onclick = () => { tol.on = !tol.on; hear = null; $('tt').setAttribute('aria-pressed', tol.on); side(); sync(); later(); }; $('tv').onclick = () => { volts = !volts; $('tv').setAttribute('aria-pressed', volts); drawSch(); }; $('zo').onclick = () => zoom(1 / 1.25); $('zi').onclick = () => zoom(1.25); $('zf').onclick = () => { fit(); drawSch(); }; bindCanvas(); roC.disconnect(); roC.observe($('cv')); if (!view) fit(); drawSch(); msgs(); later(); } else { digital(p); $('dig').scrollTop = top || 0; }
}
const roC = new ResizeObserver(() => { if (!$('cv')) return; if (!view || !view.own) fit(); drawSch(); });
let dc = null, acB = null, lt; function later() { clearTimeout(lt); lt = setTimeout(analyse, 140); }
const FQ = Array.from({ length: 110 }, (_, i) => 20 * Math.pow(1000, i / 109));
function analyse() { const p = cur(); ac = dc = acB = null; tolRun(); if (p?.kind === 'circuit') { const n = netOf(p); if (n.ok) try { dc = new PE.Circuit(n.net, 48000 * p.os); ac = dc.ac(FQ); } catch (e) { dc = { err: 1 }; } if (p.ab) try { const q = netlist(p.ab.alt.sch); if (q.ok) acB = new PE.Circuit(q.net, 48000 * p.ab.alt.os).ac(FQ); } catch (e) {} if (volts) drawSch(); msgs(); } draw(); }
function msgs() { const p = cur(), m = $('msg'); if (!m || p?.kind !== 'circuit') return; const n = netOf(p); m.innerHTML = (n.msgs.length ? n.msgs.slice(0, 8).map((q, i) => `<span class="${q.e ? 'e' : ''}">${esc(q.m)}${q.id ? ` <button data-i="${i}">göster</button>` : ''}</span>`).join('') : dc?.err ? '<span class="e">Devre çözülemedi. Kısa devre var mı?</span>' : dc && !dc.dcOk ? '<span class="e">Çalışma noktası bulunamadı; devre beklenmedik davranabilir.</span>' : '<span class="k">Bağlantılar tamam</span>') + (n.net.parts.some(q => q.auto) ? `<span class="note">Boş besleme bacakları otomatik bağlandı: ${esc([...n.auto.sort((a, b) => b - a).map(v => (v > 0 ? '+' : '−') + Math.abs(v) + ' V'), 'şase'].slice(0, 5).join(', '))}.</span>` : ''); m.querySelectorAll('button').forEach(b => b.onclick = () => { pick = new Set([n.msgs[+b.dataset.i].id]); side(); drawSch(); }); }

/* ================= Dijital editör ================= */
function prShow(el, b, k) { const D = PE.dial(b, k); el.querySelector('input').value = PE.norm(D, b.p[k]); el.querySelector('output').textContent = fmt(D, b.p[k]); }
function digital(p) {
  $('dig').innerHTML = (p.blocks.length ? '' : '<p class="note">Soldan bir blok seç. Ses yukarıdan aşağıya akar.</p>') + p.blocks.map((b, i) => { const B = BLOCKS[b.type]; return `<article class="blk ${b.on === false ? 'off' : ''}" data-b="${b.id}"><header><h3>${B.n}${b.ad ? ` <small>${esc(Object.values(b.ad).join(', '))}</small>` : ''}</h3>${B.o ? `<select data-o aria-label="Tür">${B.o.type.map((o, j) => `<option value="${j}" ${j === (b.o.type | 0) ? 'selected' : ''}>${o}</option>`).join('')}</select>` : ''}${b.o?.side ? `<select data-side aria-label="Kanal">${['iki kanal', 'yalnız sol', 'yalnız sağ'].map((o, j) => `<option value="${j}" ${j === b.o.side ? 'selected' : ''}>${o}</option>`).join('')}</select>` : ''}<span class="sp"></span><button data-on aria-pressed="${b.on !== false}">${b.on === false ? 'Kapalı' : 'Açık'}</button><button class="io" data-u ${i ? '' : 'disabled'} aria-label="Yukarı">${ic('up')}</button><button class="io" data-d ${i < p.blocks.length - 1 ? '' : 'disabled'} aria-label="Aşağı">${ic('down')}</button><button data-r>Sil</button></header>${b.type === 'shape' && (b.o.type | 0) === 7 ? '<svg class="curve" viewBox="0 0 200 200" preserveAspectRatio="none"></svg><p class="note">Eğriyi fareyle çiz: yatay eksen giren, dikey eksen çıkan ses.</p>' : ''}${b.type === 'code' ? `<textarea rows="2" spellcheck="false" aria-label="Formül">${esc(b.code)}</textarea><p class="note" data-err>x giren ses, y önceki çıkış, t saniye, a b c düğmeler. sin, tanh, abs, min, max, pow, floor, clamp, noise() kullanılabilir.</p>` : ''}${b.type === 'cab' && (b.o.type | 0) === 3 ? irHtml(b) : ''}${Object.entries(B.p).map(([k, D]) => { const m = b.mod[k] || {}; return `<div class="pr" data-p="${k}"><span>${D.n}</span><input type="range" min="0" max="1" step="0.001" aria-label="${D.n}"><output></output><select class="md" data-m aria-label="${D.n} modülasyonu">${[['', 'sabit'], ['lfo1', 'LFO 1'], ['lfo2', 'LFO 2'], ['env', 'vuruş']].map(([v, n]) => `<option value="${v}" ${v === (m.src || '') ? 'selected' : ''}>${n}</option>`).join('')}</select>${m.src ? `<input class="md" type="range" data-amt min="-1" max="1" step="0.01" value="${+m.amt || 0}" aria-label="Modülasyon miktarı" title="Modülasyon miktarı">` : '<span class="md"></span>'}<button data-pin aria-pressed="${b.pin.includes(k)}" title="Pedalın üstünde düğme olarak göster">düğme</button></div>`; }).join('')}</article>`; }).join('');
  if (p.blocks.some(b => Object.values(b.mod).some(m => m.src?.startsWith('lfo')))) $('dig').insertAdjacentHTML('beforeend', `<article class="blk"><h3>LFO'lar</h3>${p.lfo.map((l, i) => `<div class="pr" data-l="${i}"><span>LFO ${i + 1} hızı</span><input type="range" min="0" max="1" step="0.001" value="${Math.log(l.rate / .05) / Math.log(400)}" aria-label="LFO ${i + 1} hızı"><output>${l.rate.toFixed(2)} Hz</output><select class="md">${PE.LFOS.map((s, j) => `<option value="${j}" ${j === l.shape ? 'selected' : ''}>${s}</option>`).join('')}</select></div>`).join('')}</article>`);
  $('dig').querySelectorAll('[data-l]').forEach(e => { const l = p.lfo[+e.dataset.l]; e.querySelector('input').oninput = q => { l.rate = .05 * Math.pow(400, +q.target.value); e.querySelector('output').textContent = l.rate.toFixed(2) + ' Hz'; live(p); commit('lfo'); }; e.querySelector('select').onchange = q => { l.shape = +q.target.value; live(p); commit(); }; });
  $('dig').querySelectorAll('[data-b]').forEach(e => {
    const b = p.blocks.find(b => b.id === e.dataset.b), i = p.blocks.indexOf(b), q = s => e.querySelector(s), sw = d => { p.blocks.splice(i, 1); p.blocks.splice(i + d, 0, b); digEd(); };
    if (q('[data-side]')) q('[data-side]').onchange = x => { b.o.side = +x.target.value; if (!b.o.side) delete b.o.side; digEd(); };
    if (q('[data-o]')) q('[data-o]').onchange = x => { b.o.type = +x.target.value; if (b.type === 'shape' && b.o.type === 7 && !b.curve) b.curve = Array.from({ length: 65 }, (_, i) => +Math.tanh((i - 32) / 14).toFixed(3)); digEd(); };
    q('[data-on]').onclick = () => { b.on = b.on === false; digEd(); }; q('[data-u]').onclick = () => sw(-1); q('[data-d]').onclick = () => sw(1); q('[data-r]').onclick = () => { p.blocks.splice(i, 1); digEd(); };
    e.querySelectorAll('[data-p]').forEach(r => { const k = r.dataset.p, D = PE.dial(b, k); prShow(r, b, k); r.querySelector('input').oninput = x => { b.p[k] = PE.denorm(D, +x.target.value); r.querySelector('output').textContent = fmt(D, b.p[k]); live(p); commit('p' + b.id + k); faces(); }; r.querySelector('input').ondblclick = () => { b.p[k] = D.def; prShow(r, b, k); live(p); commit(); faces(); };
      r.querySelector('[data-m]').onchange = x => { if (x.target.value) b.mod[k] = { src: x.target.value, amt: b.mod[k]?.amt ?? .3 }; else delete b.mod[k]; digEd(); }; const am = r.querySelector('[data-amt]'); if (am) am.oninput = () => { b.mod[k].amt = +am.value; live(p); commit('m' + b.id + k); };
      r.querySelector('[data-pin]').onclick = () => { const j = b.pin.indexOf(k); j < 0 ? b.pin.push(k) : b.pin.splice(j, 1); digEd(); }; });
    const ta = q('textarea'); if (ta) ta.oninput = () => { const er = q('[data-err]'); try { PE.compile(ta.value); b.code = ta.value; er.textContent = 'Formül çalışıyor.'; er.style.color = 'var(--ok)'; commit('code' + b.id); sync(); } catch (x) { er.textContent = x.message + '. Son geçerli formül çalmaya devam ediyor.'; er.style.color = 'var(--hot)'; } };
    irBind(e, b);
    const cu = q('.curve'); if (cu) { const show = () => cu.innerHTML = `<path d="M0 100H200M100 0V200" stroke="var(--line)"/><path fill="none" stroke="var(--acc)" stroke-width="3" vector-effect="non-scaling-stroke" d="M${b.curve.map((v, i) => `${i / 64 * 200} ${100 - v * 96}`).join('L')}"/>`; show(); let last = null; const at = m => { const r = cu.getBoundingClientRect(); return [clamp(Math.round((m.clientX - r.left) / r.width * 64), 0, 64), clamp(1 - 2 * (m.clientY - r.top) / r.height, -1, 1)]; }; cu.onpointerdown = m => { cu.setPointerCapture(m.pointerId); last = at(m); }; cu.onpointermove = m => { if (!last) return; const n = at(m), [a, c] = last[0] < n[0] ? [last, n] : [n, last]; for (let i = a[0]; i <= c[0]; i++) b.curve[i] = +(a[1] + (c[1] - a[1]) * (c[0] === a[0] ? 1 : (i - a[0]) / (c[0] - a[0]))).toFixed(3); last = n; show(); }; cu.onpointerup = () => { last = null; commit(); sync(); }; }
  });
}

function spec(p) {
  const m = MODELS[p.k][p.m], n = x => +x.toPrecision(3) + '', l = p.k === 'U' ? [`Bant ${n(m.gbw / 1e6)} MHz`, `hız ${n(m.sr / 1e6)} V/µs`] : p.k === 'W' ? [m.gain ? `Sabit kazanç ${m.gain}` : 'Kazancı geri besleme dirençleri belirler', `tepe akım ${m.imax} A`, `boş besleme bacağı ${m.gain ? '+' : '±'}${m.vs} V alır`] : p.k === 'Q' ? [m.pnp ? 'PNP' : 'NPN', `hFE ${m.bf}`] : p.k === 'B' ? [`${m.v} V`, `iç direnç yaklaşık ${m.r} Ω`] : p.k === 'PU' ? [`${m.l} H`, `${n(m.r / 1e3)} kΩ`] : p.k === 'RG' && !m.inv ? [`en az ${n(m.v + m.drop)} V giriş ister`] : p.k === 'Y' ? ['Çıkış akımdır; şaseye ya da op-amp’a dirençle bağla', 'bias bacağına akım ver'] : [];
  return l.length ? `<p class="note">${esc(l.join(', '))}.</p>` : '';
}
/* ================= Sağ panel: parça ayarları ve grafikler ================= */
const SUG = { R: ['100', '1k', '4k7', '10k', '47k', '100k', '1M'], C: ['100p', '1n', '10n', '47n', '100n', '1u', '10u'], L: ['100m', '500m', '1'], P: ['1k', '10k', '50k', '100k', '500k', '1M'], V: ['9', '18', '4.5', '-9', '250'], I: ['1', '10k', '50k'] };
function side() {
  const p = cur(); if (!p) { $('side').innerHTML = ''; return; } let h = ''; const one = p.kind === 'circuit' && pick.size === 1 ? p.sch.parts.find(q => pick.has(q.id)) : null;
  if (one) {
    const K = KIND[one.k]; h += `<h3>${K.n}</h3>`; if (one.k !== 'G' && !'IO'.includes(one.k)) h += `<label class="f"><span>${one.k === 'N' ? 'Etiket adı (aynı adlar birbirine bağlıdır)' : isCtl(one.k) ? 'Ad (pedalda görünür)' : 'Ad'}</span><input type="text" id="pnm" maxlength="16" value="${esc(one.name || '')}"></label>`;
    if (K.v) h += `<label class="f"><span>${K.lab} (${K.unit})</span><input type="text" id="pv" value="${esc(one.v)}"></label><div class="chips">${SUG[one.k].map(v => `<button data-v="${v}">${v}</button>`).join('')}</div>`;
    if (one.k === 'B') h += `<label class="f"><span>Doluluk <output id="pco">%${Math.round((one.c ?? 1) * 100)}</output></span><input type="range" id="pc" min="0" max="1" step="0.05" value="${one.c ?? 1}"></label>`;
    if (K.m) h += `<div class="f"><span>Model (${Object.keys(MODELS[one.k]).length} çeşit, açıklama için üstüne gel)</span>${Object.keys(MODELS[one.k]).length > 8 ? '<input type="text" id="mq" placeholder="Modellerde ara…" aria-label="Modellerde ara">' : ''}<div class="ms" id="ms"></div></div>`; if (K.m) h += spec(one); if (K.m && Object.keys(MODELS[one.k]).length > 1) h += `<label class="f"><span>A/B: şununla karşılaştır</span><select id="cmpm"><option value="">Model seç…</option>${Object.keys(MODELS[one.k]).filter(m => m !== one.m).map(m => `<option value="${esc(m)}">${esc(ad(m))}</option>`).join('')}</select></label>`; 
    if (one.k === 'P') h += `<label class="f"><span>Konum</span><input type="range" id="pt" min="0" max="1" step="0.005" value="${one.t}"></label><label class="f"><span>Eğri</span><select id="ptp">${[['', 'Lineer (B)'], ['log', 'Logaritmik (A)'], ['ters', 'Ters log (C)']].map(([v, n]) => `<option value="${v}" ${v === (one.taper || '') ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
  } else if (p.kind === 'circuit') h += `<p class="note">${pick.size + wireSel.size > 1 ? `${pick.size} parça, ${wireSel.size} tel seçili.` : 'Değerini değiştirmek için bir parçaya tıkla.'}</p>`;
  h += `<div class="row"><h3 class="g">Dalga</h3><span class="note" id="scl"></span></div><canvas id="c1"></canvas><div class="row"><h3 class="g">Spektrum</h3></div><canvas id="c2"></canvas>${p.kind === 'circuit' ? '<div class="row"><h3 class="g">Frekans yanıtı</h3><span class="note" id="acl"></span></div><canvas id="c3"></canvas>' + tolHtml(p) : ''}
  <label class="f"><span>Pedal çıkış seviyesi <output id="tro">${p.trim} dB</output></span><input type="range" id="trm" min="-40" max="24" step="0.5" value="${p.trim}"></label><label class="f"><span>Kalite (yükseldikçe işlemci yükü artar)</span><select id="osq">${[[1, '1x, hafif'], [2, '2x, normal'], [4, '4x, en temiz']].map(([v, n]) => `<option value="${v}" ${v === p.os ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
  $('side').innerHTML = h; const on = (i, ev, f) => { if ($(i)) $(i)[ev] = f; };
  on('pnm', 'oninput', e => { one.name = e.target.value; commit('n' + one.id); board(); drawSch(); if (one.k === 'N') { sync(); later(); msgs(); } });
  const setV = v => { one.v = v; if (isFinite(val(v))) { commit('v' + one.id); drawSch(); sync(); later(); msgs(); } $('pv').style.borderColor = isFinite(val(v)) ? '' : 'var(--hot)'; }; on('pv', 'oninput', e => setV(e.target.value)); on('pv', 'onblur', () => { if (!isFinite(val(one.v))) { one.v = JSON.parse(snap).chain.find(q => q.id === p.id)?.sch.parts.find(q => q.id === one.id)?.v ?? KIND[one.k].v; $('pv') && ($('pv').value = one.v); drawSch(); } }); $('side').querySelectorAll('[data-v]').forEach(b => b.onclick = () => { $('pv').value = b.dataset.v; setV(b.dataset.v); });
  on('pc', 'oninput', e => { one.c = +e.target.value; $('pco').textContent = `%${Math.round(one.c * 100)}`; commit('c' + one.id); sync(); later(); });
  tolBind(p); on('cmpm', 'onchange', e => e.target.value && tryB(one.id, e.target.value)); if ($('ms')) { const fill = () => { $('ms').innerHTML = modelList(one.k, low($('mq')?.value || ''), m => `<button data-pm="${esc(m)}" data-tip="${esc(one.k + '|' + m)}" aria-pressed="${m === one.m}"><b>${esc(ad(m))}</b><small>${esc(MODELS[one.k][m].d)}</small></button>`); $('ms').querySelectorAll('button').forEach(b => b.onclick = () => { one.m = b.dataset.pm; edited(); }); }; fill(); on('mq', 'oninput', fill); const c = $('ms').querySelector('[aria-pressed=true]'); if (c) $('ms').scrollTop = c.offsetTop - $('ms').clientHeight / 2 + 20; } on('ptp', 'onchange', e => { one.taper = e.target.value; edited(); }); on('pt', 'oninput', e => { one.t = +e.target.value; live(p); commit('t' + one.id); faces(); later(); });
  on('trm', 'oninput', e => { p.trim = +e.target.value; $('tro').textContent = p.trim + ' dB'; A.post({ t: 'trim', id: p.id, v: p.trim }); commit('tr' + p.id); }); on('osq', 'onchange', e => { p.os = +e.target.value; commit(); sync(); later(); }); draw();
}
function cvs(id) { const c = $(id); if (!c) return null; const r = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); } const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); g.font = '500 13px Barlow,sans-serif'; g.lineJoin = 'round'; return { g, w, h }; }
const css = document.createElement('span'); css.hidden = true; document.body.append(css); const colr = v => { css.style.color = `var(${v})`; return getComputedStyle(css).color; };
function fft(x) { const n = x.length, re = new Float32Array(n), im = new Float32Array(n); for (let i = 0, j = 0; i < n; i++) { re[j] = x[i] * (.5 - .5 * Math.cos(2 * Math.PI * i / n)); let m = n >> 1; while (m && j & m) { j ^= m; m >>= 1; } j |= m; } for (let s = 2; s <= n; s *= 2) { const h = s / 2, a = -2 * Math.PI / s; for (let k = 0; k < h; k++) { const c = Math.cos(a * k), d = Math.sin(a * k); for (let i = k; i < n; i += s) { const p = i + h, r = re[p] * c - im[p] * d, q = re[p] * d + im[p] * c; re[p] = re[i] - r; im[p] = im[i] - q; re[i] += r; im[i] += q; } } } return re.slice(0, n / 2).map((r, i) => 20 * Math.log10(Math.hypot(r, im[i]) * 4 / n + 1e-7)); }
const lx = (f, w) => Math.log(f / 20) / Math.log(1000) * w; let smo = [null, null];
function draw() {
  const p = cur(); if (!p) return; const ink = colr('--mut'), line = colr('--line'), a = colr('--sin'), b = colr('--acc'); let c = cvs('c1');
  if (c) {
    const { g, w, h } = c; g.lineWidth = 1; g.strokeStyle = line; g.beginPath(); for (let i = 1; i < 8; i++) { g.moveTo(Math.round(w * i / 8) + .5, 0); g.lineTo(Math.round(w * i / 8) + .5, h); } for (let i = 1; i < 4; i++) { g.moveTo(0, Math.round(h * i / 4) + .5); g.lineTo(w, Math.round(h * i / 4) + .5); } g.stroke();
    if (meter) { const s = meter.s, pr = probe && p.kind === 'circuit'; let mean = 0; if (pr) { for (const v of s[1]) mean += v; mean /= s[1].length; } let t = 0; const trig = s[pr ? 1 : 0], m0 = pr ? mean : 0; for (let i = 1; i < 1000; i++) if (trig[i - 1] <= m0 && trig[i] > m0) { t = i; break; } const L = 1000, tp = [.02, pr ? .001 : .02]; for (let k = 0; k < 2; k++) for (let i = 0; i < 2048; i++) tp[k] = Math.max(tp[k], Math.abs(s[k][i] - (k && pr ? mean : 0))); const mx = Math.max(...tp); if (!pr) tp[0] = tp[1] = mx; 
      s.forEach((x, k) => { if (k > 1) return; g.strokeStyle = k ? b : a; g.lineWidth = k ? 2 : 1.5; g.beginPath(); for (let i = 0; i < L; i++) { const y = h / 2 - (x[t + i] - (k && pr ? mean : 0)) / tp[k] * h * .46; i ? g.lineTo(i / L * w, y) : g.moveTo(0, y); } g.stroke(); });
      $('scl').textContent = pr ? `${p.on ? 'Prob' : 'Prob, pedal kapalı'}: ort. ${mean.toFixed(2)} V, ±${tp[1] < .1 ? (tp[1] * 1000).toFixed(0) + ' mV' : tp[1].toFixed(2) + ' V'}` : `±${mx.toFixed(2)} V`; g.fillStyle = a; g.fillText('giren', 6, 15); g.fillStyle = b; g.fillText(pr ? 'prob' : 'çıkan', 44, 15);
    } else { g.fillStyle = ink; g.fillText('Sesi başlatınca burada görünür', 10, h / 2 - 8); }
  }
  c = cvs('c2'); if (c) { const { g, w, h } = c, fs = A.ctx?.sampleRate || 48000; axis(g, w, h, line, ink); if (meter) meter.s.forEach((x, k) => { if (k > 1) return; const q = fft(x); if (smo[k]) for (let i = 0; i < q.length; i++) q[i] = Math.max(q[i], smo[k][i] - 2.5); smo[k] = q; g.strokeStyle = k ? b : a; g.lineWidth = k ? 2 : 1.5; g.beginPath(); let st = 0; for (let i = 1; i < q.length; i++) { const f = i * fs / 2048; if (f < 20) continue; const y = h - 18 - clamp((q[i] + 100) / 100, 0, 1.05) * (h - 22), X = lx(f, w); st++ ? g.lineTo(X, y) : g.moveTo(X, y); } g.stroke(); if (k) { g.lineTo(w, h - 17); g.lineTo(0, h - 17); g.globalAlpha = .16; g.fillStyle = b; g.fill(); g.globalAlpha = 1; } }); }
  c = cvs('c3'); if (c) { const { g, w, h } = c; axis(g, w, h, line, ink); if (ac) { const mx = Math.ceil((Math.max(...ac, ...(acB || [])) + 3) / 10) * 10, R = 50, Y = v => 4 + clamp((mx - v) / R, 0, 1) * (h - 24); if (tol.on && band) { g.fillStyle = b; g.globalAlpha = .28; g.beginPath(); TF.forEach((f, i) => g.lineTo(lx(f, w), Y(band.hi[i]))); for (let i = TF.length - 1; i >= 0; i--) g.lineTo(lx(TF[i], w), Y(band.lo[i])); g.fill(); g.globalAlpha = 1; } if (acB && p.ab) { g.strokeStyle = a; g.lineWidth = 1.6; g.setLineDash([5, 4]); g.beginPath(); acB.forEach((v, i) => g.lineTo(lx(FQ[i], w), Y(v))); g.stroke(); g.setLineDash([]); g.fillStyle = a; g.fillText(`kesikli: ${p.ab.cur === 'A' ? 'B' : 'A'}`, w - 62, 14); } g.strokeStyle = b; g.lineWidth = 2.2; g.beginPath(); ac.forEach((v, i) => { const y = 4 + clamp((mx - v) / R, 0, 1) * (h - 24); i ? g.lineTo(lx(FQ[i], w), y) : g.moveTo(0, y); }); g.stroke(); g.lineTo(w, h - 17); g.lineTo(0, h - 17); g.globalAlpha = .13; g.fillStyle = b; g.fill(); g.globalAlpha = 1; g.fillStyle = ink; g.fillText(`${mx} dB`, 4, 14); g.fillText(`${mx - R} dB`.replace('-', '−'), 4, h - 22); const i = ac.indexOf(Math.max(...ac)); $('acl').textContent = `tepe ${ac[i].toFixed(0).replace('-', '−')} dB, ${FQ[i] < 1000 ? FQ[i].toFixed(0) + ' Hz' : (FQ[i] / 1000).toFixed(1) + ' kHz'}`; } }
}
function axis(g, w, h, line, ink) { g.strokeStyle = line; g.lineWidth = 1; g.fillStyle = ink; g.beginPath(); for (let i = 0; i < 5; i++) { const y = Math.round(4 + (h - 24) * i / 4) + .5; g.moveTo(0, y); g.lineTo(w, y); } g.stroke(); for (const [f, t] of [[100, '100'], [1000, '1k'], [10000, '10k']]) { const x = lx(f, w); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h - 16); g.stroke(); g.fillText(t, x - 9, h - 3); } }

/* ================= Dosya ve yardım ================= */
$('files').onclick = () => {
  $('dlg').innerHTML = `<div class="in"><div class="row"><h2 class="g">Dosya</h2><button data-x>Kapat</button></div><p>Çalışman bu bilgisayarda kendiliğinden saklanır. Yedeklemek ya da başka bilgisayara taşımak için dosyaya kaydet.</p><div class="row"><button id="f1" class="pri">Zinciri kaydet</button><button id="f2" ${cur() ? '' : 'disabled'}>Yalnız bu pedalı kaydet</button><button id="f3">Dosyadan aç</button><button id="f4">Başlangıç zincirine dön</button></div></div>`; dlg();
  $('f1').onclick = () => give('pedal-zinciri.json', new Blob([JSON.stringify({ ...rig, irs: irsOf(rig.chain) })], { type: 'application/json' })); $('f2').onclick = () => give('pedal.json', new Blob([JSON.stringify({ v: 1, chain: [cur()], irs: irsOf([cur()]) })], { type: 'application/json' })); $('f3').onclick = () => $('jf').click(); $('f4').onclick = () => { rig = start(); sel = rig.chain[0].id; view = null; pick.clear(); probe = null; commit(); $('dlg').close(); all(); };
};
async function openFile(f) { try { const d = load(await f.text()); if (d.chain.length === 1) { $('dlg').close(); return add(fresh(d.chain[0])); } rig = d; sel = rig.chain[0]?.id; view = null; pick.clear(); probe = null; hear = null; commit(); $('dlg').close(); all(); } catch (x) { toast('Bu dosya bir pedal dosyası değil ya da bozuk.'); } }
$('jf').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) openFile(f); };
function all(keep) { if (!cur()) sel = rig.chain[0]?.id; board(); pal(); mid(); side(); if (keep) sendProbe(); else sync(); }
try { const [a, b, s, c] = JSON.parse(localStorage.getItem('pedal-io')); $('ig').value = a; $('og').value = b; chnW = String(c ?? 0); $('chn').value = chnW; if (s !== 'file') src = $('src').value = s; $('igo').textContent = $('ig').value + ' dB'; $('ogo').textContent = $('og').value + ' dB'; } catch (e) {}
window.claude?.hot?.snapshot?.(() => ({ rig, sel })); if (window.claude?.hot?.data?.rig) { try { rig = load(JSON.stringify({ chain: window.claude.hot.data.rig.chain })); sel = window.claude.hot.data.sel; snap = JSON.stringify(rig); } catch (e) {} }
/* Koyu görünüm varsayılandır; seçim saklanır */
const tema = t => { document.documentElement.dataset.theme = t; $('tema').textContent = t === 'dark' ? 'Açık görünüm' : 'Koyu görünüm'; try { localStorage.setItem('pedal-tema', t); } catch (e) {} };
{ let t; try { t = localStorage.getItem('pedal-tema'); } catch (e) {} tema(t === 'light' ? 'light' : 'dark'); } $('tema').onclick = () => tema(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
/*EK*/
/*KILAVUZ*/
srcUi(); devices(); all(); addEventListener('resize', draw); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', draw); const thO = new MutationObserver(draw); thO.observe(document.documentElement, { attributeFilter: ['data-theme'] }); document.fonts?.ready.then(() => { draw(); });
}
