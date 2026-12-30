/* İngilizce arayüz: dil değişimi, kayıtların korunması, ekranda Türkçe kalmaması: node test/ingilizce.js */
const { chromium } = require('playwright'), path = require('path'), { sozluk } = require('../arac/dil.js');
/* Yalnız Türkçe tarafta geçen sözcükler */
const soz = s => s.replace(/<[^>]*>/g, ' ').toLocaleLowerCase('en').match(/\p{L}{3,}/gu) || [], IZIN = new Set(['türkçe', 'pedal', 'atölyesi', 'bit']);
const trs = [], en = new Set(); for (const m of Object.values(sozluk())) for (const [a, b] of m) { if (a !== b) trs.push(...soz(a)); soz(b).forEach(w => en.add(w)); }
const tr = new Set(trs.filter(w => !en.has(w) && !IZIN.has(w)));
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 950 } }), er = []; let hata = 0;
  const ok = (n, v, x = '') => { console.log((v ? 'OK  ' : 'FAIL ') + n, v ? '' : x); hata += !v; }; p.on('pageerror', e => er.push(e.message));
  const kaldi = new Map(), bekle = t => p.waitForTimeout(t);
  const tara = async yer => {
    const l = await p.evaluate(() => { const o = [], w = document.createTreeWalker(document.body, 5); for (let n; n = w.nextNode();) if (n.nodeType === 3) { if (!n.parentElement.closest('script,style')) o.push(n.data); } else for (const a of ['title', 'aria-label', 'placeholder', 'aria-valuetext']) if (n.getAttribute(a)) o.push(n.getAttribute(a)); return o; });
    for (const t of l) for (const w of soz(t)) if (tr.has(w) || /[çğışöü]/.test(w) && !IZIN.has(w)) kaldi.set(t.trim().slice(0, 90), yer);
  };
  const tasma = async yer => { const l = await p.evaluate(() => [...document.querySelectorAll('header button,#mid button,#side button,#side span,#dlg button,#cdlg button,.adds button,.mixr button,#strip button')].filter(e => e.offsetParent && !e.closest('.lib,.yzm') && e.clientWidth && e.scrollWidth > e.clientWidth + 2).map(e => e.textContent.trim().slice(0, 40))); ok('taşma yok: ' + yer, !l.length, l); };
  await p.goto('file://' + path.join(__dirname, '../dist/pedal-workshop.html')); await bekle(400);
  ok('varsayılan Türkçe', await p.textContent('#go') === 'Sesi başlat' && await p.getAttribute('html', 'lang') === 'tr');
  await p.fill('#pn', 'Şahsi Pedalım'); await p.click('#ayar'); await Promise.all([p.waitForNavigation(), p.click('[data-dil="en"]')]); await bekle(600);
  ok('İngilizceye geçti', await p.textContent('#go') === 'Start audio' && await p.getAttribute('html', 'lang') === 'en'); ok('kendi pedal adı korunur', await p.inputValue('#pn') === 'Şahsi Pedalım'); await p.fill('#pn', 'Mine');
  await tara('ilk'); await tasma('ilk');
  for (const k of ['files', 'help', 'ayar', 'card']) {
    await p.click('#' + k); await bekle(150); await tara(k); await tasma(k); for (const g of await p.$$('dialog[open] [data-g],dialog[open] [data-ay]')) { await g.click(); await tara(k); }
    if (k === 'help') { await p.fill('#gq', 'MIDI'); await tara('arama'); ok('kılavuzda arama', /MIDI/.test(await p.textContent('#gb'))); } await p.click('dialog[open] [data-x]');
  }
  await p.click('#midib'); await bekle(200); await tara('midi'); await p.click('#mlearn'); await tara('eşleme'); await p.click('#lbox button'); await bekle(100); await p.click('#dlg [data-x]');
  await p.click('#loopb'); await tara('looper'); await tasma('looper'); await p.click('#loopb'); await p.click('#lk'); await tara('görünüm'); await tasma('görünüm'); await p.click('#dlg [data-x]');
  const gor = p.locator('.lib button:visible');
  await p.click('#addp'); await tara('pedal listesi'); await tasma('pedal listesi'); await p.fill('#lq', 'boş'); ok('Türkçe adla da bulunur', await gor.count() >= 2); await p.fill('#lq', 'empty'); ok('boş devre İngilizce aranır', await gor.count() === 2);
  await gor.first().click(); await bekle(200); await tara('boş devre'); ok('boş pedalın adı', /^Empty/.test(await p.inputValue('#pn')));
  // hazır pedalların hepsi
  const [seri, N] = await p.evaluate(() => { const o = [...LIB.CIR.map((_, i) => LIB.circuit(i)), ...LIB.DIG.map((_, i) => LIB.digital(i))].map((c, i) => ({ ...c, id: 'p' + i, name: SCH.ad(c.name) })); return [JSON.stringify({ v: 1, chain: o }), o.length]; });
  await p.evaluate(s => { addEventListener('pagehide', () => { localStorage['pedal-rig'] = s; }); }, seri); await p.reload(); await bekle(1500); ok('bütün pedallar açıldı', await p.locator('.ped').count() === N);
  for (let i = 0; i < N; i++) { await p.evaluate(i => document.querySelector(`.ped[data-id="p${i}"]`).click(), i); await tara('pedal ' + i); }
  // parça listesi, modeller ve açıklama kartları
  await p.evaluate(() => document.querySelector('.ped').click()); await bekle(100); await tasma('devre editörü'); for (const x of await p.$$eval('#pl [data-x]', l => l.map(e => e.dataset.x))) await p.evaluate(x => document.querySelector(`#pl [data-x="${x}"]`).click(), x);
  await tara('modeller'); ok('model sayısı', await p.locator('#pl [data-m]').count() > 450);
  for (const t of ['Q|AC128', 'U|TL072', 'W|TDA2030A', 'D|LED kırmızı', 'B|9V alkalin', 'J|J201', 'T|12AX7', 'AMP|', 'R|', 'W|PAM8403', 'RG|']) { const e = p.locator(`#pl [data-tip^="${t}"]`).first(); await e.scrollIntoViewIfNeeded(); await e.hover(); await bekle(380); ok('kart ' + t, await p.locator('#tip').isVisible()); await tara('kart ' + t); }
  await p.mouse.move(800, 5); await p.fill('#pq', 'alkaline'); ok('parça İngilizce adla bulunur', await p.locator('#pl [data-m]').count() > 0); await p.fill('#pq', '');
  await p.click('#tt'); await bekle(900); await tara('tolerans'); await p.click('#sb'); await tara('A/B'); await p.click('#ty'); await bekle(2500); await tara('yapım'); await tasma('yapım'); await p.click('#dlg [data-x]');
  await p.evaluate(() => document.getElementById('cku').click()); await bekle(300); await tara('iki çıkış'); await tasma('iki çıkış');
  await p.selectOption('#src', 'riff'); await p.click('#go'); await bekle(1500); await tara('ses açık'); ok('ses çalışıyor', /Stop audio/.test(await p.textContent('#go')) && /output latency/.test(await p.textContent('#stat')), await p.textContent('#stat')); await p.click('#go');
  ok('Türkçe yazı kalmadı', !kaldi.size, [...kaldi].slice(0, 40)); ok('sayfa hatası yok', !er.length, er);
  await p.click('#ayar'); await Promise.all([p.waitForNavigation(), p.click('[data-dil="tr"]')]); await bekle(800); ok('Türkçeye döndü', await p.textContent('#go') === 'Sesi başlat');
  await b.close(); process.exit(hata ? 1 : 0);
})();
