/* Türkçe kaynağın İngilizce kopyasını üretir: dizgiler ayrıştırılır, ekranda görünen her parça src/en/ sözlüğünden değiştirilir.
   Birim: etiketler arasındaki yazı ya da title / aria-label / placeholder değeri. Şablondaki ${…} yerleri {0}, {1} diye yazılır. */
const ac = require('./acorn.js');
const ETIKET = /<\/?(?!(?:b|i|kbd|em|code|small)\b[^<>]*>)[a-zA-Z!][^<>]*>/g, ATT = /((?:title|aria-label|placeholder|alt)=")([^"]*)(")/g;
/* bir dizgiyi birimlere ayırır; f(birim) yerine konacak metni döndürür */
function birim(s, f) {
  const g = t => { const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(t); return m[2] ? m[1] + f(m[2]) + m[3] : t; };
  if (!/[<>]/.test(s)) return g(s);
  let o = '', at = 0; const tag = t => t.replace(ATT, (_, a, v, z) => a + g(v) + z);
  for (const m of s.matchAll(ETIKET)) { o += g(s.slice(at, m.index)) + tag(m[0]); at = m.index + m[0].length; }
  return o + g(s.slice(at));
}
const GEC = new Set(['Property.key', 'MemberExpression.property', 'SwitchCase.test', 'BinaryExpression.left', 'BinaryExpression.right']);
/* gez(kod, f): f(birim, tür) çağrılır, dönen metinle yeni kod kurulur */
function gez(kod, f) {
  const ag = ac.parse(kod, { ecmaVersion: 'latest', sourceType: 'script' });
  const yaz = (n, a, z) => { // n düğümünün içini, alt değişiklikleri uygulayıp döndürür
    const cs = []; const top = (x, key, ust) => { if (!x || typeof x.type !== 'string') return;
      if (x.type === 'Literal' && typeof x.value === 'string') { const kars = GEC.has(ust.type + '.' + key) && !(ust.type === 'MemberExpression' && !ust.computed) && !(ust.type === 'BinaryExpression' && ust.operator === '+'); const y = birim(x.value, u => f(u, kars ? 'kars' : 'yazi')); if (y !== x.value) cs.push([x.start, x.end, ust.type === 'Property' && key === 'key' ? JSON.stringify(y) : JSON.stringify(y)]); return; }
      if (x.type === 'TemplateLiteral') { if (ust.type === 'TaggedTemplateExpression') return; const hs = x.expressions.map(e => yaz(e, e.start, e.end)), s = x.quasis.map((q, i) => q.value.raw + (i < hs.length ? `\u0001${i}\u0002` : '')).join(''); const y = birim(s, u => { const no = []; const k = u.replace(/\u0001(\d+)\u0002/g, (_, i) => { let j = no.indexOf(i); if (j < 0) j = no.push(i) - 1; return `{${j}}`; }); return f(k, 'yazi').replace(/\{(\d+)\}/g, (_, j) => `\u0001${no[j]}\u0002`); }); cs.push([x.start, x.end, '`' + y.replace(/\u0001(\d+)\u0002/g, (_, i) => '${' + hs[+i] + '}') + '`']); return; }
      for (const k in x) { if (k === 'type' || k === 'start' || k === 'end') continue; const v = x[k]; if (Array.isArray(v)) v.forEach(q => top(q, k, x)); else if (v && typeof v.type === 'string') top(v, k, x); } };
    top(n, '', { type: '' }); cs.sort((p, q) => p[0] - q[0]); let o = '', at = a; for (const [s, e, t] of cs) { o += kod.slice(at, s) + t; at = e; } return o + kod.slice(at, z); };
  return yaz(ag, 0, kod.length);
}
/* Sözlükler: "Türkçe ⇒ İngilizce" satırları, [dosya] bölümleri. "⇒ =" çevirme demektir; başında == olan satır karşılaştırmalara da uygulanır */
const fs = require('fs'), path = require('path'), oku = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'en', f), 'utf8').split('\n').filter(l => l && !l.startsWith('# '));
function sozluk() {
  const S = { '': new Map() }; for (const f of ['arayuz.txt', 'metin.txt']) { let b = ''; for (const l of oku(f)) { const h = /^\[(\w+)\]$/.exec(l); if (h) { b = h[1]; S[b] = S[b] || new Map(); continue; } const i = l.indexOf(' ⇒ '); if (i < 0) throw new Error(`${f}: ayraç yok: ${l}`); const a = l.slice(0, i), e = l.slice(i + 3); S[b].set(a, e === '=' ? a : e); } } return S;
}
const TRK = /[çğışöüÇĞİŞÖÜ]/, KALIP = () => oku('modeller.txt').map(l => l.split(' ⇒ ')).sort((a, b) => b[0].length - a[0].length);
const DOSYA = { ENGINE: ['engine.js', ['MODELLER', 'models.js', 'modeller2.js'], ['ENSTRUMAN', 'enstruman.js']], NETLIST: ['netlist.js'], LIBRARY: ['library.js'], YAPIM: ['yapim.js'], UI: ['ui.js', ['ACIKLAMA', 'aciklama.js'], ['GORUNUM', 'gorunum.js', 'amfiyuz.js', 'enstyuz.js'], ['EK', 'ui2.js'], ['KILAVUZ', 'kilavuz.js', 'surumler.js']] };
/* library.js'te yalnız açıklamalar çevrilir: adlar kayıtlara girer, ekranda SCH.ad ile çevrilir */

function ingilizce(r, KOD) {
  const S = sozluk(), kalip = KALIP(), eksik = [], kull = new Set();
  const cevir = f => { const b = f.replace('.js', ''), D = S[b] || new Map(), G = b === 'library' ? new Map() : S['']; return gez(r(f), (u, tur) => {
    if (tur === 'kars') { const k = D.get('==' + u); if (k) kull.add(b + '==' + u); return k ?? u; }
    if (D.has(u)) { kull.add(b + u); return D.get(u); } if (G.has(u)) { kull.add(u); return G.get(u); }
    if (b === 'models' || b === 'modeller2') { let o = ''; for (let i = 0; i < u.length;) { const q = kalip.find(([a]) => u.startsWith(a, i) && !/[\wçğıöşü]/i.test(i ? u[i - 1] : '') && !/[\wçğıöşü]/i.test(u[i + a.length] || '')); if (q) { o += q[1]; i += q[0].length; } else o += u[i++]; } if (TRK.test(o) || /\b(ve|ile|bas|orta|devre|ses)\b/i.test(o)) eksik.push(`[${b}] ${u}  (${o})`); return o === u || !/^[a-z]/.test(o) ? o : o[0].toUpperCase() + o.slice(1); }
    if (TRK.test(u) && b !== 'library' && !S.ad.has(u)) eksik.push(`[${b}] ${u}`); return u; }); };
  const kod = KOD.map(k => { const [ana, ...ek] = DOSYA[k]; let t = cevir(ana); for (const [y, ...fs_] of ek) t = t.replace(`/*${y}*/`, () => fs_.map(cevir).join('')); return t.replace(/^const (PE|SCH|LIB|YAPIM) = /m, 'var $1 = ').replace('const AD = {}/*AD*/', () => 'const AD = ' + JSON.stringify(Object.fromEntries(S.ad))); }).join('\n');
  for (const k of eksik) console.error('Çevrilmemiş: ' + k); for (const b in S) if (b !== 'ad' && b !== 'html') for (const a of S[b].keys()) if (!kull.has(b + a)) console.log(`Kullanılmayan çeviri [${b}] ${a}`);
  if (eksik.length) { console.error(`${eksik.length} yazının İngilizcesi yok; src/en/ içine ekle.`); process.exit(1); }
  return 'if (globalThis.EN) {\n' + kod + '\n}';
}
/* Sayfadaki sabit yazılar açılışta değiştirilir */
function sayfa(html) {
  const S = sozluk(), M = {}, eksik = []; birim(html.slice(html.indexOf('<body>') + 6, html.indexOf('<script id="eng">')).replace(/<script>[\s\S]*?<\/script>/g, '').replace(/<\/?(b|i)\b[^>]*>/g, '<hr>'), u => { const e = S.html.get(u) ?? S[''].get(u); if (e) M[u] = e; else if (TRK.test(u)) eksik.push(u); return u; });
  if (eksik.length) { console.error('Sayfada çevrilmemiş: ' + eksik.join(' | ')); process.exit(1); }
  return `if (EN) { const M = ${JSON.stringify(M)}, w = document.createTreeWalker(document.body, 5); for (let n; n = w.nextNode();) if (n.nodeType === 3) { const t = n.data.trim(); if (M[t] && n.parentNode.nodeName !== 'SCRIPT') n.data = n.data.replace(t, () => M[t]); } else for (const a of ['title', 'aria-label', 'placeholder']) { const v = n.getAttribute(a); if (M[v]) n.setAttribute(a, M[v]); } }`;
}
module.exports = { gez, birim, ingilizce, sayfa, sozluk };
