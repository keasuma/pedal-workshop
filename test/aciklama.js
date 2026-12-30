/* Parça açıklamaları ve model listesi: node test/aciklama.js */
const { chromium } = require('playwright'), path = require('path'); (async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1440, height: 940 } }), er = []; let bad = 0; pg.on('pageerror', e => er.push(e.message));
  const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); }, W = t => pg.waitForTimeout(t), tip = () => pg.evaluate(() => { const t = document.getElementById('tip'), r = t.getBoundingClientRect(); return t.hidden ? '' : (r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight ? '' : 'TAŞIYOR ') + t.innerText; });
  await pg.goto('file://' + path.resolve(__dirname, '../dist/pedal-workshop.html')); await W(400);
  // soldaki her parça türü
  const n = await pg.locator('#pl [data-tip]').count(); let empty = []; for (let i = 0; i < n; i++) { const l = pg.locator('#pl [data-tip]').nth(i); await l.scrollIntoViewIfNeeded(); await l.hover(); await W(360); const t = await tip(); if (t.length < 25 || t.includes('TAŞIYOR') || /undefined|NaN/.test(t)) empty.push([await l.innerText(), t]); } ok(`${n} parça türünün açıklaması var`, n > 25 && !empty.length, empty);
  // her modelin kart metni
  await pg.click('[data-x="Q"]'); await pg.click('[data-x="U"]'); await pg.click('[data-x="AMP"]'); const m = await pg.locator('#pl .pm [data-tip]').count(); ok('modeller soldan açılır', m > 300, m);
  await pg.locator('.pm [data-m="AC128"]').hover(); await W(400); ok('AC128', /Germanyum/.test(await tip()) && /hFE/.test(await tip()), await tip()); await pg.screenshot({ path: '/tmp/a1.png' });
  const texts = await pg.evaluate(async () => { const M = document.querySelectorAll('#pl .pm [data-tip]'), out = []; for (const e of M) { e.focus({ focusVisible: true }); const t = document.getElementById('tip').innerText; if (t.length < 60 || /undefined|NaN|null/.test(t)) out.push(e.dataset.tip + ':' + t); } return out; }); ok('her modelin açıklaması dolu', !texts.length, texts.slice(0, 5));
  // şemadaki parça
  await pg.mouse.move(5, 5); await pg.locator('#g [data-part]', { hasText: 'JRC4558' }).first().hover(); await W(400); const t = await tip(); ok('şemadaki op-amp', /U1 JRC4558/.test(t) && /Tube Screamer/.test(t), t); await pg.screenshot({ path: '/tmp/a2.png' });
  await pg.mouse.down(); ok('tıklayınca kapanır', !(await tip())); await pg.mouse.up(); await W(200);
  // sağdaki model listesi
  ok('sağda model listesi', await pg.locator('#ms button').count() > 110 && await pg.locator('#ms [aria-pressed=true] b').innerText() === 'JRC4558'); await pg.fill('#mq', 'opa21'); ok('arama', await pg.locator('#ms button').count() === 4, await pg.locator('#ms b').allInnerTexts());
  await pg.locator('#ms [data-pm="OPA2134"]').hover(); await W(400); ok('listede açıklama', /OPA2134/.test(await tip()) && !(await tip()).includes('TAŞIYOR'), await tip()); await pg.screenshot({ path: '/tmp/a3.png' });
  await pg.click('#ms [data-pm="OPA2134"]'); ok('model değişir', /OPA2134/.test(await pg.locator('#g').textContent())); await pg.keyboard.press('Control+z'); ok('geri alınır', !/OPA2134/.test(await pg.locator('#g').textContent()));
  await pg.locator('.ped').nth(2).click(); await pg.hover('[data-b="phaser"]'); await W(400); ok('dijital blok', /söndürür/.test(await tip()));
  await pg.mouse.move(700, 5); await W(100); ok('ayrılınca kapanır', !(await tip()));
  console.log(bad || er.length ? 'HATA' : 'hepsi geçti', er); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log(e.message); process.exit(1); });
