/* AudioWorklet kabuğu: engine.js'in arkasına eklenir. */
if (typeof registerProcessor === 'function') registerProcessor('pedal', class extends AudioWorkletProcessor {
  constructor() { super(); this.e = new PE.Engine(sampleRate); this.z = new Float32Array(128); this.busy = 0; this.n = 0; this.rec = null; this.port.onmessage = m => hostMessage(this, m.data, d => this.port.postMessage(d)); }
  process(inp, out) {
    const t = Date.now(), i = inp[0], o = out[0], a = (i && i[0]) || this.z, b = (i && i[1]) || a;
    this.e.run(a, b, o[0], o[1] || this.z, o[0].length); this.busy += Date.now() - t; hostTick(this, o, d => this.port.postMessage(d)); return true;
  }
});
/* Worklet ve yedek yol (ScriptProcessor) aynı mesajları kullanır */
function hostMessage(h, m, post) {
  const e = h.e;
  if (m.t === 'chain') e.chain(m.list); else if (m.t === 'live') e.live(m.id, m.d);
  else if (m.t === 'set') { Object.assign(e, m.v); if ('sel' in m.v || 'probe' in m.v) e.applyProbe(); }
  else if (m.t === 'trim') { const c = e.ch.find(c => c.id === m.id); if (c) c.trim = m.v; }
  else if (m.t === 'loop') { e.loopCmd(m.c, m.sec); if (m.v && e.loop) Object.assign(e.loop, m.v); }
  else if (m.t === 'metro') Object.assign(e.metro, m.v);
  else if (m.t === 'rec') h.rec = m.on ? [] : (post({ t: 'rec', end: 1, d: h.rec || [] }), null);
  else if (m.t === 'tuner') h.tun = m.on;
  if (e.err) { post({ t: 'err', ...e.err }); e.err = null; }
}
function hostTick(h, o, post) {
  h.n += o[0].length; const fs = h.e.fs;
  const N = o[0].length; if (h.rec) { const x = new Int16Array(N * 2), a = o.L || h.e.rl, b = o.R || h.e.rr; for (let i = 0; i < N; i++) { x[2 * i] = a[i] * 32767; x[2 * i + 1] = b[i] * 32767; } h.rec.push(x); if (h.rec.length > 200) { post({ t: 'rec', d: h.rec }); h.rec = []; } }
  h.acc = (h.acc || 0) + o[0].length;
  if (h.acc > fs / 25) { h.acc = 0; const s = h.e.scope(); post({ t: 'm', i: h.e.pin, o: h.e.pout, lim: h.e.lim, s, ...h.e.status(), raw: h.tun ? h.e.raw() : null }); h.e.pin = h.e.pout = 0; if (h.e.err) { post({ t: 'err', ...h.e.err }); h.e.err = null; } }
  if (h.n > fs) { post({ t: 'cpu', v: h.busy / (h.n / fs * 1000) }); h.n = 0; h.busy = 0; }
}
