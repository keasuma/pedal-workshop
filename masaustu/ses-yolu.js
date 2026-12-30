/* WASAPI özel mod ve JACK, asio-host.js'in kullandığı RtAudio yüzüyle. Eklenti: eklenti/sesyolu.cpp */
const path = require('path'); let M; const yukle = () => { if (M === undefined) { M = null; if (process.platform === 'win32' || process.env.PEDAL_SESYOLU) M = require(process.env.PEDAL_SESYOLU || path.join(__dirname, 'native', 'sesyolu.node')); } return M; };
const HATA = { MESGUL: 'kart başka bir program tarafından kullanılıyor', KAPALI: 'Windows\'ta bu kart için özel mod kapalı', BICIM: 'kart bu ayarları özel modda desteklemiyor', KOPTU: 'kart çıkarıldı', IZIN: 'Windows mikrofon izni kapalı', JACKYOK: 'JACK kurulu değil', JACKKAPALI: 'JACK sunucusu çalışmıyor, önce onu başlat', JACKDURDU: 'JACK sunucusu kapandı', JACKBOY: 'JACK tampon boyu değişti, sesi yeniden başlat' };
const cevir = e => new Error(HATA[e && e.message || e] || String(e && e.message || e));
/* Tercih edilen uç: dijital, loopback ve ikincil çıkışlar sona kalır */
const iyi = l => l.find(d => !/secondary|loopback|s\/?pdif|dijital|digital/i.test(d.ad)) || l[0];
/* Giriş ve çıkışı aynı kartta olan uçlar eşlenir: tek saatle çalışırlar, ses kaymaz */
function kartlar() {
  const m = yukle(); if (!m) return []; const l = m.liste(), r = [], K = d => d.kart || d.ad;
  for (const g of l.gir) { const c = iyi(l.cik.filter(c => K(c) === K(g) && c.fs.some(f => g.fs.includes(f)))); if (!c) continue; const cok = l.gir.filter(x => K(x) === K(g)).length > 1; r.push({ id: r.length, name: `WASAPI: ${K(g)}${cok ? ` (${g.uc})` : ''}`, inputChannels: g.ch, outputChannels: c.ch, sampleRates: g.fs.filter(f => c.fs.includes(f)), preferredSampleRate: 48000, gid: g.id, cid: c.id }); }
  return r;
}
function jack() { const m = yukle(), j = m && m.jack(); return j ? [{ id: 0, name: 'JACK', inputChannels: j.ni || 2, outputChannels: j.no || 2, sampleRates: j.fs ? [j.fs] : [], preferredSampleRate: j.fs || 48000 }] : []; }
class Yol {
  constructor(tur) { this.tur = tur; }
  getDevices() { return this.l = this.tur === 'jack' ? jack() : kartlar(); }
  openStream(o, i, bicim, fs, buf, ad, cb, cikti, bayrak, hata) {
    const d = this.l[i.deviceId], J = this.tur === 'jack';
    try { const r = yukle().ac({ jack: J ? 1 : 0, gid: d.gid || '', cid: d.cid || '', fs, buf, ni: i.nChannels, no: o.nChannels, ig: i.firstChannel, og: o.firstChannel, ich: d.inputChannels, och: d.outputChannels }, (t, v) => { if (t === 0) cb(v); else if (t === 1) for (let k = 0; k < v; k++) cikti(); else hata(3, cevir(v).message); }); this.lat = r.lat; this.fs = r.fs; return r.buf; } catch (e) { throw cevir(e); }
  }
  write(b) { yukle().yaz(b); } start() { yukle().basla(); } stop() { yukle().kapat(); } closeStream() { yukle().kapat(); } getStreamLatency() { return this.lat; }
}
module.exports = { Yol, turu: n => n === 'JACK' ? 'jack' : /^WASAPI: /.test(n) ? 'wasapi' : '' };
