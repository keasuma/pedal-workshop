/* Programın içinden güncelleme, sahte bir GitHub yanıtıyla: xvfb-run -a node test/guncelleme.js [app.asar] */
const { _electron } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), M = path.join(__dirname, '../masaustu'), V = require('../masaustu/package.json').version;
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); }, veri = crypto.randomBytes(3e6), oz = crypto.createHash('sha256').update(veri).digest('hex'); let yanit;
(async () => {
  const s = http.createServer((q, r) => { if (q.url === '/dosya') return r.end(veri); if (!yanit) { r.statusCode = 404; return r.end('{}'); } r.end(JSON.stringify(yanit)); }); await new Promise(o => s.listen(0, '127.0.0.1', o)); const U = `http://127.0.0.1:${s.address().port}`;
  const surum = (v, d = oz) => ({ tag_name: 'v' + v, assets: [{ name: 'Pedal-Workshop-Setup.exe', size: veri.length, digest: 'sha256:' + d, browser_download_url: U + '/dosya' }] });
  const ac = async dir => { const a = await _electron.launch({ executablePath: path.join(M, 'node_modules/electron/dist/electron'), env: { ...process.env, PEDAL_GUNC: U + '/son', PEDAL_AUDIFY: path.join(__dirname, 'sahte-asio.js'), PEDAL_SESYOLU: path.join(__dirname, 'sahte-asio.js') }, args: ['--no-sandbox', '--user-data-dir=' + dir, process.argv[2] ? path.resolve(process.argv[2]) : M] }), p = await a.firstWindow(); p.on('pageerror', e => ok('sayfa hatası', false, e.message)); return [a, p]; };
  const y = p => p.textContent('[data-gy]'), bekle = async (p, r) => { for (let i = 0; i < 50 && !r.test(await y(p)); i++) await p.waitForTimeout(100); return y(p); };
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pg')); let [a, p] = await ac(d); await p.waitForTimeout(5500);
  ok('açılışta ulaşılamazsa sessiz', /^Sürüm /.test(await p.textContent('#surum'))); await p.click('#ayar');
  await p.click('[data-gb]'); ok('elle denetlemede hata yazar', /ulaşılamadı/.test(await bekle(p, /ulaşılamadı/)));
  yanit = surum(V); await p.click('[data-gb]'); ok('aynı sürümde "en yeni"', /En yeni/.test(await bekle(p, /En yeni/)) && !await p.isVisible('[data-gk]'));
  yanit = surum('1.9.9'); await p.click('[data-gb]'); await p.waitForTimeout(500); ok('eski sürüm önerilmez', /En yeni/.test(await y(p)));
  yanit = surum('99.0.0', '0'.repeat(64)); await p.click('[data-gb]'); ok('yeni sürüm bulunur', /99\.0\.0/.test(await bekle(p, /99/)) && await p.isVisible('[data-gk]') && /99/.test(await p.textContent('#surum')));
  await p.click('[data-gk]'); ok('özeti tutmayan dosya kurulmaz', /ulaşılamadı/.test(await bekle(p, /ulaşılamadı/)) && !fs.existsSync(path.join(d, 'guncelleme/Pedal-Workshop-Setup.exe'))); await a.close();
  yanit = surum('99.0.0'); [a, p] = await ac(d); await p.waitForTimeout(5500); ok('açılışta haber verir', /Yeni sürüm: 99/.test(await p.textContent('#surum'))); await p.click('#surum'); await p.waitForTimeout(200); if (process.env.RESIM) await p.screenshot({ path: process.env.RESIM });
  const son = new Promise(o => a.on('close', () => o(true))); await p.click('[data-gk]'); ok('kurup kapanır', await Promise.race([son, new Promise(o => setTimeout(o, 8000, false))])); const f = path.join(d, 'guncelleme/Pedal-Workshop-Setup.exe'); ok('dosya eksiksiz indi', fs.existsSync(f) && fs.readFileSync(f).equals(veri));
  yanit = null; [a, p] = await ac(d); await p.waitForTimeout(800); ok('sonraki açılışta indirilen dosya silinir', !fs.existsSync(f)); await p.click('#ayar'); await p.uncheck('[data-go8]'); await a.close();
  yanit = surum('99.0.0'); [a, p] = await ac(d); await p.waitForTimeout(5500); ok('açılış denetimi kapatılabilir', /^Sürüm /.test(await p.textContent('#surum'))); await a.close();
  s.close(); console.log(bad ? bad + ' HATA' : 'hepsi geçti'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log(e.message.slice(0, 600)); process.exit(1); });
