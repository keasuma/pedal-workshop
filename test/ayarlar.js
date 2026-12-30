/* Ayarlar penceresi ve güncelleme notları: node test/ayarlar.js */
const { chromium } = require('playwright'), path = require('path'); (async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }); let bad = 0; const er = [], ok = (n, v) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n); }; pg.on('pageerror', e => er.push(e.message));
  await pg.goto('file://' + path.resolve(__dirname, '../dist/pedal-workshop.html')); await pg.waitForTimeout(500);
  const th = () => pg.evaluate(() => document.documentElement.dataset.theme), V = require('../masaustu/package.json').version;
  await pg.click('#ayar'); if (process.env.RESIM) await pg.screenshot({ path: process.env.RESIM + '-genel.png' });
  await pg.click('[data-tm="light"]'); ok('açık görünüm', await th() === 'light'); await pg.click('[data-tm="dark"]'); ok('koyu görünüm', await th() === 'dark' && await pg.getAttribute('[data-tm="dark"]', 'aria-pressed') === 'true');
  await pg.click('[data-not]'); const v = await pg.locator('.sur>div:first-child b').allTextContents(); ok('en üstte bu sürüm: ' + v[0], v[0] === V); ok(v.length + ' sürüm, yeniden eskiye', v.at(-1) === '1.0.0' && v.every((x, i) => !i || v[i - 1].localeCompare(x, 'en', { numeric: true }) > 0)); ok('her sürümün notu var', (await pg.locator('.sur').evaluateAll(l => l.every(e => e.querySelector('li')))));
  if (process.env.RESIM) await pg.screenshot({ path: process.env.RESIM + '-notlar.png' });
  await pg.click('[data-ay="0"]'); await pg.click('[data-go="card"]'); await pg.waitForTimeout(200); ok('ses kartı penceresi açılır', await pg.evaluate(() => document.getElementById('cdlg').open && !document.getElementById('dlg').open)); await pg.click('#cdlg [data-x]');
  await pg.click('#ayar'); await pg.click('[data-go="midib"]'); await pg.waitForTimeout(200); ok('MIDI penceresi açılır', await pg.evaluate(() => { const d = document.getElementById('dlg'); return d.open && !d.querySelector('.ayar') && /MIDI/.test(d.textContent) && getComputedStyle(d).display !== 'none'; })); await pg.click('#dlg [data-x]');
  ok('sayfa hatası yok ' + er, !er.length); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log(e.message.slice(0, 600)); process.exit(1); });
