/* Ses süreci (ASIO, WASAPI ya da JACK; her biri kendi sürecinde): ana programdan ayrı çalışır ki arayüz sesi bölmesin. Motor, tarayıcıdaki worklet ile aynı dosyadır. */
const fs = require('fs'), os = require('os'), path = require('path');
const API = +(process.env.PEDAL_API || 6); let AF = null, rt = null, h = null, src = null, sp = 0, q = 0, enaz = 9, say2 = 0, tut = null, oto = false, kayip = [], bas = 0;
const say = m => { if (process.connected) process.send(m); }, load = () => AF = AF || require(process.env.PEDAL_AUDIFY || path.join(__dirname, 'native', 'audify.node'));
const { Yol, turu } = require('./ses-yolu.js'), yol = n => { const t = turu(n); return t ? new Yol(t) : new (load().RtAudio)(API); };
const { PE, hostMessage, hostTick } = new Function(fs.readFileSync(path.join(__dirname, 'app', 'worklet.js'), 'utf8') + '\nreturn { PE, hostMessage, hostTick };')();
const usable = d => d.outputChannels > 0 && d.inputChannels > 0;
/* Windows'a kayıtlı ASIO sürücüleri: listede yoksa sürücü mü eksik, yoksa açılamıyor mu ayırt edilir */
function kayitli() { if (process.platform !== 'win32') return process.env.PEDAL_KAYIT ? process.env.PEDAL_KAYIT.split(',') : []; try { return require('child_process').execFileSync(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'reg.exe'), ['query', 'HKLM\\SOFTWARE\\ASIO'], { windowsHide: true, timeout: 3000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split(/\r?\n/).map(s => s.trim().split('\\')).filter(p => p.length > 3).map(p => p.pop()); } catch (e) { return []; } }
function stop() { const r = rt; rt = null; h = null; src = null; if (r) { try { r.stop(); } catch (e) {} try { r.closeStream(); } catch (e) {} } }
/* Otomatik tampon: 10 saniyede üç kez takılırsa akış iki kat tamponla yeniden açılır; motor, looper ve kayıt sürer */
function takildi(name, N, { hz, ic, oc }) { const t = performance.now(); if (t - bas < 3000) return; kayip = kayip.filter(x => t - x < 10000); kayip.push(t); if (kayip.length < 3 || !oto || N >= 512) return; kayip = []; const r = rt; setImmediate(() => { if (rt !== r) return; const eski = h, s = [src, sp]; try { const y = start({ name, buf: N * 2, oto: true, eski, hz, ic, oc }); [src, sp] = s; if (y.buf <= N) oto = false; say({ t: 'tampon', n: y.buf, lat: y.lat }); } catch (e) { stop(); say({ t: 'dead', m: String(e.message || e).slice(0, 200) }); } }); }
function start({ name, buf, oto: ot, eski, hz = 0, ic = 0, oc = 0 }) {
  stop(); oto = !!ot; kayip = []; bas = performance.now(); const r = yol(name), d = r.getDevices().find(d => d.name === name && usable(d)); if (!d) throw new Error('sürücü bulunamadı'); const i0 = ic < d.inputChannels ? ic : 0, o0 = oc < d.outputChannels ? oc : 0, ni = Math.min(2, d.inputChannels - i0), no = Math.min(2, d.outputChannels - o0), F = d.sampleRates.includes(hz) ? hz : [d.preferredSampleRate, 48000, 44100].find(f => (f === 48000 || f === 44100) && d.sampleRates.includes(f)) || d.sampleRates.filter(f => f >= 44100).sort((a, b) => a - b)[0] || d.preferredSampleRate || 48000, jackBuf = turu(name) === 'jack' ? [buf] : null;
  let N = 0; const z = new Float32Array(128), I = [new Float32Array(128), new Float32Array(128)], O = [new Float32Array(128), new Float32Array(128)];
  const cb = b => {
    if (rt !== r) return; const t = performance.now(), x = b.byteOffset % 4 ? new Float32Array(new Uint8Array(b).buffer) : new Float32Array(b.buffer, b.byteOffset, b.byteLength >> 2), y = new Float32Array(N * no);
    for (let s = 0; s < N; s += 128) {
      const n = Math.min(128, N - s); let a = I[0], c = ni > 1 ? I[1] : a; if (src) { for (let i = 0; i < n; i++) { a[i] = src[sp]; if (++sp >= src.length) sp = 0; } c = a; } else for (let i = 0; i < n; i++) { a[i] = x[(s + i) * ni]; if (ni > 1) c[i] = x[(s + i) * ni + 1]; }
      const o = n === 128 ? O : O.map(v => v.subarray(0, n)); h.e.run(a, c, o[0], o[1], n); for (let i = 0; i < n; i++) if (no > 1) { y[(s + i) * 2] = o[0][i]; y[(s + i) * 2 + 1] = o[1][i]; } else y[s + i] = (o[0][i] + o[1][i]) / 2;
      h.busy += s + n >= N ? performance.now() - t : 0; hostTick(h, o, say);
    }
    // kısa bir takılmadan sonra çıkışta tampon birikir ve gecikme kalıcı artardı: yarım saniye boyunca fazlası varsa bir tamponu yumuşak geçişle at
    if (tut) { const M = Math.min(N, 256); for (let i = 0; i < M; i++) for (let k = 0; k < no; k++) y[i * no + k] = tut[i * no + k] + (y[i * no + k] - tut[i * no + k]) * i / M; tut = null; }
    enaz = Math.min(enaz, q); if (++say2 * N > F / 2) { if (enaz >= 2) tut = y; enaz = 9; say2 = 0; if (tut) { takildi(name, N, { hz, ic, oc }); return; } }
    if (q < 4) { r.write(Buffer.from(y.buffer)); q++; }
  };
  // bazı sürücüler yalnız kendi tampon boylarını kabul eder: olmazsa büyükleri sırayla dene
  let hata; for (const B of jackBuf || [buf, ...[128, 256, 512, 1024].filter(b => b > buf)]) try { hata = null; N = r.openStream({ deviceId: d.id, nChannels: no, firstChannel: o0 }, { deviceId: d.id, nChannels: ni, firstChannel: i0 }, 0x10, F, B, 'Pedal Workshop', cb, () => { q--; }, 0, (t, m) => { if (t > 1 && rt === r) { stop(); say({ t: 'dead', m }); } }); break; } catch (e) { hata = e; try { r.closeStream(); } catch (x) {} } if (hata) throw hata;
  h = eski && eski.e.fs === F ? eski : { e: new PE.Engine(F), busy: 0, n: 0, rec: null }; rt = r; q = 0; enaz = 9; say2 = 0; tut = null; r.write(Buffer.alloc(N * no * 4)); q++; r.start(); try { os.setPriority(process.pid, os.constants.priority.PRIORITY_HIGH); } catch (e) {}
  let l = 0; try { l = r.getStreamLatency(); } catch (e) {} return { fs: F, buf: N, lat: Math.max(l, 2 * N) + 2 * N };
}
process.on('message', m => {
  if (m.c === 'msg') { if (!h) return; if (m.m.t === 'src') { src = m.m.d && m.m.d.length ? m.m.d : null; sp = 0; } else hostMessage(h, m.m, say); return; }
  let r; try { if (m.c === 'list') {
    const l = (m.tur === 'asio' ? new (load().RtAudio)(API) : new Yol(m.tur)).getDevices(); r = { names: l.filter(usable).map(d => d.name), kart: Object.fromEntries(l.filter(usable).map(d => [d.name, { ni: d.inputChannels, no: d.outputChannels, fs: [...d.sampleRates] }])), yarim: l.filter(d => !usable(d)).map(d => d.name), kayit: m.tur === 'asio' ? kayitli() : [] };
  } else if (m.c === 'start') r = start(m); else if (m.c === 'stop') { stop(); r = {}; } } catch (e) { r = { err: String(e.message || e).slice(0, 200) }; } say({ t: 're', id: m.id, r });
});
process.on('disconnect', () => { stop(); process.exit(0); });
