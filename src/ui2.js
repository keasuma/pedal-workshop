/* ================= Ses kartı ışığı ve ayarları ================= */
const N8 = window.pedalNative || null; let cards = [], cardLost = false, cardWas = null, watch = ''; try { watch = localStorage.getItem('pedal-kart') || ''; } catch (e) {}
/* Kart adı: "Mikrofon (2- Scarlett 2i2 USB) (1235:8210)" → "Scarlett 2i2 USB" */
const kartAdi = l => { const t = String(l || '').replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*$/i, ''), m = /^[^(]*\((.+)\)\s*$/.exec(t); return (m ? m[1] : t).replace(/^\d+- /, '').trim(); };
/* Kendiliğinden seçim: son kullanılan kart, sonra bilinen gitar kartları, sonra tanımadığımız kartlar. Dahili mikrofon, kamera, ekran ve sanal kartlar seçilmez */
/* Yaygın markalar: ad, karttaki ya da ASIO sürücüsündeki ad. İndirme bağlantısı eklenmez */
const MARKA = [
  ['iRig', /\birig|ik multimedia|\baxe i.?o|\btonex/i],
  ['Blackstar', /blackstar|\bid ?: ?core|\bid:x|\bht mk|\bamped \d|\bpolar (\d|go|audio)|\bbeam (mini|solo)|st\.? james/i],
  ['Focusrite', /focusrite|scarlett|clarett|vocaster|\bsaffire/i],
  ['Behringer', /\bum2\b|\bumc ?22\b|usb audio codec|guitar link/i],
  ['Behringer', /behringer|u-?phoria|\bumc/i],
  ['PreSonus', /presonus|audiobox|\bstudio (usb|\d\dc?\b|\d{3,4}c?\b)|\biostation|\brevelator/i],
  ['Steinberg', /steinberg|yamaha|\burx?\d|\bixo ?\d|\bag0\d|\bthr\d/i],
  ['MOTU', /\bmotu\b|\bm series\b/i],
  ['Audient', /audient|\bevo ?\d|\bid ?(4|14|22|24|44|48)\b/i],
  ['Native Instruments', /native instruments|komplete audio|traktor audio/i],
  ['M-Audio', /m-audio|m-?track|\bfast ?track|\bair 192/i],
  ['BOSS', /\bboss\b|katana|\bgt-?\d+|\bgx-?\d+|\bme-\d\d|\bwaza/i],
  ['Roland', /roland|\brubix|(quad|duo|octa|uno?|tri)-capture|\bbridge ?cast/i],
  ['Zoom', /\bzoom\b|\bu-(22|24|44)\b|\bams-(22|24|44)\b|\buac-\d/i],
  ['Line 6', /line ?6|helix|\bhx (stomp|effects|one)|\bpod\b|\bcatalyst|\bspider v/i],
  ['Universal Audio', /universal audio|\bvolt ?\d|\bvolt\b|\bapollo|\buad?\b/i],
  ['SSL', /\bssl\b|solid state logic/i],
  ['Arturia', /arturia|minifuse|audiofuse/i],
  ['TASCAM', /tascam|\bus-\d+x\d+|\bixz\b/i],
  ['RME', /\brme\b|fireface|babyface|madiface/i],
  ['Fender', /\bfender|mustang/i], ['', /rocksmith|\bnux\b|mooer|valeton|hotone|positive grid|\bspark\b|\bvox\b|alesis|mackie|onyx|lexicon|\besi\b|avid|mbox|antelope|apogee|neural|quad cortex|kemper|fractal|axe-?fx|headrush|sonicake|usb audio device/i]];
const GENEL = /^jack$|asio4all|flexasio|asio2wasapi|generic low latency/i, marka = t => MARKA.find(m => m[1].test(t || ''));
const GKART = { test: t => !!marka(t) };
const IKART = /realtek|high definition|intel|smart sound|smart mic|dizi|array|dahili|internal|built-?in|webcam|camera|kamera|hdmi|displayport|nvidia|\bamd\b|bluetooth|hands-?free|headset|airpods|buds|stereo (mix|kar)|karışım|virtual|sanal|vb-?audio|cable|voicemeeter|steam|nahimic|sonar|droidcam|obs|\bfake\b/i;
let sonKart = ''; try { sonKart = localStorage.getItem('pedal-kart-son') || ''; watch = kartAdi(watch); } catch (e) {}
const kartPuan = d => { const n = kartAdi(d.label); return !n ? 0 : n === sonKart ? 100 : GKART.test(d.label) ? 50 : IKART.test(d.label) ? 0 : 10; };
const oneri = () => { let k = null, p = 0; for (const d of cards) if (d.kind === 'audioinput') { const q = kartPuan(d); if (q > p) { p = q; k = d; } } return [k ? kartAdi(k.label) : '', p]; };
/* Aynı kartın birden çok girişi varsa loopback ve dijital olan en sona kalır */
const kartUcu = (h, k) => { const l = h.filter(d => d.kind === k); return (k === 'audioinput' && l.find(d => /secondary.*katana/i.test(d.label))) || l.find(d => !/secondary|loopback|s\/?pdif|dijital|digital/i.test(d.label)) || l[0]; };
const sonYaz = n => { sonKart = n; try { localStorage.setItem('pedal-kart-son', n); } catch (e) {} };
const kartSec = s => { if (!s.value) return; sonYaz(kartAdi(s.selectedOptions[0].text)); };
const markaDir = (t, ad) => marka(t)?.[0] === ad;
/* Blackstar kanal düzenleri (kullanım kılavuzlarından): amfiler aynı anda dört ses yollar, temiz gitar yalnız birinde. t = temiz gitarın kanalı, yoksa -1 */
const AMFI = ['amfi sesi, sol', 'amfi sesi, sağ', 'ön amfi', 'temiz gitar'], DUZEN = [
  [/\bid ?: ?core|\bht mk|\bamped \d/i, AMFI, 3], [/\bbeam (mini|solo)/i, ['amfi sesi, sol', 'amfi sesi, sağ', 'temiz gitar', 'mikrofon'], 2],
  [/st\.? james/i, ['amfi sesi, sol', 'amfi sesi, sağ', 'kabin mikrofonu 1', 'kabin mikrofonu 2'], -1], [/\bpolar (2|4|audio)/i, null, 0],
  [/katana/i, ['amfi sesi, sol', 'amfi sesi, sağ', 'temiz gitar', 'temiz gitar'], 2], [/\bpod go/i, ['işlenmiş, sol', 'işlenmiş, sağ', 'temiz gitar', 'temiz gitar'], 2],
  [/hx stomp/i, ['işlenmiş, sol', 'işlenmiş, sağ', '', '', 'temiz gitar', 'temiz gitar'], 4], [/helix/i, ['işlenmiş, sol', 'işlenmiş, sağ', '', '', '', '', 'temiz gitar', ''], 0]];
const duzen = () => { const v = $('sys').value, a = v || $('din').selectedOptions[0]?.text || cardName(), T = [a, ...(v && marka(v)?.[0] ? cards.map(d => d.label).filter(l => markaDir(l, marka(v)[0])) : [])]; for (const t of T) for (const d of DUZEN) if (d[0].test(t)) return d; return null; };
/* Katana Windows'ta iki ayrı uç olarak görünür: Primary işlenmiş, Secondary temiz gitar */
/* Dörtten az kanal görünüyorsa düzen bilinmiyor demektir */
const duzenN = n => n >= 4 ? duzen() : null, kartAnahtar = () => $('sys').value || cardName();
/* ASIO sürücüsü ile Windows'taki kart aynı mı: ortak ayırt edici sözcük */
const ayniKart = (a, b) => { if (GENEL.test(a) && b) return true; const m = marka(a); if (m?.[0] && marka(b)?.[0] === m[0]) return true; const w = t => t.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)?.filter(x => !/^(usb|audio|asio|wasapi|driver|device|series|the)$/.test(x)) || []; const B = w(b); return w(a).some(x => B.includes(x)); };
const cardName = () => { if (watch) return watch; const [n, p] = oneri(); return p >= 50 ? n : sonKart || n; }, cardHit = d => { const n = cardName(); return !!n && kartAdi(d.label) === n; };
function cardShow(l) {
  const eski = new Set(cards.map(d => kartAdi(d.label)));
  if (l) cards = l.filter(d => /audio(in|out)put/.test(d.kind) && d.deviceId !== 'default' && d.deviceId !== 'communications'); const known = cards.some(d => d.label), yeni = l && cardWas !== null && cards.find(d => d.kind === 'audioinput' && kartPuan(d) >= 10 && !eski.has(kartAdi(d.label)));
  if (yeni && !watch && !cards.some(cardHit)) sonYaz(kartAdi(yeni.label));
  const hit = cards.filter(cardHit), i = kartUcu(hit, 'audioinput'), sys = $('sys').value, as = sys && (A.ctx || hit.length || !ayniKart(sys, cardName())) ? sys : '';
  const live = !!A.ctx && src === 'mic' && (A.native ? true : stream?.getAudioTracks()[0]?.getSettings().deviceId === i?.deviceId), s = as ? A.ctx && A.native ? src === 'mic' ? 'on' : 'ready' : 'ready' : !known ? '' : !hit.length ? 'off' : live && i ? 'on' : 'ready';
  const t = { '': 'Ses kartı', off: 'Ses kartı bağlı değil', on: 'Ses kartı çalışıyor', ready: 'Ses kartı bağlı' }[s], h = { '': 'Kart adları, sesi bir kez başlatıp mikrofon izni verince görünür.', off: 'USB kablosunu tak. Takılıysa başka bir USB girişi dene ve "Yeniden tara" de.', on: 'Gitar bu karttan geliyor.', ready: as || !hit.length || i ? A.ctx ? 'Kart takılı ama şu an başka bir giriş ya da kaynak kullanılıyor.' : 'Kart takılı. Çalmak için sesi başlat.' : 'Yalnızca ses çıkışı görünüyor, gitar girişi görünmüyor.' }[s];
  $('card').dataset.s = $('cst').dataset.s = s; $('cst').dataset.kart = cardName(); $('card').querySelector('span').textContent = t; $('cst').querySelector('b').textContent = t; $('cst').querySelector('p').textContent = h; $('cuse').disabled = !i || !!$('sys').value; $('cgo').textContent = A.ctx ? 'Sesi durdur' : 'Sesi başlat';
  const w = [...new Set(cards.filter(d => d.kind === 'audioinput' && d.label).map(d => kartAdi(d.label)))]; if (watch && !w.includes(watch)) w.push(watch); $('watch').replaceChildren(new Option('Otomatik', ''), ...w.map(x => new Option(x, x))); $('watch').value = watch;
  $('cinfo').textContent = [$('stat').textContent, asioNot(), amfiNot()].filter(Boolean).join(' · ');
  if (l && known) { const now = !!i; if (cardWas !== null && now !== cardWas) { if (now) { asioBekle(); toast('Ses kartı takıldı.'); if (cardLost) { cardLost = false; if (!A.ctx) $('go').click(); } } else toast('Ses kartı çıkarıldı.'); } else if (yeni && now && !cardHit(yeni)) toast('Yeni bir ses kartı takıldı. Kullanmak için Ses kartı penceresinden seç.'); if (now && !sonKart) sonYaz(cardName()); cardWas = now; }
}
$('card').onclick = () => { cardShow(); $('cdlg').showModal(); devices(); };
$('cdlg').querySelector('[data-x]').onclick = () => $('cdlg').close(); $('cscan').onclick = async () => { await devices(); if (N8) await sysList(); toast('Ses kartları yeniden tarandı.'); }; $('cgo').onclick = () => $('go').click();
$('watch').onchange = e => { watch = e.target.value; try { localStorage.setItem('pedal-kart', watch); } catch (x) {} cardWas = null; cardShow(); };
$('cuse').onclick = async () => { const h = cards.filter(cardHit), i = kartUcu(h, 'audioinput'), o = kartUcu(h, 'audiooutput'); src = $('src').value = 'mic'; srcUi(); $('ig').oninput(); if (i) { $('din').value = i.deviceId; kartSec($('din')); } if (o) $('dout').value = o.deviceId; if (!A.ctx) $('go').click(); else { await A.ctx.setSinkId?.($('dout').value).catch(() => {}); await openSrc().catch(e => toast('Giriş açılamadı: ' + e.message)); cardShow(); } if (!o) toast('Bu kartın ses çıkışı görünmüyor; çıkış değiştirilmedi.'); };
for (const id of ['din', 'src', 'dout']) $(id).addEventListener('change', () => setTimeout(cardShow, 400));

/* ================= ASIO: yalnızca masaüstü programında ================= */
let asioDurum = null;
async function sysList() {
  if (!N8) return; const l = await N8.asioList().catch(() => ({ names: [] })), v = $('sys').value || (A.ctx ? '' : asioKayit()[0] || ''); asioDurum = l; $('sys').replaceChildren(new Option('Windows (standart)', ''), ...(l.names || []).map(n => new Option('ASIO: ' + n, n)), ...(l.ek || []).map(n => new Option(n.replace('WASAPI:', 'WASAPI özel mod:'), n))); $('lsys').hidden = false; if ([...(l.names || []), ...(l.ek || [])].includes(v)) $('sys').value = v;
  kanallar(); srcUi(); cardShow(); return l;
}
const asioKayit = () => { try { return JSON.parse(localStorage.getItem('pedal-asio')) || []; } catch (e) { return []; } };
/* Takılı kartın ASIO sürücüsü kurulu mu */
const surucusuz = () => { const n = cardName(), l = asioDurum; return cards.some(cardHit) && ![...(l.names || []), ...(l.kayit || [])].some(x => ayniKart(x, n)); };
/* ASIO listesi neden boş: sürücü yok, kart takılı değil ya da kart meşgul */
const ozel = () => /^WASAPI:/.test($('sys').value);
function asioNot() {
  const l = asioDurum; if (!N8) return ''; if (!l) return 'ASIO sürücüsü aranıyor…'; if (ozel()) return 'Özel mod: çalarken öteki programların sesi bu karttan çıkmaz.' + (A.native && A.ctx && $('buf').value === 'oto' ? ` Otomatik tampon: ${A.buf}` : ''); if ($('sys').value === 'JACK') return 'Tampon ve örnekleme hızı JACK\'ten gelir.'; if (!$('sys').value && !(l.names || []).some(x => ayniKart(x, cardName())) && (l.ek || []).some(x => x !== 'JACK' && ayniKart(x, cardName()))) return 'Daha az gecikme için Sürücü\'den WASAPI özel modu seç.'; if (l.err) return 'ASIO sürücüleri okunamadı: ' + ad(l.err); if ((l.names || []).length && ($('sys').value || !surucusuz())) return $('sys').value ? (A.native && A.ctx && $('buf').value === 'oto' ? `Otomatik tampon: ${A.buf}` : '') : 'Daha az gecikme için Sürücü\'den ASIO\'yu seç.';
  const k = (l.kayit || []).filter(n => !/asio4all|realtek/i.test(n)); return k.length ? 'ASIO sürücüsü kurulu ama kart şu an açılamıyor. Kartı çıkarıp tak, kartı kullanan öteki programları kapat, sonra "Yeniden tara" de.' : surucusuz() ? 'Ses kartının ASIO sürücüsü kurulu değil. Kartın kendi ASIO sürücüsü ya da ASIO4ALL kuruluysa gecikme çok azalır.' : 'Bu bilgisayarda ASIO sürücüsü bulunamadı.';
}
/* Kart sonradan takılınca sürücünün hazır olması birkaç saniye sürer */
let asioZ = 0; async function asioBekle() { const z = ++asioZ, once = (asioDurum?.names || []).length; for (const t of [800, 2500, 6000]) { await new Promise(r => setTimeout(r, t)); if (z !== asioZ || A.native) return; const l = await sysList(); if ((l?.names || []).length > once) { toast($('sys').value ? 'ASIO sürücüsü hazır ve seçildi.' : A.ctx ? 'ASIO sürücüsü hazır. Daha az gecikme için Ses kartı penceresinden seç.' : 'ASIO sürücüsü hazır.'); return; } } }
/* Otomatik tampon 64 ile başlar; ses takılırsa büyür ve büyüyen değer o kart için hatırlanır */
const otoOku = () => { try { return JSON.parse(localStorage.getItem('pedal-asio-oto')) || {}; } catch (e) { return {}; } }, otoTampon = () => otoOku()[$('sys').value] || 64;
const otoYaz = n => { const o = otoOku(); if (n) o[$('sys').value] = n; else delete o[$('sys').value]; try { localStorage.setItem('pedal-asio-oto', JSON.stringify(o)); } catch (e) {} };
/* Kanallar ve hızlar seçilen karta göre: 0, 1, 2 = ilk iki giriş ve stereo; kN = tek giriş, sN = N'den başlayan stereo çift */
let ses = {}; try { ses = JSON.parse(localStorage.getItem('pedal-ses')) || {}; } catch (e) {}
const kanal = () => { const v = $('chn').value || '0'; return /^\d$/.test(v) ? { ic: 0, mode: +v } : v[0] === 'k' ? { ic: v.slice(1) & ~1, mode: v.slice(1) & 1 } : { ic: +v.slice(1), mode: 2 }; };
const kanalSec = () => { const v = $('chn').value, n = asioDurum?.kart?.[$('sys').value]?.ni ?? micN; if (duzenN(n)) { ses.ch = { ...ses.ch, [kartAnahtar()]: v }; try { localStorage.setItem('pedal-ses', JSON.stringify(ses)); } catch (e) {} } else chnW = v; };
/* Amfiyle çalarken ne duyulacağını anlatan not */
function amfiNot() {
  const D = duzen(), n = asioDurum?.kart?.[$('sys').value]?.ni ?? micN; if (!D || /polar/i.test(D[0].source)) return '';
  if (/helix/i.test(D[0].source)) return n >= 7 ? 'Cihazın kendi tonu üst üste binmesin diye 7. girişi seç; cihazın ayarlarında USB 7 kaynağı Guitar olmalı.' : '';
  const kendi = markaDir(kartAnahtar(), 'Blackstar'); if (!kendi && (n < 4 || /pod|hx/i.test(D[0].source))) return '';
  if (D[2] < 0) return 'Bu amfi yalnız işlenmiş ses yollar. Amfide temiz kanalı seç, programda kabin kullanma.';
  if (n < 4) return A.ctx || $('sys').value ? 'Amfinin temiz gitar kanalı görünmüyor. Amfinin USB ses sürücüsü kuruluysa Sürücü kutusundan ASIO\'yu seç.' : '';
  return 'Amfi kendi sesini de çalar; üst üste binmemesi için amfide temiz bir ses seç.';
}
const hizSec = () => +$('hz').value || (duzen() && markaDir(kartAnahtar(), 'Blackstar') && (!$('sys').value || asioDurum?.kart?.[$('sys').value]?.fs?.includes(48000)) ? 48000 : 0);
function kanallar() {
  const k = asioDurum?.kart?.[$('sys').value], ni = Math.min(64, k ? k.ni : Math.max(2, micN)), no = Math.min(64, k ? k.no : 2), D = duzenN(ni), ek = i => { const t = D && (D[1] ? D[1][i] : i >= ni - 2 ? 'bilgisayar sesi' : ''); return t ? ', ' + t : ''; }, O = [], C = [];
  if (ni === 1) O.push(['Tek giriş', '0']); else if (ni === 2) O.push(['Sol / 1', '0'], ['Sağ / 2', '1'], ['Stereo', '2']);
  else { for (let i = 0; i < ni; i++) O.push([`Giriş ${i + 1}` + ek(i), i < 2 ? String(i) : 'k' + i]); for (let i = 0; i + 1 < ni; i += 2) O.push([`Stereo ${i + 1} + ${i + 2}`, i ? 's' + i : '2']); }
  $('chn').replaceChildren(...O.map(([a, v]) => new Option(a, v))); const cv = D ? ses.ch?.[kartAnahtar()] ?? (D[2] > 1 ? 'k' + D[2] : '0') : chnW; $('chn').value = O.some(o => o[1] === cv) ? cv : '0';
  for (let i = 0; i < Math.max(1, no - 1); i += 2) C.push([no > 1 ? `${i + 1} + ${i + 2}` : '1', i]); $('och').replaceChildren(...C.map(([a, v]) => new Option(a, v))); $('och').value = C.some(c => c[1] === +ses.och) ? ses.och : 0; $('loch').hidden = no < 3;
  const F = k?.fs?.length ? k.fs.filter(f => f >= 44100 && f <= 96000) : [44100, 48000, 88200, 96000]; $('hz').replaceChildren(new Option('Otomatik', ''), ...F.map(f => new Option(`${String(f / 1000).replace('.', DIL === 'en' ? '.' : ',')} kHz`, f))); $('hz').value = F.includes(+ses.hz) ? ses.hz : '';
}
$('hz').onchange = $('och').onchange = e => { ses[e.target.id] = +e.target.value || 0; try { localStorage.setItem('pedal-ses', JSON.stringify(ses)); } catch (x) {} yenidenAc(); };
kanallar();
async function bootNative() {
  N8.onMsg(m => { if (m.t === 'dead') { if (A.native && A.ctx) { stopAll(); toast('Ses sürücüsü durdu' + (m.m ? ': ' + ad(m.m) : '.')); } } else if (m.t === 'tampon') { if (A.native && A.ctx) { A.ctx.baseLatency = m.lat / A.ctx.sampleRate; A.buf = m.n; otoYaz(m.n); stat(); toast(`Ses takıldığı için tampon ${m.n} yapıldı.`); } } else if (A.native) onMsg(m); });
  const r = await N8.asioStart({ name: $('sys').value, buf: +$('buf').value || otoTampon(), oto: $('buf').value === 'oto', hz: hizSec(), ic: A.ic = kanal().ic, oc: +$('och').value }); if (r.err) { A.native = ''; throw new Error('Ses sürücüsü açılamadı (' + ad(r.err) + ($('sys').value === 'JACK' ? ').' : '). Kart takılı mı, başka program kullanıyor mu?')); }
  A.buf = r.buf; A.ctx = { sampleRate: r.fs, baseLatency: r.lat / r.fs, outputLatency: 0, resume: async () => {}, close: () => N8.asioStop(), createBuffer: (c, n) => { const d = new Float32Array(n); return { getChannelData: () => d }; } };
  A.fallback = false; A.post = m => N8.post(m); for (const k in sent) delete sent[k]; sendSet(); sync(); sendTempo(1);
}
async function srcNative() {
  let d = null; if (src === 'riff') d = riff(A.ctx).getChannelData(0); else if (src === 'file') { if (!file) { $('af').click(); return; } const fs = A.ctx.sampleRate, o = new OfflineAudioContext(1, Math.ceil(file.duration * fs), fs), q = o.createBufferSource(); q.buffer = file; q.connect(o.destination); q.start(); d = (await o.startRendering()).getChannelData(0); }
  A.post({ t: 'src', d });
}
if (N8) {
  navigator.mediaDevices?.addEventListener?.('devicechange', () => { if (!(asioDurum?.names || []).length) asioBekle(); });
  $('cwin').hidden = $('lmode').hidden = false; $('cwin').onclick = () => N8.soundSettings(); N8.getMode().then(m => $('wmode').value = m); $('wmode').onchange = e => N8.setMode(e.target.value);
  { const [n, b, y] = asioKayit(); if (b && (y || b !== '128')) $('buf').value = b; } /* 1.15.0'dan önce varsayılan 128 idi, artık Otomatik */
  $('lsys').hidden = false; sysList().then(l => { if (!(l?.names || []).length && (l?.kayit || []).length) asioBekle(); });
}
$('sys').onchange = $('buf').onchange = async e => { if (e && e.target.id === 'buf') otoYaz(0); try { localStorage.setItem('pedal-asio', JSON.stringify([$('sys').value, $('buf').value, 1])); } catch (e) {} kanallar(); srcUi(); yenidenAc(); cardShow(); };

/* ================= A/B ================= */
function slot(to) {
  const p = cur(); if (!p || (p.ab?.cur || 'A') === to) return; const first = !p.ab; if (first) p.ab = { cur: 'A', alt: cp(part(p)) };
  const now = part(p), a = p.ab.alt; Object.assign(p, a); p.ab = { cur: to, alt: now }; swapped(); if (first) toast('B, A\'nın kopyası olarak açıldı. Değiştir, sonra T ile aralarında geç.');
}
function swapped() { const p = cur(); if (p.kind === 'circuit') { const ids = new Set(p.sch.parts.map(q => q.id)); pick = new Set([...pick].filter(i => ids.has(i))); wireSel.clear(); if (probe && !isNode(p.sch, ...probe)) probe = null; } shown = null; tool = null; hear = null; commit(); board(); pal(); mid(); side(); sync(); later(); }
function tryB(id, m) { const p = cur(), base = cp(p.ab && p.ab.cur === 'B' ? p.ab.alt : part(p)); const b = cp(base), q = b.sch.parts.find(q => q.id === id); if (!q) return; const old = q.m; q.m = m; Object.assign(p, b); p.ab = { cur: 'B', alt: base }; swapped(); toast(`A: ${ad(old)}, B: ${ad(m)}. T ile aralarında geç.`); }
/* Sentetik gitar tınısıyla iki sürümün ortalama seviyesini ölçer */
function loud(v, kind) {
  const f = fxOf({ id: 'x', kind, ...v }).fx; if (!f) return 0; const fs = 48000, e = new PE.Engine(fs); e.outG = 0.1; e.chain([{ id: 'x', rev: 1, on: true, trim: 0, fx: f }]); const i = new Float32Array(128), L = new Float32Array(128), R = new Float32Array(128); let s = 0, n = 0;
  for (let b = 0; b < 420; b++) { for (let k = 0; k < 128; k++) { const t = (b * 128 + k) / fs, u = t % 0.28, g = [110, 165, 220, 330][(t / 0.28 | 0) % 4]; let y = 0; for (let h = 1; h < 7; h++) y += Math.sin(2 * Math.PI * g * h * t) / h; i[k] = y * 0.13 * Math.exp(-u * 5); } e.run(i, i, L, R, 128); if (b > 80) for (let k = 0; k < 128; k++) { s += L[k] * L[k]; n++; } }
  nets.delete('x'); return Math.sqrt(s / n);
}
function matchAB() {
  const p = cur(); if (!p?.ab) return; const me = part(p), isB = p.ab.cur === 'B', a = isB ? p.ab.alt : me, b = isB ? me : p.ab.alt, x = loud(a, p.kind) * PE.db(a.trim), y = loud(b, p.kind); if (!(x > 1e-7 && y > 1e-7)) return toast('Sürümlerden biri ses vermiyor, seviye eşitlenemedi.');
  const t = clamp(Math.round(20 * Math.log10(x / y) * 2) / 2, -40, 24); if (isB) p.trim = t; else p.ab.alt.trim = t; commit(); side(); sync(); toast(`B'nin çıkış seviyesi ${t.toFixed(1).replace('-', '−')} dB yapıldı; ikisi artık aynı gürlükte.`);
}

/* ================= Parça toleransı ================= */
const TF = FQ.filter((_, i) => i % 3 === 0); let band = null, hear = null, tolN = 0, tolS = 0; const tol = { on: false, r: 5, c: 10, p: 20, s: 30 };
const tolHtml = p => !tol.on ? '' : `<div class="tol"><h3>Tolerans</h3><div class="tg">${[['r', 'Dirençler', [1, 2, 5, 10]], ['c', 'Kapasitörler', [1, 5, 10, 20]], ['p', 'Potlar', [0, 10, 20]], ['s', 'Transistör kazancı', [0, 30, 50]]].map(([k, n, l]) => `<label class="f"><span>${n}</span><select data-tol="${k}">${l.map(v => `<option value="${v}" ${v === tol[k] ? 'selected' : ''}>±%${v}</option>`).join('')}</select></label>`).join('')}</div><p class="note" id="tolt">Hesaplanıyor…</p><div class="row"><button id="tolh">${hear?.id === p.id ? 'Başka örnek dinle' : 'Rastgele bir örneği dinle'}</button>${hear?.id === p.id ? '<button id="tolx">Tam değerlere dön</button>' : ''}</div></div>`;
function tolBind(p) {
  if (!tol.on || p.kind !== 'circuit') return; $('side').querySelectorAll('[data-tol]').forEach(e => e.onchange = () => { tol[e.dataset.tol] = +e.value; sync(); later(); });
  $('tolh').onclick = () => { hear = { id: p.id, seed: 1 + (Math.random() * 1e6 | 0) }; sync(); side(); tolText(); if (!A.ctx) toast('Duymak için sesi başlat.'); }; if ($('tolx')) $('tolx').onclick = () => { hear = null; sync(); side(); tolText(); };
}
function tolText() { if (!$('tolt') || !band) return; if (band.n < 40) { $('tolt').textContent = `Hesaplanıyor… ${band.n}/40`; return; } let k = 0, m = 0; band.hi.forEach((v, i) => { const d = Math.max(v - band.ref[i], band.ref[i] - band.lo[i]); if (d > m && band.ref[i] > Math.max(...band.ref) - 30) { m = d; k = i; } }); $('tolt').textContent = `40 rastgele yapımda en büyük fark ${m.toFixed(1)} dB (${TF[k] < 1000 ? Math.round(TF[k]) + ' Hz' : (TF[k] / 1000).toFixed(1) + ' kHz'}). ${m < 1.5 ? 'Kulakla zor duyulur.' : m < 4 ? 'Ton biraz değişir.' : 'Belirgin fark; bu devrede daha düşük toleranslı parça seç.'} ${band.bad ? `${band.bad} örnek çalışma noktası bulamadı.` : ''}`; }
function tolRun() {
  const id = ++tolN, p = cur(); band = null; if (!tol.on || p?.kind !== 'circuit') return; const n = netOf(p); if (!n.ok) return; let i = 0; const fs = 48000 * p.os;
  const step = () => { if (id !== tolN) return; const t = performance.now(); try { if (!band) { const r = new PE.Circuit(n.net, fs).ac(TF); band = { ref: r, lo: r.slice(), hi: r.slice(), n: 0, bad: 0 }; } while (i < 40 && performance.now() - t < 12) { const c = new PE.Circuit(PE.vary(n.net, tol, PE.rng(++i)), fs); band.n++; if (!c.dcOk) { band.bad++; continue; } c.ac(TF).forEach((v, k) => { if (v < band.lo[k]) band.lo[k] = v; if (v > band.hi[k]) band.hi[k] = v; }); } } catch (e) { return; } tolText(); if (i < 40) setTimeout(step, 8); else draw(); }; setTimeout(step, 30);
}

/* ================= Kabin IR dosyaları ================= */
const irOpt = (k, none) => `<option value="">${none}</option>` + Object.entries(IRS).sort((a, b) => a[1].n.localeCompare(b[1].n, DIL)).map(([i, q]) => `<option value="${i}" ${i === k ? 'selected' : ''}>${esc(q.n)}${q.r ? ' (stereo)' : ''}</option>`).join('');
const irHtml = b => `<div class="irs">${[['irk', 'A mikrofonu', 'Dosya seçilmedi (hazır 4x12 çalar)'], ['irk2', 'B mikrofonu', 'Yok']].map(([k, n, z]) => `<label class="f"><span>${n}</span><select data-irk="${k}">${irOpt(b[k], z)}</select></label>`).join('')}<button data-ir>WAV dosyası yükle</button>${b.irk ? '<button data-irdel>A dosyasını listeden sil</button>' : ''}<p class="note">Dosyaları pencereye sürükleyip de bırakabilirsin. İlk 170 ms kullanılır; stereo dosya desteklenir. İkisini de seçersen "A / B mikrofon" ile karıştırırsın.</p></div>`;
function irBind(e, b) {
  e.querySelectorAll('[data-irk]').forEach(x => x.onchange = () => { if (x.value) b[x.dataset.irk] = x.value; else delete b[x.dataset.irk]; digEd(); });
  const u = e.querySelector('[data-ir]'); if (u) u.onclick = () => { $('irf').onchange = x => { const f = [...x.target.files]; x.target.value = ''; irFiles(f, b); }; $('irf').click(); };
  const d = e.querySelector('[data-irdel]'); if (d) d.onclick = () => { const k = b.irk, used = Object.keys(irsOf(rig.chain.filter(p => !p.blocks?.includes(b)))).includes(k); delete b.irk; if (!used) { delete IRS[k]; irSave(); } digEd(); toast(used ? 'Başka bir pedal kullandığı için dosya listede kaldı.' : 'IR dosyası listeden silindi.'); };
}
async function irLoad(f) {
  const c = new OfflineAudioContext(1, 1, 48000), a = await c.decodeAudioData(await f.arrayBuffer()), ch = [0, 1].slice(0, a.numberOfChannels).map(i => a.getChannelData(i)); let m = 0; for (const x of ch) for (const v of x) m = Math.max(m, Math.abs(v)); if (!(m > 0)) throw new Error('boş');
  let s = ch[0].length; for (const x of ch) { const i = x.findIndex(v => Math.abs(v) > m * 0.02); if (i >= 0) s = Math.min(s, i); } s = Math.max(0, s - 8); const cut = x => { const y = x.slice(s, s + 8192); if (x.length > s + 8192) for (let i = 0; i < 400; i++) y[y.length - 1 - i] *= i / 400; return f2b(y); };
  return irAdd({ n: f.name.replace(/\.\w+$/, ''), l: cut(ch[0]), ...(ch[1] ? { r: cut(ch[1]) } : {}) });
}
async function irFiles(files, b) {
  const keys = []; for (const f of files) try { keys.push(await irLoad(f)); } catch (e) { toast(`"${f.name}" IR olarak okunamadı.`); } if (!keys.length) return; if (!irSave()) toast('Saklama alanı doldu; bu dosyalar program kapanınca kaybolur. Kullanmadığın IR\'leri listeden sil.');
  let p = cur(); if (!b) { b = p?.blocks?.find(b => b.type === 'cab'); if (!b) { p = LIB.digital(DN['Cabinet IR']); b = p.blocks[0]; b.irk = keys[0]; if (keys[1]) b.irk2 = keys[1]; add(p); return toast('Cabinet IR pedalı eklendi.'); } b.o.type = 3; }
  if (!b.irk || !keys[1]) b.irk = keys[0]; else b.irk = keys[0]; if (keys[1]) b.irk2 = keys[1]; digEd(); toast(keys.length > 1 ? `${keys.length} IR yüklendi, ilk ikisi seçildi.` : 'IR yüklendi.');
}
addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
addEventListener('drop', async e => { const f = [...(e.dataTransfer?.files || [])]; if (!f.length) return; e.preventDefault(); const j = f.find(x => /\.json$/i.test(x.name)); if (j) return openFile(j); irFiles(f.filter(x => /\.(wav|flac|aiff?|mp3|ogg)$/i.test(x.name))); });

/* ================= Çıkışlar: 1 ile 3 arası (paralel yol) ================= */
const pdb = v => v <= -60 ? 'kapalı' : `${v > 0 ? '+' : ''}${(+v).toFixed(1)} dB`.replace('-', '−'), ppan = v => Math.abs(v) < .03 ? 'orta' : `${v < 0 ? 'sol' : 'sağ'} %${Math.round(Math.abs(v) * 100)}`;
const oto = () => ['a', 'b', 'c'].slice(0, rig.par.n), tek = g => !rig.par['m' + g] && oto().every(o => o === g || rig.par['m' + o]);
function cikis(n) { // çıkış sayısını değiştir; kalkan çıkışın pedalları silinmez, öncekine kapalı olarak geçer
  const P = rig.par, e = P.n, B = $('board'), x = $('cku').getBoundingClientRect().left; n = clamp(n, 1, 3); if (n === e) return; let t = '';
  if (n > e) { if (e < 2) { rig.chain.forEach(p => p.ln = 1); P.ma = P.mb = false; } P['m' + 'abc'[n - 1]] = false; t = n === 2 ? 'Pedalların 1. çıkışta. 2. çıkıştan temiz gitar geçiyor; oraya piyano ya da başka pedal ekle.' : '3. çıkış eklendi, ondan temiz gitar geçiyor.'; }
  else { const q = rig.chain.filter(p => p.ln === CIK[e - 1]); q.forEach(p => { p.on = false; p.ln = CIK[n - 1]; }); if (n < 2) rig.chain.forEach(p => p.ln = 0); if (q.length) t = `${e}. çıkıştaki ${q.length} pedal kapatılıp ${n}. çıkışın sonuna taşındı. Geri al ile dönebilirsin.`; }
  P.n = n; P.on = n > 1; if (oto().every(o => P['m' + o])) oto().forEach(o => P['m' + o] = false); commit(); board(); mid(); sync(); B.scrollLeft += $('cku').getBoundingClientRect().left - x; if (t) toast(t);
}
function parBind() {
  const P = rig.par, up = () => A.post({ t: 'set', v: { par: P } }); $('ckd').onclick = () => { cikis(P.n - 1); ($('ckd').disabled ? $('cku') : $('ckd')).focus({ preventScroll: true }); }; $('cku').onclick = () => { cikis(P.n + 1); ($('cku').disabled ? $('ckd') : $('cku')).focus({ preventScroll: true }); }; if ($('addq')) $('addq').onclick = () => library(0);
  $('board').querySelectorAll('[data-pr]').forEach(e => { const k = e.dataset.pr, f = () => { P[k] = e.type === 'checkbox' ? e.checked : +e.value; const o = e.parentElement.querySelector('output'); if (o) o.textContent = k[0] === 'p' ? ppan(P[k]) : pdb(P[k]); up(); commit('par' + k); }; e.oninput = f; e.ondblclick = () => { if (e.type === 'range') { e.value = 0; f(); } }; });
  const sus = () => { $('board').querySelectorAll('[data-ms]').forEach(b => { const m = !!P['m' + b.dataset.ms]; b.setAttribute('aria-pressed', m); b.closest('.mxo').classList.toggle('sus', m); }); $('board').querySelectorAll('[data-sl]').forEach(b => b.setAttribute('aria-pressed', tek(b.dataset.sl))); up(); commit(); };
  $('board').querySelectorAll('[data-ms]').forEach(b => b.onclick = () => { P['m' + b.dataset.ms] = !P['m' + b.dataset.ms]; sus(); });
  $('board').querySelectorAll('[data-sl]').forEach(b => b.onclick = () => { const g = b.dataset.sl, on = tek(g); oto().forEach(o => P['m' + o] = !on && o !== g); sus(); });
  $('board').querySelectorAll('.lane,.adds[data-ln]').forEach(l => { const n = +l.dataset.ln; l.ondragover = e => e.preventDefault(); l.ondrop = e => { if (e.dataTransfer.files.length) return; e.preventDefault(); const q = rig.chain.find(p => p.id === e.dataTransfer.getData('text/plain')); if (!q) return; rig.chain = rig.chain.filter(p => p !== q); q.ln = n; rig.chain.push(q); commit(); board(); mid(); sync(); }; const y = l.querySelector('.addl'); if (y) y.onclick = () => { if (n !== 1 && !rig.chain.some(p => p.ln === n)) libCat = 'Enstrüman'; library(n); }; });
}

/* ================= Looper ve metronom ================= */
const tm = { bpm: 100, beats: 4, mlv: .5, al: false, pre: false, llv: 1, open: false }; try { const q = JSON.parse(localStorage.getItem('pedal-tempo')); for (const k in tm) if (typeof q[k] === typeof tm[k]) tm[k] = q[k]; } catch (e) {}
let mOn = false, lSt = 0, taps = [];
function sendTempo(boot) {
  A.post({ t: 'metro', v: { on: mOn, bpm: tm.bpm, beats: tm.beats, lv: tm.mlv } }); if (tm.open || lSt) { if (boot) { lSt = 0; A.post({ t: 'loop', c: 'alloc', sec: 60 }); } A.post({ t: 'loop', c: '', v: { lv: tm.llv, pre: tm.pre, align: tm.al } }); }
}
const tmSave = () => { try { localStorage.setItem('pedal-tempo', JSON.stringify(tm)); } catch (e) {} sendTempo(); };
function stripUi() { $('strip').hidden = !tm.open; $('loopb').setAttribute('aria-pressed', tm.open); $('bpm').value = tm.bpm; $('beats').value = tm.beats; $('mlv').value = tm.mlv; $('lal').checked = tm.al; $('lpre').value = +tm.pre; $('llv').value = tm.llv; dots(-1); }
function dots(b) { $('dots').innerHTML = Array.from({ length: tm.beats }, (_, i) => `<i class="${i === b ? 'on' : ''}"></i>`).join(''); }
function lcmd(c) { if (!A.ctx) return toast('Looper için önce sesi başlat.'); if (!tm.open) { tm.open = true; stripUi(); tmSave(); A.post({ t: 'loop', c: 'alloc', sec: 60 }); sendTempo(); } A.post({ t: 'loop', c }); }
let lastB = -2; function stripShow(m) {
  if (m.bt !== lastB) { lastB = m.bt; dots(m.bt); } if (!m.lp) { if (!A.ctx) lSt = 0; $('ltxt').textContent = 'Boş'; $('lbar').style.width = 0; $('lmain').textContent = 'Kayda başla'; $('lmain').classList.remove('rec'); return; } const [s, pos, len, un, max] = m.lp; lSt = s; const f = x => x.toFixed(1);
  $('lmain').textContent = ['Kayda başla', 'Ölçü bekleniyor…', 'Döngüyü kapat', 'Üstüne kaydet', 'Kaydı bitir', 'Çal'][s]; $('lmain').classList.toggle('rec', s === 2 || s === 4 || s === 1); $('ltxt').textContent = s === 0 ? 'Boş' : s === 1 ? 'Bekliyor' : s === 2 ? `Kayıt ${f(len)} / ${f(max)} sn` : `${s === 5 ? 'Durdu' : s === 4 ? 'Üstüne kayıt' : 'Çalıyor'} ${f(pos)} / ${f(len)} sn`; $('lbar').style.width = (s === 2 ? len / max : len ? pos / len : 0) * 100 + '%';
  $('lundo').textContent = un === 2 ? 'Yinele' : 'Geri al'; $('lundo').disabled = !un || s < 3; $('lstop').disabled = s === 0 || s === 5; $('lclear').disabled = s === 0;
}
$('loopb').onclick = () => { tm.open = !tm.open; if (!tm.open && A.ctx && lSt > 1) lcmd('stop'); if (!tm.open && mOn) $('mon').click(); stripUi(); tmSave(); if (tm.open) { A.post({ t: 'loop', c: 'alloc', sec: 60 }); sendTempo(); } };
for (const c of ['main', 'stop', 'undo', 'clear']) $('l' + c).onclick = () => lcmd(c);
$('mon').onclick = () => { if (!A.ctx) return toast('Metronom için önce sesi başlat.'); mOn = !mOn; $('mon').setAttribute('aria-pressed', mOn); $('mon').textContent = mOn ? `Kapat${''}` : 'Aç'; if (mOn && !tm.open) { tm.open = true; stripUi(); A.post({ t: 'loop', c: 'alloc', sec: 60 }); } sendTempo(); };
$('bpm').onchange = e => { tm.bpm = clamp(Math.round(+e.target.value) || 100, 30, 300); e.target.value = tm.bpm; tmSave(); }; $('beats').onchange = e => { tm.beats = +e.target.value; dots(-1); tmSave(); }; $('mlv').oninput = e => { tm.mlv = +e.target.value; tmSave(); }; $('llv').oninput = e => { tm.llv = +e.target.value; tmSave(); }; $('lal').onchange = e => { tm.al = e.target.checked; tmSave(); };
$('lpre').onchange = e => { if (lSt > 1) { e.target.value = +tm.pre; return toast('Yeri değiştirmeden önce döngüyü sil.'); } tm.pre = e.target.value === '1'; tmSave(); };
$('tap').onclick = () => { const n = performance.now(); if (taps.length && n - taps[taps.length - 1] > 2200) taps = []; taps.push(n); if (taps.length > 6) taps.shift(); if (taps.length > 1) { tm.bpm = clamp(Math.round(60000 * (taps.length - 1) / (n - taps[0])), 30, 300); $('bpm').value = tm.bpm; tmSave(); } };
stripUi(); stripShow({ lp: null, bt: -1 });

/* ================= MIDI ve klavye ile denetim ================= */
let midi = null, learn = null, mq = new Map(), mraf = 0, mlast = {};
const mname = m => m.s === 'key' ? `Klavye ${m.n}` : `${{ cc: 'CC', note: 'Nota', pc: 'Program' }[m.s]} ${m.n}, kanal ${m.ch + 1}`;
const FN8 = { 'l:main': 'Looper: kayıt / çal', 'l:stop': 'Looper: durdur', 'l:undo': 'Looper: geri al', 'l:clear': 'Looper: sil', 'm:on': 'Metronom', 'm:tap': 'Tempo vur' };
function tinfo(t) { if (FN8[t]) return { n: FN8[t] }; const [k, id, ...r] = t.split(':'), p = rig.chain.find(p => p.id === id); if (!p) return null; if (k === 'f') return { n: `${p.name}: aç/kapat`, p, foot: 1 }; if (k === 'x') return { n: `${p.name}: A/B` , p }; const c = [...ctls(p), ...kabCtl(p)].find(c => c.k === r.join(':')); return c ? { n: `${p.name}: ${c.n}`, p, c, knob: !c.sw } : null; }
function fire(m, v) { // v: 0..1
  const i = tinfo(m.t), id = m.s + m.ch + '/' + m.n + m.t, up = v >= .5 && !(mlast[id] >= .5); mlast[id] = m.s === 'pc' ? 0 : v; if (!i) return;
  if (i.knob) { if (m.s === 'cc') { mq.set(m, v); if (!mraf) mraf = requestAnimationFrame(() => { mraf = 0; for (const [m, v] of mq) { const i = tinfo(m.t); if (i?.knob) turn(i.p, i.c, m.lo + (m.hi - m.lo) * v); } mq.clear(); }); } else if (up) turn(i.p, i.c, Math.abs(i.c.get() - m.hi) < .01 ? m.lo : m.hi); return; }
  const on = m.md === 'izle' ? v >= .5 : null; if (on === null && !up) return;
  if (i.foot) { const s = on ?? !i.p.on; if (s !== i.p.on) { i.p.on = s; commit(); sync(); board(); } } else if (i.c) turn(i.p, i.c, (on ?? !(i.c.get() > .5)) ? 1 : 0); else if (i.p) { if (sel !== i.p.id) choose(i.p.id); slot(i.p.ab?.cur === 'B' ? 'A' : 'B'); } else if (up) document.querySelector(`[data-mt="${m.t}"]`).click();
}
function hearCtl(s, ch, n, v) {
  if (learn) { if (!learn.t || v < .5 && s !== 'cc') return; const i = tinfo(learn.t); rig.midi = rig.midi.filter(m => !(m.t === learn.t || (m.s === s && m.ch === ch && m.n === n && !i?.knob && !tinfo(m.t)?.knob))); rig.midi.push({ s, ch, n, t: learn.t, lo: 0, hi: 1, md: 'bas' }); mlast[s + ch + '/' + n + learn.t] = s === 'key' || s === 'pc' ? 0 : 1; commit(); toast(`${mname({ s, ch, n })} artık "${i?.n}" için çalışıyor.`); learn.t = null; learnUi(); return; }
  for (const m of rig.midi) if (m.s === s && m.ch === ch && m.n === n) fire(m, v);
}
function onMidi(e) { const [a, b, c] = e.data, t = a >> 4, ch = a & 15; if (t === 11 && b < 120) hearCtl('cc', ch, b, c / 127); else if (t === 9) hearCtl('note', ch, b, c ? 1 : 0); else if (t === 8) hearCtl('note', ch, b, 0); else if (t === 12) hearCtl('pc', ch, b, 1); }
const midiBind = () => { if (midi) for (const i of midi.inputs.values()) i.onmidimessage = onMidi; };
async function midiOpen(quiet) { if (midi) return true; if (!navigator.requestMIDIAccess) return false; try { midi = await navigator.requestMIDIAccess(); midi.onstatechange = () => { midiBind(); if ($('midil')) midiDlg(); }; midiBind(); return true; } catch (e) { if (!quiet) toast('MIDI izni verilmedi.'); return false; } }
if (location.protocol === 'app:' || rig.midi?.some(m => m.s !== 'key')) midiOpen(true);
function learnUi() {
  document.body.classList.toggle('learn', !!learn); $('midib').setAttribute('aria-pressed', !!learn); let b = $('lbox'); if (!learn) return b?.remove(); if (!b) { b = document.createElement('div'); b.id = 'lbox'; b.setAttribute('role', 'status'); document.body.append(b); }
  b.innerHTML = `<span>${learn.t ? `<b>${esc(tinfo(learn.t)?.n || '')}</b> seçildi. Şimdi ayak pedalını oynat, düğmesine bas ya da klavyede bir tuşa bas.` : 'Eşlemek istediğin pedal düğmesine, ayak anahtarına ya da looper düğmesine tıkla.'}</span><button>Bitir</button>`; b.querySelector('button').onclick = () => { learn = null; learnUi(); midiDlg(); };
  document.querySelectorAll('.mtsel').forEach(e => e.classList.remove('mtsel')); if (learn.t) mtEl(learn.t)?.classList.add('mtsel');
}
const mtEl = t => { if (t[0] !== 'p') return document.querySelector(`[data-mt="${t}"]`); const [, id, ...r] = t.split(':'); return $('board').querySelector(`[data-id="${id}"] [data-k="${CSS.escape(r.join(':'))}"]`); };
for (const ev of ['pointerdown', 'click', 'dblclick']) document.addEventListener(ev, e => { if (!learn || e.target.closest('#lbox')) return; const k = e.target.closest('.ped [data-k]'), m = e.target.closest('[data-mt]'), t = k ? `p:${k.closest('.ped').dataset.id}:${k.dataset.k}` : m?.dataset.mt; if (!t) return; e.preventDefault(); e.stopPropagation(); if (ev === 'pointerdown') { learn.t = t; learnUi(); } }, true);
addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; if (learn) { if (e.key === 'Escape') { learn = null; learnUi(); } else if (learn.t && !['Tab', 'Shift'].includes(e.key)) hearCtl('key', 0, e.code, 1); else return; e.preventDefault(); e.stopImmediatePropagation(); return; } if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || document.querySelector('dialog[open]')) return; if (rig.midi.some(m => m.s === 'key' && m.n === e.code)) { e.preventDefault(); e.stopImmediatePropagation(); hearCtl('key', 0, e.code, 1); } }, true);
addEventListener('keyup', e => { if (!learn && rig.midi.some(m => m.s === 'key' && m.n === e.code)) hearCtl('key', 0, e.code, 0); }, true);
async function midiDlg() {
  const ok = await midiOpen(), d = ok ? [...midi.inputs.values()].map(i => i.name) : [];
  $('dlg').innerHTML = `<div class="in" id="midil"><div class="row"><h2 class="g">MIDI ayak pedalı</h2><button data-x>Kapat</button></div><p>${d.length ? 'Bağlı: ' + d.map(esc).join(', ') + '.' : ok ? 'Bağlı MIDI cihazı görünmüyor. USB ile takınca kendiliğinden belirir. Klavye tuşlarını da eşleyebilirsin.' : 'Burada MIDI kullanılamıyor. Klavye tuşlarını yine de eşleyebilirsin.'}</p><div class="row"><button class="pri" id="mlearn">Yeni eşleme öğret</button></div>${rig.midi.length ? `<div class="ml">${rig.midi.map((m, i) => { const t = tinfo(m.t); return `<div data-i="${i}"><b>${esc(mname(m))}</b><span>${esc(t ? t.n : 'Pedal artık zincirde yok')}</span>${t?.knob ? `<label>en az <input type="number" data-q="lo" min="0" max="100" value="${Math.round(m.lo * 100)}"></label><label>en çok <input type="number" data-q="hi" min="0" max="100" value="${Math.round(m.hi * 100)}"></label>` : t && !FN8[m.t] ? `<label class="w2"><select data-q="md" aria-label="Davranış"><option value="bas">Her basışta değiştirir</option><option value="izle" ${m.md === 'izle' ? 'selected' : ''}>Pedalın konumunu izler</option></select></label>` : '<i class="w2"></i>'}<button data-del>Sil</button></div>`; }).join('')}</div><p class="note">En az değeri en çoktan büyük yazarsan pedal ters çalışır. Anahtarın bir basışta açıp sonrakinde kapatıyorsa "Pedalın konumunu izler" seç.</p>` : '<p class="note">Henüz eşleme yok.</p>'}</div>`; dlg();
  $('mlearn').onclick = () => { $('dlg').close(); learn = { t: null }; learnUi(); }; $('dlg').querySelectorAll('[data-i]').forEach(e => { const m = rig.midi[+e.dataset.i]; e.querySelector('[data-del]').onclick = () => { rig.midi = rig.midi.filter(x => x !== m); commit(); midiDlg(); }; e.querySelectorAll('[data-q]').forEach(x => x.onchange = () => { const k = x.dataset.q; m[k] = k === 'md' ? x.value : clamp(+x.value / 100 || 0, 0, 1); commit(); }); });
}
$('midib').onclick = () => { if (learn) { learn = null; learnUi(); } else midiDlg(); };

/* ================= Yapım: malzeme listesi ve delikli plaket ================= */
function buildDlg() {
  const p = cur(), n = netOf(p), v = dc?.nodeV ? Math.max(0, ...Array.from(dc.nodeV, Math.abs)) : 0; let side_ = 'ust', lay = null, tries = 0; const bom = YAPIM.bom(p.sch, n);
  const table = YAPIM.bomHtml(bom); $('dlg').innerHTML = `<div class="in wide"><div class="row"><h2 class="g">${esc(p.name)}: kendin yap</h2><button data-x>Kapat</button></div><h3>Malzeme listesi</h3>${table}<div class="row"><button id="bcsv">Listeyi kaydet (CSV)</button><button id="bhtml" class="pri">Yapım sayfasını kaydet</button></div><h3>Delikli plaket yerleşimi</h3><div id="lay"><p class="note">Yerleşim hesaplanıyor…</p></div></div>`; dlg(); $('dlg').classList.add('big'); $('dlg').addEventListener('close', () => $('dlg').classList.remove('big'), { once: true });
  const nm = p.name.toLocaleLowerCase(DIL).replace(/[^a-z0-9çğıöşü]+/g, '-'); $('bcsv').onclick = () => give(nm + '-malzeme.csv', new Blob(['\ufeff' + YAPIM.csv(bom)], { type: 'text/csv' })); $('bhtml').onclick = () => give(nm + '-yapim.html', new Blob([YAPIM.page(p.name, bom, lay)], { type: 'text/html' }));
  const show = () => { const el = $('lay'); if (!el) return; if (lay.err) { el.innerHTML = `<p>${esc(lay.err)}</p>`; return; } el.innerHTML = `<div class="row"><button data-s="ust" aria-pressed="${side_ === 'ust'}">Parça yüzü</button><button data-s="alt" aria-pressed="${side_ === 'alt'}">Lehim yüzü (aynalı)</button><button id="lre">Başka yerleşim dene</button><span class="note">${lay.w} × ${lay.h} delik, ${(lay.w * 2.54 / 10).toFixed(1)} × ${(lay.h * 2.54 / 10).toFixed(1)} cm, ${lay.jump.length} yalıtımlı tel</span></div><div class="brd">${YAPIM.svg(lay, side_ === 'alt')}</div>${YAPIM.notes(lay).map(x => `<p class="note">${esc(x)}</p>`).join('')}`; el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { side_ = b.dataset.s; show(); }); $('lre').onclick = () => { el.innerHTML = '<p class="note">Yerleşim hesaplanıyor…</p>'; setTimeout(go, 30); }; };
  const go = () => { try { lay = v > 60 ? { err: `Bu devrede ${Math.round(v)} V var. Delikli plaket bu gerilim için güvenli değildir ve bu gerilim öldürebilir; o yüzden yerleşim çıkarılmıyor. Malzeme listesini lamba soketli, topraklı bir şasede deneyimli biriyle kullan.` } : YAPIM.layout(p.sch, n, 1 + tries++); } catch (e) { console.error(e); lay = { err: 'Yerleşim hesaplanamadı: ' + e.message }; } show(); };
  if (!n.ok) { lay = { err: 'Önce şemadaki hataları düzelt; yerleşim ondan sonra çıkar.' }; show(); } else setTimeout(go, 60);
}
