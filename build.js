/* src/ içindeki dosyaları tek HTML'de birleştirir: node build.js */
const fs = require('fs'), path = require('path'), r = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
let css = ''; for (const f of fs.readdirSync(path.join(__dirname, 'fonts')).filter(f => f.endsWith('.woff2')).sort()) {
  const m = /^(barlow(?:-condensed)?)-(latin(?:-ext)?)-(\d+)/.exec(f);
  css += `@font-face{font-family:"${m[1] === 'barlow' ? 'Barlow' : 'Barlow Condensed'}";font-weight:${m[3]};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, 'fonts', f)).toString('base64')}) format("woff2");unicode-range:${m[2] === 'latin' ? 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02DC,U+2000-206F,U+20AC,U+2212' : 'U+0100-0130,U+0132-0151,U+0154-02BA'}}\n`;
}
for (const f of fs.readdirSync(path.join(__dirname, 'fonts', 'pedal')).filter(f => f.endsWith('.woff2')).sort()) {
  const m = /^(.+?)-(latin(?:-ext)?)\.woff2$/.exec(f); // pedal yüzlerinin yazı tipleri; ancak kullanılınca açılır
  css += `@font-face{font-family:"PF ${m[1]}";font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, 'fonts', 'pedal', f)).toString('base64')}) format("woff2");unicode-range:${m[2] === 'latin' ? 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02DC,U+2000-206F,U+20AC,U+2212' : 'U+0100-0130,U+0132-0151,U+0154-02BA'}}\n`;
}
// güncelleme notu yazılmadan yeni sürüm çıkmasın
const not = /const SURUM = \[\s*\['([\d.]+)'/.exec(r('surumler.js'))[1], pk = JSON.parse(fs.readFileSync(path.join(__dirname, 'masaustu', 'package.json'), 'utf8')).version, nsi = [...fs.readFileSync(path.join(__dirname, 'masaustu', 'kurulum.nsi'), 'utf8').matchAll(/(?:VIProductVersion|"FileVersion"|"DisplayVersion") "(\d+\.\d+\.\d+)/g)].map(m => m[1]);
if (nsi.length !== 3 || [pk, ...nsi].some(v => v !== not)) { console.error(`Sürümler uyuşmuyor. Güncelleme notları: ${not}, package.json: ${pk}, kurulum.nsi: ${nsi.join(', ')}. src/surumler.js başına yeni sürümün notunu ekle.`); process.exit(1); }
const bek = /const SIRADA = \[(.*)\];/.exec(r('surumler.js'))[1]; if (bek) console.log('Sıradaki sürüme saklanan not: ' + bek);
const map = { FONTS: css, CSS: r('style.css'), ENGINE: r('engine.js').replace('/*MODELLER*/', () => r('models.js') + r('modeller2.js')).replace('/*ENSTRUMAN*/', () => r('notaagi.js') + r('enstruman.js')), WORKLET: r('worklet.js'), NETLIST: r('netlist.js'), LIBRARY: r('library.js'), YAPIM: r('yapim.js'), UI: r('ui.js').replace('/*ACIKLAMA*/', () => r('aciklama.js')).replace('/*GORUNUM*/', () => r('gorunum.js') + r('amfiyuz.js') + r('enstyuz.js')).replace('/*EK*/', () => r('ui2.js')).replace('/*KILAVUZ*/', () => r('kilavuz.js') + r('surumler.js')) };
/* İngilizce kopya: Türkçe kaynaktan src/en/ sözlükleriyle üretilir; çevrilmemiş yazı kalırsa derleme durur */
const { ingilizce, sayfa } = require('./arac/dil.js'), KOD = ['ENGINE', 'NETLIST', 'LIBRARY', 'YAPIM', 'UI'];
map.SAYFA = sayfa(r('index.tpl.html')); map.INGILIZCE = ingilizce(r, KOD);
/* Türkçe kod EN değilken, İngilizce kod EN iken çalışır; var, if bloğunun dışında da görünür */
for (const k of KOD) map[k + '_'] = 'if (!globalThis.EN) {\n' + map[k].replace(/^const (PE|SCH|LIB|YAPIM) = /m, 'var $1 = ') + '\n}';
const out = r('index.tpl.html').replace(/\/\*(FONTS|CSS|ENGINE|WORKLET|NETLIST|LIBRARY|YAPIM|UI|SAYFA|INGILIZCE)\*\//g, (_, k) => (map[k + '_'] || map[k]).replace(/<\/script/g, '<\\/script'));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'pedal-workshop.html'), out);
fs.writeFileSync(path.join(__dirname, 'dist', 'engine.js'), map.ENGINE);
fs.writeFileSync(path.join(__dirname, 'dist', 'worklet.js'), map.ENGINE + '\n' + map.WORKLET);
console.log((out.length / 1024 | 0) + ' KB');
