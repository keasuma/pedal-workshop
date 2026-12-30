/* ================= Pedal görünümü =================
   Her hazır pedalın kendi yazı tipi, düğmesi, yüz çizimi ve rengi vardır. Kendi tasarladığın pedalda içindeki parçalara bakılır.
   p.tpl: hangi hazır pedaldan geldiği; p.look: kullanıcının elle seçtikleri { f, k, a } */
const FACE = { // yazı tipi anahtarı: [görünen ad, punto]
  'rammetto-one': ['Fanfar', 20], chonburi: ['Bando tabelası', 23], 'lily-script-one': ['Caz kulübü', 27],
  'oleo-script': ['Sıcak el yazısı', 27], 'metal-mania': ['Kirli metal', 34], 'alfa-slab-one': ['Kalın blok', 21], chango: ['Tombul 60’lar', 23], shrikhand: ['Yuvarlak 70’ler', 29], 'abril-fatface': ['Keskin serif', 26], syncopate: ['Geniş ve temiz', 17], righteous: ['Cep radyosu', 23], limelight: ['Art deco', 24], 'black-ops-one': ['Şablon', 22], 'russo-one': ['Endüstriyel', 23], lobster: ['Amfi tabelası', 27], 'special-elite': ['Daktilo', 21],
  monoton: ['Yankılı neon', 25], cinzel: ['Katedral', 24], pacifico: ['Dalgalı', 27], 'racing-sans-one': ['Hız', 31], audiowide: ['Uzay', 23], 'kaushan-script': ['Fırça', 27], bungee: ['Funk tabela', 23], 'rubik-mono-one': ['Ağır mono', 19], 'press-start-2p': ['8 bit', 15], anton: ['Sıkışık', 31], 'saira-stencil-one': ['Sahne kasası', 28], michroma: ['Laboratuvar', 16], fascinate: ['70’ler funk', 34], vt323: ['Terminal', 34], 'major-mono-display': ['Taslak', 18],
  'yellowtail': ['Neon tabela', 30], 'new-rocker': ['Gotik metal', 28], 'bowlby-one': ['Şişman', 19], 'quantico': ['Askeri', 22], 'playball': ['Beyzbol', 29], 'baumans': ['Yuvarlak ince', 27], 'rubik-glitch': ['Bozuk sinyal', 22], 'sonsie-one': ['Dolgun yazı', 20], 'share-tech-mono': ['Teknik mono', 24], 'pirata-one': ['Korsan', 34], 'poiret-one': ['Cam gibi ince', 26], 'paytone-one': ['Yumuşak kalın', 23], 'archivo-black': ['Ağır ve düz', 22], 'squada-one': ['Köşeli dar', 31], 'graduate': ['Üniversite', 19], 'lilita-one': ['Afiş', 26], 'staatliches': ['Bant etiketi', 29], 'knewave': ['Kalın fırça', 25], 'rye': ['Kovboy', 24], 'bangers': ['Çizgi roman', 30], 'bebas-neue': ['Yüksek ve dar', 32], 'emilys-candy': ['Şekerleme', 27], 'orbitron': ['Uzay gemisi', 22], 'vampiro-one': ['Yatık retro', 21], 'caveat-brush': ['Keçeli kalem', 30], 'oi': ['Şişkin 60’lar', 20], 'dm-serif-display': ['Zarif serif', 26], 'wallpoet': ['Dilimli', 19], 'yeseva-one': ['Klasik afiş', 25], 'titan-one': ['Balon', 23], 'stalinist-one': ['Robot', 14], 'sarpanch': ['80’ler synth', 24], 'changa-one': ['Sıkı kalın', 28], 'creepster': ['Korku filmi', 29], 'krona-one': ['Yayvan', 16], 'nova-square': ['Kare köşe', 22], 'germania-one': ['Demir kapı', 28], 'contrail-one': ['Eğik', 28], 'faster-one': ['Rüzgâr', 23], 'fredoka': ['Yuvarlak sade', 26], 'gruppo': ['Çok geniş', 26],
  yesteryear: ['Eski tabela', 32], federo: ['Zarif art nouveau', 27], comfortaa: ['Yumuşak yuvarlak', 25], 'fugaz-one': ['Yarış eğik', 26], 'sansita-swashed': ['Kıvrımlı caz', 30], 'passion-one': ['Sıkı kalın', 31], ultra: ['Ağır western', 21], 'kelly-slab': ['Köşeli zarif', 27], gugi: ['Retro gelecek', 24],
  'marcellus-sc': ['Konser salonu', 25], parisienne: ['Zarif el yazısı', 31], 'uncial-antiqua': ['El yazması', 23], metamorphous: ['Taş oyma', 21], 'cinzel-decorative': ['Süslü serif', 22], 'great-vibes': ['Davetiye', 35],
  'bodoni-moda': ['Konser afişi', 25], italiana: ['İnce İtalyan', 28], unifrakturcook: ['Gotik harf', 25], milonga: ['Tango', 27], 'petit-formal-script': ['Nota defteri', 25], 'elsie-swash-caps': ['Kuğu boynu', 25], gloock: ['Tok serif', 25]
};
/* Türkçe harfi eksik olan tiplerin yerine geçen benzerleri */
const FACE_TR = { 'lily-script-one': [/[ğşĞİŞ]/, 'lobster'], 'elsie-swash-caps': [/[ğşĞİŞ]/, 'abril-fatface'], italiana: [/[ğışĞİŞ]/, 'poiret-one'], unifrakturcook: [/[ğışĞİŞ]/, 'new-rocker'], 'uncial-antiqua': [/[ğışĞİŞ]/, 'metamorphous'], 'cinzel-decorative': [/[ğışĞİŞ]/, 'cinzel'], federo: [/[ğşĞİŞ]/, 'poiret-one'], 'fugaz-one': [/[ğışĞİŞ]/, 'racing-sans-one'], 'passion-one': [/[ğşĞİŞ]/, 'anton'], gugi: [/[çğıöşüÇĞİÖŞÜ]/, 'orbitron'], chango: [/[ğşİĞŞ]/, 'righteous'], 'metal-mania': [/[ğşİĞŞ]/, 'special-elite'], 'oleo-script': [/[ğşİĞŞ]/, 'lobster'], 'rubik-mono-one': [/ı/, 'russo-one'],
  'yellowtail': [/[ğşĞİŞ]/, 'lobster'], 'bowlby-one': [/[ğşĞİŞ]/, 'paytone-one'], 'quantico': [/[ğşĞİŞ]/, 'russo-one'], 'baumans': [/[ğşĞİŞ]/, 'righteous'], 'share-tech-mono': [/[ğşĞİŞ]/, 'vt323'], 'squada-one': [/[ğışĞİŞ]/, 'bebas-neue'], 'lilita-one': [/[ğşĞİŞ]/, 'paytone-one'], 'knewave': [/[ğışĞİŞ]/, 'caveat-brush'], 'rye': [/[ğşĞİŞ]/, 'special-elite'], 'emilys-candy': [/[ğşĞİŞ]/, 'poiret-one'], 'orbitron': [/[ğşĞİŞ]/, 'audiowide'], 'vampiro-one': [/[ğşĞİŞ]/, 'sonsie-one'], 'wallpoet': [/[ğşĞİŞ]/, 'black-ops-one'], 'titan-one': [/[İ]/, 'paytone-one'], 'stalinist-one': [/[ğşĞİŞ]/, 'krona-one'], 'changa-one': [/[ğşĞİŞ]/, 'anton'], 'creepster': [/[ğşĞİŞ]/, 'new-rocker'], 'germania-one': [/[ğşĞŞ]/, 'pirata-one'], 'contrail-one': [/[ğşĞİŞ]/, 'racing-sans-one'], 'fredoka': [/[ğşĞİŞ]/, 'righteous'] };
const KNOBS = { siyah: 'Siyah', krom: 'Krom', krem: 'Krem', gaga: 'Gaga', stüdyo: 'Stüdyo', piksel: 'Piksel' };
const line = (d, w = 3) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const dalga = (f, y, a, n = 72) => 'M' + Array.from({ length: n + 1 }, (_, i) => `${(i / n * 144).toFixed(1)} ${(y - a * f(i / n * Math.PI * 2)).toFixed(1)}`).join('L');
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''), cl = (v, m) => Math.max(-m, Math.min(m, v));
const koni = (x, y, r) => `<circle class="kf" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r * .8}" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="${r * .32}" fill="currentColor"/>`;
const ARTS = { // 144 x 150 alan, pedalın alt kısmı
  tuslar: ['Piyano tuşları', () => many(7, i => `<rect x="${3 + i * 20}" y="34" width="18" height="118" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/>`) + [0, 1, 3, 4, 5].map(i => `<rect x="${16 + i * 20}" y="34" width="12" height="68" fill="currentColor"/>`).join('')],
  arp: ['Arp', () => line('M30 146L34 26C52 6 74 44 96 30C110 20 118 26 122 40L52 142Z', 6) + many(8, i => line(`M${42 + i * 10} ${[24, 28, 34, 38, 38, 35, 32, 34][i]}V${140 - i * 13}`, 1.8))],
  hale: ['Hale', () => `<ellipse cx="72" cy="32" rx="44" ry="13" fill="none" stroke="currentColor" stroke-width="6"/>` + many(13, i => { const a = Math.PI * (i + .5) / 13; return line(`M${(72 - 46 * Math.cos(a)).toFixed(1)} ${(58 + 34 * Math.sin(a)).toFixed(1)}L${(72 - 92 * Math.cos(a)).toFixed(1)} ${(58 + 92 * Math.sin(a)).toFixed(1)}`, 3); })],
  borular: ['Org boruları', () => many(9, i => { const h = [58, 46, 32, 18, 4, 18, 32, 46, 58][i], x = 5 + i * 15; return `<path d="M${x} ${h}H${x + 12}V112L${x + 6} 128L${x} 112Z" fill="currentColor"/><path d="M${x + 3} 100H${x + 9}L${x + 6} 92Z" fill="var(--c,#000)"/>`; }) + line('M2 140H142', 6)],
  kanat: ['Kanatlar', () => [1, -1].map(k => many(6, i => line(`M${72 - k * 8} ${112 - i * 9}Q${72 - k * (40 + i * 5)} ${116 - i * 15} ${72 - k * (54 + i * 3)} ${78 - i * 13}`, 6 - i * .5))).join('')],
  dizek: ['Dizek ve notalar', () => many(5, i => line(`M0 ${48 + i * 16}H144`, 2)) + [[24, 112, 1], [60, 88, 1], [98, 64, 0], [126, 80, 0]].map(([x, y, u]) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="7.5" transform="rotate(-20 ${x} ${y})" fill="currentColor"/>` + line(u ? `M${x + 9} ${y - 3}V${y - 50}` : `M${x - 9} ${y + 3}V${y + 50}`, 3.5)).join('')],
  yumusak: ['Yumuşak kırpma', () => many(4, i => line(dalga(x => Math.tanh(Math.sin(x * 2) * (1 + i * 1.3)), 74, 34 - i * 3), 2))],
  sert: ['Sert kırpma', () => line(dalga(x => cl(Math.sin(x * 2) * 2.6, 1), 74, 32, 144), 7) + line(dalga(x => Math.sin(x * 2), 74, 62), 1.5)],
  basamak: ['Köşeli dalga', () => many(5, i => line(`M0 ${100 - i * 12}H${24 + i * 5}V${52 - i * 6}H${72}V${100 - i * 12}H${120 + i * 4}V${52 - i * 6}H144`, 2))],
  halka: ['Halkalar', () => many(6, i => `<circle cx="72" cy="112" r="${22 + i * 15}" fill="none" stroke="currentColor" stroke-width="${7 - i}"/>`)],
  bulut: ['Bulut', () => many(3, i => line(`M-6 ${126 - i * 26}C10 ${84 - i * 26} 34 ${84 - i * 26} 42 ${112 - i * 26}C52 ${70 - i * 26} 88 ${70 - i * 26} 98 ${112 - i * 26}C108 ${84 - i * 26} 134 ${84 - i * 26} 150 ${126 - i * 26}`, 7 - i * 2))],
  isin: ['Işınlar', () => many(15, i => { const a = Math.PI * (i + .5) / 15, b = .055; return `<path d="M72 124L${72 - 190 * Math.cos(a - b)} ${124 - 190 * Math.sin(a - b)}L${72 - 190 * Math.cos(a + b)} ${124 - 190 * Math.sin(a + b)}Z" fill="currentColor"/>`; })],
  ok: ['Yükselen çizgiler', () => many(5, i => line(`M22 ${142 - i * 24}L72 ${108 - i * 24}L122 ${142 - i * 24}`, 9 - i * 1.7))],
  izgara: ['Hoparlör delikleri', () => many(99, i => `<circle cx="${8 + i % 11 * 12.8}" cy="${12 + (i / 11 | 0) * 16}" r="3.6" fill="currentColor"/>`)],
  lamba: ['Lamba', () => line('M46 142V66C46 38 58 30 72 22C86 30 98 38 98 66V142M58 122V78H86V122ZM64 122V142M80 122V142M58 90H86M58 100H86M58 110H86', 3)],
  cip: ['Entegre', () => line('M40 26H104V130H40ZM64 26A8 8 0 0 0 80 26', 3) + many(7, i => line(`M40 ${36 + i * 14}H24M104 ${36 + i * 14}H120`, 5))],
  simsek: ['Güç', () => '<path d="M92 6L36 84H68L52 146L112 60H78Z" fill="currentColor"/>'],
  tuvit: ['Tüvit kumaş', () => many(24, i => line(`M${-150 + i * 13} 154L${4 + i * 13} -4`, i % 3 ? 1 : 4))],
  matkap: ['Delik işaretleri', () => [[72, 116, 17], [30, 38, 9], [114, 38, 9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="5 4"/>` + line(`M${x - r - 8} ${y}H${x + r + 8}M${x} ${y - r - 8}V${y + r + 8}`, 1)).join('')],
  yanki: ['Yankı', () => many(7, i => `<rect x="${10 + i * 19}" y="${20 + i * 9}" width="10" height="${112 - i * 15}" rx="5" fill="currentColor" opacity="${1 - i * .13}"/>`)],
  kemer: ['Kemerler', () => many(5, i => line(`M${8 + i * 13} 156V${78 + i * 8}C${8 + i * 13} ${42 + i * 9} ${50 + i * 5} ${22 + i * 12} 72 ${6 + i * 14}C${94 - i * 5} ${22 + i * 12} ${136 - i * 13} ${42 + i * 9} ${136 - i * 13} ${78 + i * 8}V156`, 4 - i * .6))],
  deniz: ['Dalgalar', () => many(6, i => line(dalga(x => Math.sin(x * 1.5 + i * .9), 26 + i * 21, 9), 5))],
  hiz: ['Hız çizgileri', () => many(9, i => `<path d="M${-30 + i * 7 % 40} ${140 - i * 15}H${170}L166 ${133 - i * 15}H${20 + i * 11}Z" fill="currentColor"/>`)],
  girdap: ['Girdap', () => many(3, k => line('M' + Array.from({ length: 70 }, (_, i) => { const a = i / 11 + k * 2.094, r = i * 1.75; return `${(72 + r * Math.cos(a)).toFixed(1)} ${(80 + r * Math.sin(a)).toFixed(1)}`; }).join('L'), 6))],
  nabiz: ['Nabız', () => many(18, i => `<rect x="${3 + i * 8}" y="${76 - (14 + 48 * Math.abs(Math.sin(i / 18 * Math.PI * 3)))}" width="4" height="${2 * (14 + 48 * Math.abs(Math.sin(i / 18 * Math.PI * 3)))}" rx="2" fill="currentColor"/>`)],
  agiz: ['Açılan ağız', () => many(5, i => `<ellipse cx="72" cy="82" rx="${66 - i * 5}" ry="${8 + i * 13}" fill="none" stroke="currentColor" stroke-width="4"/>`)],
  oktav: ['İki oktav', () => line(dalga(x => Math.sin(x * 4), 48, 26, 120), 5) + line(dalga(x => Math.sin(x * 2), 108, 28), 9)],
  piksel: ['Pikseller', () => many(63, i => { const x = i % 9, y = i / 9 | 0; return (x * 5 + y * 3 + x * y) % 4 < (y > 3 ? 3 : 1) ? `<rect x="${x * 16}" y="${26 + y * 18}" width="14" height="16" fill="currentColor"/>` : ''; })],
  ibre: ['İbre', () => many(11, i => { const a = Math.PI * (.2 + .06 * i); return line(`M${72 - 74 * Math.cos(a)} ${116 - 74 * Math.sin(a)}L${72 - (i % 5 ? 84 : 92) * Math.cos(a)} ${116 - (i % 5 ? 84 : 92) * Math.sin(a)}`, 3); }) + line('M72 116L104 48', 4)],
  darbe: ['Darbe yanıtı', () => many(36, i => line(`M${4 + i * 4} ${80 - (i < 3 ? 6 : 66 * Math.exp(-(i - 3) / 9) * Math.abs(Math.cos(i * 1.9)) + 3)}V${80 + (i < 3 ? 6 : 58 * Math.exp(-(i - 3) / 9) * Math.abs(Math.cos(i * 2.3)) + 3)}`, 2.4))],
  kesit: ['Grafik', () => many(9, i => line(`M${i * 18} 6V146M0 ${6 + i * 17.5}H144`, .8)) + line(dalga(x => Math.sin(x * 2) * Math.exp(-x * .3), 76, 58), 4)],
  noktalar: ['Noktalı kâğıt', () => many(80, i => `<circle cx="${9 + i % 10 * 14}" cy="${10 + (i / 10 | 0) * 18}" r="1.7" fill="currentColor"/>`)],
  kaydirici: ['Kaydırıcılar', () => many(7, i => { const y = [62, 44, 70, 92, 80, 50, 36][i], x = 12 + i * 20; return line(`M${x} 16V136`, 2.5) + `<rect x="${x - 8}" y="${y}" width="16" height="11" rx="2" fill="currentColor"/>`; })],
  makara: ['Bant makaraları', () => [36, 108].map(x => `<circle cx="${x}" cy="66" r="31" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="${x}" cy="66" r="7" fill="currentColor"/>` + many(3, i => { const a = i * 2.094 + .5; return `<circle cx="${(x + 18 * Math.cos(a)).toFixed(1)}" cy="${(66 + 18 * Math.sin(a)).toFixed(1)}" r="7" fill="none" stroke="currentColor" stroke-width="3"/>`; })).join('') + line('M12 86L52 128H92L132 86', 3)],
  yay: ['Yaylar', () => many(3, k => line('M4 ' + (38 + k * 38) + many(12, i => `q3 -26 6 -13t0 26t5.5 -13`), 2.6))],
  plaka: ['Plaka', () => many(4, i => `<rect x="${14 + i * 9}" y="${20 + i * 9}" width="${116 - i * 18}" height="${112 - i * 18}" rx="3" fill="none" stroke="currentColor" stroke-width="${4 - i * .8}"/>`) + line('M4 12L14 20M140 12L130 20M4 142L14 132M140 142L130 132', 3)],
  yildiz: ['Yıldızlar', () => many(16, i => { const x = (i * 47 + 13) % 140 + 2, y = (i * 61 + 20) % 138 + 6, r = 4 + i * 7 % 11; return `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="currentColor"/>`; })],
  karadelik: ['Kara delik', () => many(6, i => `<ellipse cx="72" cy="80" rx="${34 + i * 13}" ry="${10 + i * 5}" transform="rotate(-18 72 80)" fill="none" stroke="currentColor" stroke-width="${5 - i * .7}"/>`) + '<circle cx="72" cy="80" r="24" fill="currentColor"/>'],
  korna: ['Dönen korna', () => '<path d="M72 72L20 30V114ZM72 72L124 30V114Z" fill="currentColor"/>' + line('M44 14A66 66 0 0 1 100 14M100 130A66 66 0 0 1 44 130M92 6L101 14L92 23M52 121L43 130L52 139', 4)],
  tel: ['Teller', () => many(6, i => line(`M${17 + i * 22} -4V156`, 1.4 + (5 - i) * .7) + line(`M${23 + i * 22} -4V156`, 1)) + many(3, i => line(`M0 ${28 + i * 48}H144`, 1.5))],
  dilim: ['Dilimler', () => many(6, i => `<rect x="${4 + i * 24}" y="${i % 2 ? 58 : 28}" width="13" height="${i % 2 ? 44 : 104}" fill="currentColor"/>`)],
  ahize: ['Telefon', () => '<path d="M14 62C14 18 130 18 130 62V76H98V60C84 53 60 53 46 60V76H14Z" fill="currentColor"/><path d="M40 82H104L122 138H22Z" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><circle cx="72" cy="110" r="15" fill="none" stroke="currentColor" stroke-width="6" stroke-dasharray="4 5.4"/>'],
  parmaklik: ['Kapı', () => many(7, i => `<path d="M${8 + i * 20} 8H${16 + i * 20}V122L${12 + i * 20} 138L${8 + i * 20} 122Z" fill="currentColor"/>`) + line('M4 36H140M4 88H140', 6)],
  tavan: ['Tavan', () => line('M0 40H144', 6) + line(dalga(x => Math.min(1, Math.sin(x * 2.5) * 1.7), 82, 34, 144), 4)],
  basamaklar: ['Rastgele basamak', () => line('M0 96' + [40, 70, 24, 112, 58, 84, 34, 124, 66].map((y, i) => `V${y}H${(i + 1) * 16}`).join(''), 6)],
  kama: ['Açılan ses', () => '<path d="M6 128L138 34V128Z" fill="currentColor"/>'],
  ucgen: ['İç içe üçgenler', () => many(5, i => line(`M72 ${14 + i * 16}L${134 - i * 13} ${132 - i * 5}H${10 + i * 13}Z`, 5 - i * .8))],
  bobin: ['Bobin', () => line('M6 78H20' + many(5, () => 'a10 13 0 0 1 20 0') + 'H138M24 96H120M24 106H120', 5)],
  dort: ['Dört hoparlör', () => [[38, 40], [106, 40], [38, 110], [106, 110]].map(q => koni(...q, 31)).join('')],
  iki: ['İki hoparlör', () => koni(37, 75, 33) + koni(107, 75, 33)],
  tek: ['Tek hoparlör', () => koni(72, 75, 66)],
  yok: ['Boş', () => '']
};
/* ad: [yazı tipi, düğme, çizim, gövde rengi, baskı rengi, isim bandı] */
const LOOKS = {
  'Tube Screamer': ['oleo-script', 'siyah', 'yumusak', '#1f7a4d', '#f7f1d6'], RAT: ['metal-mania', 'siyah', 'sert', '#1c1d20', '#f3f1ea'], 'Distortion+': ['alfa-slab-one', 'stüdyo', 'basamak', '#e9b60f', '#1a1408'], 'Fuzz Face': ['chango', 'krom', 'halka', '#ae1f2b', '#f8ead0'], 'Big Muff': ['shrikhand', 'siyah', 'bulut', '#cfd2d4', '#a50f1d'], 'Rangemaster': ['abril-fatface', 'krem', 'isin', '#dd6a2b', '#1f0d04'],
  'Clean Boost': ['syncopate', 'stüdyo', 'ok', '#dde8f0', '#12324a'], 'LM386 Mini Amp': ['righteous', 'krem', 'izgara', '#efe4c8', '#7b2c10'], '12AX7 Preamp': ['limelight', 'gaga', 'lamba', '#4b1c18', '#f3cf87'], 'Red Llama': ['black-ops-one', 'siyah', 'cip', '#59673a', '#f3efd9', 1], 'TDA2030A Power Amp': ['russo-one', 'stüdyo', 'simsek', '#26374f', '#ffd44f', 1], 'EL84 Tube Amp': ['lobster', 'gaga', 'tuvit', '#7a5430', '#fff2d2'], 'Boş devre': ['special-elite', 'siyah', 'matkap', '#b9bcc0', '#1e2022'],
  'Analog Delay': ['monoton', 'siyah', 'yanki', '#175470', '#dcf4ff'], Reverb: ['cinzel', 'krom', 'kemer', '#3a3360', '#ece5ff'], Chorus: ['pacifico', 'krem', 'deniz', '#80c8da', '#0c3850'], Flanger: ['racing-sans-one', 'stüdyo', 'hiz', '#6d2c93', '#ffffff'], Phaser: ['audiowide', 'siyah', 'girdap', '#f08c1f', '#231003'], Tremolo: ['kaushan-script', 'gaga', 'nabiz', '#0f716b', '#fff3d2'], 'Auto-Wah': ['bungee', 'krom', 'agiz', '#ef84a9', '#3a0a29'],
  'Octave Fuzz': ['rubik-mono-one', 'siyah', 'oktav', '#5a1230', '#ffb953'], 'Bitcrusher': ['press-start-2p', 'piksel', 'piksel', '#11161a', '#61e283'], 'Compressor': ['anton', 'stüdyo', 'ibre', '#e8e8e4', '#16324f', 1], '4x12 Cabinet': ['saira-stencil-one', 'gaga', 'dort', '#2d2b29', '#ebe0c6', 1], 'Cabinet IR': ['michroma', 'stüdyo', 'iki', '#3a4a55', '#dbeef6'], Wah: ['fascinate', 'krom', 'agiz', '#8b1a52', '#ffe08c'], 'Formula': ['vt323', 'piksel', 'kesit', '#0e2b23', '#92f2ba'], 'Boş dijital efekt': ['major-mono-display', 'stüdyo', 'noktalar', '#cfd5e4', '#262c50'],
  'Bluesbreaker': ['yellowtail', 'krom', 'yumusak', '#2b5fa8', '#f4f7ff'],
  'Metal Distortion': ['new-rocker', 'siyah', 'ucgen', '#24262b', '#ff8a3c'],
  'Bass Overdrive': ['bowlby-one', 'siyah', 'tuvit', '#3c2f63', '#f1d9ff'],
  'MOSFET Boost': ['quantico', 'stüdyo', 'ok', '#c9b23a', '#1c1a0c'],
  'JFET Preamp': ['playball', 'krem', 'lamba', '#a8481f', '#fff0d8'],
  'Octave Up': ['baumans', 'krom', 'halka', '#3f8f7f', '#06201b'],
  'Gated Fuzz': ['rubik-glitch', 'siyah', 'dilim', '#c93a27', '#fff3e6'],
  'Cry Baby': ['sonsie-one', 'krom', 'bobin', '#2a2c2e', '#f0c95a'],
  'Baxandall EQ': ['share-tech-mono', 'stüdyo', 'kaydirici', '#d9ddd6', '#1d3a2e'],
  'High Gain Head': ['pirata-one', 'gaga', 'simsek', '#2e2b31', '#e9e2cc'],
  'Clean Tube Amp': ['poiret-one', 'krem', 'lamba', '#1f4f55', '#e8fbf7'],
  'Bass Amp': ['paytone-one', 'gaga', 'izgara', '#33465c', '#ffe3a8'],
  'British Head': ['archivo-black', 'krom', 'izgara', '#e3bf72', '#17120a'],
  'Modern Metal Head': ['squada-one', 'stüdyo', 'basamak', '#3b3f45', '#c7ff4a'],
  '1x12 Open Back': ['graduate', 'gaga', 'tek', '#c7a874', '#33200d'],
  '1x8 Speaker': ['lilita-one', 'krem', 'tek', '#b9412f', '#ffeccb'],
  'Tape Echo': ['staatliches', 'krem', 'makara', '#6f7a52', '#fbf6dc', 1],
  'Ping-Pong Delay': ['knewave', 'siyah', 'yanki', '#1f7f5a', '#eafff4'],
  'Slapback Echo': ['rye', 'krem', 'yanki', '#d9a679', '#3a1708'],
  'Spring Reverb': ['bangers', 'krom', 'yay', '#f0d23c', '#2b1a00'],
  'Plate Reverb': ['bebas-neue', 'stüdyo', 'plaka', '#aeb8bf', '#10202b'],
  'Shimmer Reverb': ['emilys-candy', 'krom', 'yildiz', '#27306b', '#f3efff'],
  'Ambient Reverb': ['orbitron', 'siyah', 'karadelik', '#0f1020', '#b9a4ff'],
  'Rotary Speaker': ['vampiro-one', 'krem', 'korna', '#5b3320', '#ffd9a0'],
  'Vibrato': ['caveat-brush', 'gaga', 'deniz', '#b7d77a', '#1c2f08'],
  'Uni-Vibe': ['oi', 'krom', 'girdap', '#b0357a', '#ffe9f4'],
  '12-String': ['dm-serif-display', 'krem', 'tel', '#8c5a2b', '#fff3df'],
  'Slicer': ['wallpoet', 'piksel', 'dilim', '#e8e23a', '#1b1b05'],
  'Harmonizer': ['yeseva-one', 'krem', 'tel', '#f1d9d0', '#6a1f35'],
  'Octaver': ['titan-one', 'siyah', 'oktav', '#2f3f86', '#ffd75e'],
  'Ring Modulator': ['stalinist-one', 'piksel', 'cip', '#8b98a3', '#0d1a24'],
  'Guitar Synth': ['sarpanch', 'piksel', 'basamaklar', '#3a1155', '#5ff0e6'],
  'Telephone': ['changa-one', 'siyah', 'ahize', '#d6cdb8', '#3b2d1a'],
  'Sample & Hold': ['creepster', 'piksel', 'basamaklar', '#243b2a', '#b7ff6b'],
  'Graphic EQ': ['krona-one', 'stüdyo', 'kaydirici', '#22456b', '#eaf4ff'],
  'Parametric EQ': ['nova-square', 'stüdyo', 'kesit', '#f0efe9', '#8a2316'],
  'Noise Gate': ['germania-one', 'siyah', 'parmaklik', '#4a4f55', '#f2f4f5'],
  'Limiter': ['contrail-one', 'stüdyo', 'tavan', '#c4362f', '#fff4ee'],
  'Sustainer': ['faster-one', 'krom', 'yumusak', '#e98f3a', '#2a1200'],
  'Volume': ['fredoka', 'stüdyo', 'kama', '#d5dadb', '#176d73'],
  'Stereo Widener': ['gruppo', 'stüdyo', 'isin', '#1d2a3a', '#f3e3b0'],
  'Tweed Combo': ['yesteryear', 'gaga', 'yok', '#d6ab57', '#2b1a08'],
  'Class A Combo': ['federo', 'gaga', 'yok', '#214a3b', '#f3ecd0'],
  'Twin Clean': ['comfortaa', 'gaga', 'yok', '#a9cad9', '#13232b'],
  'Hot Rod Lead': ['fugaz-one', 'gaga', 'yok', '#b3261e', '#fff1dc'],
  'Jazz Amp': ['sansita-swashed', 'gaga', 'yok', '#cfd2d3', '#1b1e20'],
  'Rectifier Head': ['passion-one', 'gaga', 'yok', '#2c3036', '#f2f4f6'],
  'Doom Stack': ['ultra', 'gaga', 'yok', '#4b2a5e', '#f3d9ff'],
  'Acoustic Amp': ['kelly-slab', 'gaga', 'yok', '#ece5d5', '#4a2413'],
  'Stereo Amp': ['gugi', 'gaga', 'yok', '#e2712a', '#1f0f04'],
  'Grand Piano': ['bodoni-moda', 'cini', 'tuslar', '#17181b', '#f6f1e4'],
  'Concert Harp': ['italiana', 'cini', 'arp', '#0d4b4d', '#fbeecb'],
  'Heavenly Choir': ['uncial-antiqua', 'cini', 'hale', '#7d1733', '#fcebd0'],
  'Cathedral Organ': ['unifrakturcook', 'cini', 'borular', '#55331b', '#fbeacb'],
  'Angel Strings': ['cinzel-decorative', 'krom', 'kanat', '#f1e4ea', '#7a3a63'],
  'Orchestra': ['milonga', 'cini', 'dizek', '#eda52a', '#2b1407'],
  'Violin': ['petit-formal-script', 'cini', 'dizek', '#a9cbe6', '#1f2f55'],
  'Viola': ['elsie-swash-caps', 'cini', 'dizek', '#cfd8a3', '#2f3a16'],
  'Cello': ['gloock', 'cini', 'tel', '#6e3217', '#f6e3c4'],
  'Trumpet': ['rammetto-one', 'cini', 'dizek', '#c93f28', '#fff1d6'],
  'Trombone': ['chonburi', 'cini', 'dizek', '#40306e', '#ffe9bd'],
  'Saxophone': ['lily-script-one', 'cini', 'dizek', '#16161d', '#ffe08a']
};
for (const c of [...LIB.CIR, ...LIB.DIG]) { LOOKS[c[0]].old = c[1]; c[1] = LOOKS[c[0]][3]; }
const PCOL = Object.values(LOOKS).slice(0, 28).map(l => l[3]);
const BLANK = ['Boş devre', 'Boş dijital efekt'], BLK = { enst: 'Grand Piano', gain: 'Clean Boost', filter: 'Wah', shape: 'Octave Fuzz', tube: 'Bluesbreaker', tone: 'Baxandall EQ', crush: 'Bitcrusher', comp: 'Compressor', gate: 'Compressor', delay: 'Analog Delay', chorus: 'Chorus', phaser: 'Phaser', trem: 'Tremolo', ring: 'Phaser', pitch: 'Octave Fuzz', reverb: 'Reverb', cab: '4x12 Cabinet', code: 'Formula' };
/* Eski kayıtlara şablon adını verir; rengi hiç değiştirilmemişse yeni gövde rengini koyar */
function lookClean(p) {
  const N = Object.hasOwn(LIB.OLD, p.tpl || p.name) ? LIB.OLD[p.tpl || p.name] : ''; if (N && (p.tpl || (LIB.CIR.some(c => c[0] === N) ? 'circuit' : 'digital') === p.kind)) { if (p.name === (p.tpl || p.name)) p.name = N; p.tpl = N; }
  if (p.tpl && [ESKI[p.tpl]].flat().includes(p.color)) p.color = LOOKS[p.tpl][3];
  if (!Object.hasOwn(LOOKS, p.tpl || '')) { delete p.tpl; if (Object.hasOwn(LOOKS, p.name) && (LIB.CIR.some(c => c[0] === p.name) ? 'circuit' : 'digital') === p.kind) { p.tpl = p.name; if (p.color === LOOKS[p.name].old || [ESKI[p.name]].flat().includes(p.color)) p.color = LOOKS[p.name][3]; } }
  if (p.look) { const l = {}; if (Object.hasOwn(FACE, p.look.f || '')) l.f = p.look.f; if (Object.hasOwn(KNOBS, p.look.k || '')) l.k = p.look.k; if (Object.hasOwn(ARTS, p.look.a || '')) l.a = p.look.a; if (Object.hasOwn(FORMS, p.look.g || '')) l.g = p.look.g; if (Object.keys(l).length) p.look = l; else delete p.look; }
}
/* Şablonu olmayan ya da boş başlayan pedalın karakteri: içindeki parçalardan ya da ilk belirgin bloktan */
function nature(p) {
  if (p.tpl && (!BLANK.includes(p.tpl) || !(p.sch || p.blocks))) return p.tpl;
  if (p.kind === 'digital') { const b = p.blocks.filter(b => b.on !== false), m = b.find(b => !['gain', 'gate', 'filter', 'cab'].includes(b.type)) || b[0]; return m ? BLK[m.type] : BLANK[1]; }
  const n = Object.create(null); for (const q of p.sch.parts) n[q.k] = (n[q.k] || 0) + 1;
  return n.K ? 'EL84 Tube Amp' : n.T ? '12AX7 Preamp' : n.W ? 'TDA2030A Power Amp' : n.A ? 'LM386 Mini Amp' : n.Z ? 'Red Llama' : n.OC || n.Y ? 'Phaser' : n.U && n.D ? (p.sch.parts.some(q => q.k === 'D' && /LED/i.test(q.m || '')) ? 'RAT' : 'Tube Screamer') : n.Q > 2 ? 'Big Muff' : n.Q || n.J || n.M ? 'Fuzz Face' : n.D ? 'Distortion+' : n.U ? 'Clean Boost' : BLANK[0];
}
const lum = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].reduce((s, v, i) => { v /= 255; return s + (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i]; }, 0); };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
/* Gövde biçimi: amfiler pedaldan büyük, çıtalı ve pencereli; kabinler hoparlör açılmış gövdeyle çizilir */
const FORMS = { pedal: 'Pedal', amfi: 'Amfi kafası', kabin: 'Hoparlör kabini' }, formOf = n => ({ Amfi: 'amfi', Kabin: 'kabin' })[LIB.CAT[n]] || 'pedal';
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
function lookOf(p) {
  const L = LOOKS[nature(p)], l = p.look || {}, f = l.f || L[0], ink = contrast(L[4], p.color) >= 4 ? L[4] : contrast('#ffffff', p.color) > contrast('#15171a', p.color) ? '#ffffff' : '#15171a', s = FACE_TR[f];
  const g = l.g || formOf(nature(p)), cloth = mix(p.color, '#121314', .86), logo = [ink, p.color, '#f4f1e8'].find(c => contrast(c, cloth) >= 5);
  return { g, cloth, logo, f, use: s && s[0].test(p.name) ? s[1] : f, k: l.k || L[1], a: l.a || L[2], ink, band: g === 'pedal' && !!L[5] && !l.f };
}
const INCE = ['poiret-one', 'gruppo', 'italiana', 'petit-formal-script']; // çok ince tipler hafifçe kalınlaştırılır
/* Hazır pedal adları İngilizce: Türkçe sayılırsa bazı tipler i harfini İ diye çizer */
const dil = p => p.name === p.tpl && !BLANK.includes(p.tpl) ? 'en' : DIL;
const faceCss = (f, k = 1) => `font-family:"PF ${f}","Barlow Condensed",sans-serif;font-size:${FACE[f][1] * k}px${INCE.includes(f) ? ';-webkit-text-stroke:.6px currentColor' : ''}`;
const artSvg = a => `<svg class="art" viewBox="${a === 'iki' ? '0 36 144 78' : '0 0 144 150'}" preserveAspectRatio="${['tek', 'iki', 'dort'].includes(a) ? 'xMidYMid meet' : 'xMidYMax slice'}" aria-hidden="true">${ARTS[a][1]()}</svg>`;
const TICKS = many(11, i => `<path d="M24 2.6V5.4" transform="rotate(${-135 + i * 27} 24 24)" stroke="currentColor" stroke-width="1.5" opacity=".75"/>`), FLUTE = many(20, i => `<path d="M24 7.6V11" transform="rotate(${i * 18} 24 24)" stroke="#000" stroke-opacity=".55" stroke-width="1.3"/>`);
const KN = {
  siyah: a => `<circle cx="24" cy="24" r="16.5" fill="#24282c" stroke="#0c0e10"/>${FLUTE}<path d="M24 22V8.2" ${a} stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>`,
  krom: a => `<circle cx="24" cy="24" r="15.7" fill="#c9ced2" stroke="#3b4046" stroke-width="1.6"/><circle cx="24" cy="24" r="10.5" fill="none" stroke="#7d848a"/><path d="M24 20V9" ${a} stroke="#17191c" stroke-width="3" stroke-linecap="round"/>`,
  krem: a => `<circle cx="24" cy="24" r="16.5" fill="#a59872"/><circle cx="24" cy="24" r="15" fill="#f3ead0"/><circle cx="24" cy="24" r="9.5" fill="none" stroke="#a59872"/><path d="M24 19V9" ${a} stroke="#5a2412" stroke-width="3" stroke-linecap="round"/>`,
  gaga: a => `<circle cx="24" cy="24" r="14.5" fill="#15181b"/><g ${a}><path d="M24 5.5C27 12 30.5 17 31.5 24C32.3 31 29 38.5 24 38.5S15.700 31 16.500 24C17.500 17 21 12 24 5.500Z" fill="#2b2f33" stroke="#0c0e10"/><path d="M24 8V18" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/></g>`,
  stüdyo: a => `<circle cx="24" cy="24" r="16.5" fill="#101214"/><circle cx="24" cy="24" r="13" fill="#d5d9dc"/><path d="M24 24V7.6" ${a} stroke="#101214" stroke-width="3.200"/>`,
  piksel: a => `<path d="M16 8H32V12H36V16H40V32H36V36H32V40H16V36H12V32H8V16H12V12H16Z" fill="#dfe5e8"/><path d="M16 12H32V16H36V32H32V36H16V32H12V16H16Z" fill="#2b3338"/><path d="M22 10H26V22H22Z" ${a} fill="#61e283"/>`
};
const knobSvg = (t, k = 'siyah', sayi) => IBRE[k] ? ibreSvg(t, k, sayi) : `<svg viewBox="0 0 48 48" aria-hidden="true">${TICKS}${KN[k](`transform="rotate(${(-135 + 270 * t).toFixed(1)} 24 24)"`)}</svg>`;
const swSvg = on => `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="12.500" fill="#c9ced2" stroke="#565c62"/><circle cx="24" cy="24" r="6.500" fill="#1c1f22"/><path d="M24 24V${on ? 6 : 42}" stroke="#eef0f1" stroke-width="7" stroke-linecap="round"/><path d="M24 24V${on ? 6 : 42}" stroke="#8d949a" stroke-width="2" stroke-linecap="round"/></svg>`;
/* Amfi penceresi: devredeki lambalar ve güç entegreleri kaç taneyse o kadar çizilir; dijital amfide kazanca göre */
function winSvg(p) {
  const s = p.sch?.parts, d = p.blocks?.find(b => b.type === 'shape')?.p.drive ?? 20, tb = p.blocks?.filter(b => b.type === 'tube').map(b => b.o.type ? 'K' : 'T') || [], l = tb.length ? [...tb.filter(c => c === 'T'), ...tb.filter(c => c === 'K').flatMap(() => ['K', 'K'])] : ['Jazz Amp', 'Acoustic Amp'].includes(p.tpl) ? ['W', 'W'] : s ? s.filter(q => 'TKWA'.includes(q.k)).sort((a, b) => 'TWAK'.indexOf(a.k) - 'TWAK'.indexOf(b.k)).map(q => q.k) : d > 36 ? [...'TTKK'] : [...'TKK'], k = (l.length ? l : ['W']).slice(0, 5), W = 38;
  const st = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"', lamp = (x, h, w) => { const t = 118 - h, a = x - w, b = x + w; return `<ellipse class="ha" cx="${x}" cy="${118 - h * .45}" rx="${w + 7}" ry="${h * .6}"/><path ${st} d="M${a + 3} 110V${t + 14}Q${a + 2} ${t + 3} ${x} ${t}Q${b - 2} ${t + 3} ${b - 3} ${t + 14}V110Z"/><rect x="${x - w * .42}" y="${t + h * .3}" width="${w * .84}" height="${h * .42}" ${st}/><rect class="gl" x="${x - 2}" y="${t + h * .24}" width="4" height="${h * .54}" rx="2"/><path d="M${a + 1} 110H${b - 1}V122H${a + 1}Z" fill="currentColor"/>`; };
  const cip = x => many(5, i => `<path ${st} d="M${x - 14 + i * 7} 34V84"/>`) + `<path d="M${x - 17} 62H${x + 17}V94H${x - 17}Z" fill="currentColor"/><rect class="gl" x="${x - 4}" y="74" width="8" height="8" rx="4"/><path ${st} d="M${x - 11} 94V122M${x} 94V122M${x + 11} 94V122"/>`;
  return `<span class="win"><svg viewBox="0 0 ${k.length * W} 122" aria-hidden="true">${k.map((c, i) => { const x = W / 2 + i * W; return c === 'T' ? lamp(x, 70, 13) : c === 'K' ? lamp(x, 98, 17) : cip(x); }).join('')}</svg></span>`;
}
/* Pedalın yüzü; hem tahtada hem görünüm penceresinde kullanılır */
const faceOf = (p, extra = '', ctl) => { const l = lookOf(p), y = ctl && yuzOf(p, ctl.length); if (y) return { l: { ...l, g: y.ens ? 'yuz ens' : 'yuz', k: p.look?.k || y.k }, style: `--c:${p.color};--fx:${y.f[0]}px;--fy:${y.f[1]}px${y.ens ? `;--w:${y.w}px;--fs:${y.f[2]}px` : ''}`, body: yuzHtml(p, y, ctl, { ...l, look: !!p.look?.f }) }; return { l, style: `--c:${p.color};--i:${l.ink};--b:${l.cloth};--l:${l.logo}`, body: `${artSvg(l.a)}${extra}<h3 lang="${dil(p)}" class="${l.band ? 'band' : ''}" style='${faceCss(l.use, l.g === 'amfi' ? 1.5 : 1)}'>${esc(p.name)}</h3>${l.g === 'amfi' ? winSvg(p) : ''}` }; };
/* İsim gövdeye sığana kadar küçülür */
/* Uzun düğme adı sığana kadar küçülür */
const fitLab = e => { if (!e) return; e.style.fontSize = ''; for (let s = e.closest('.ens') ? 14.5 : e.closest('.yuz') ? 16 : 12.5; s >= 10 && e.scrollWidth > e.clientWidth; s -= .5) e.style.fontSize = s + 'px'; };
function fitNames(root) { root.querySelectorAll('.knob span').forEach(fitLab);  root.querySelectorAll('.ped h3, .lib em, .fl b').forEach(h => { let s = parseFloat(h.style.fontSize = h.dataset.s ||= h.style.fontSize); const q = h.closest('.ped'); while (s > 10 && (h.scrollWidth > h.clientWidth + 1 || q && ((q.querySelector('.foot')?.offsetTop || 0) + q.querySelector('.foot').offsetHeight > q.clientHeight - 9 || h.scrollHeight > h.clientHeight + 8))) h.style.fontSize = (s -= 1) + 'px'; }); }
document.fonts?.addEventListener?.('loadingdone', () => { fitNames($('board')); if ($('dlg').open) fitNames($('dlg')); });
function lookDlg() {
  const p = cur(), sub = () => { const l = lookOf(p), q = p.look || {}, on = b => `aria-pressed="${b}"`, nm = LOOKS[nature(p)];
    $('dlg').innerHTML = `<div class="in lk"><div class="row"><h2 class="g">Pedalın görünümü</h2><button data-x>Kapat</button></div><div class="lkg"><div class="lkp">${yuzOf(p) ? yuzOn(p) : `<article class="ped on ${l.g}" style="${faceOf(p).style};--n:3">${faceOf(p, `<span class="led"></span><div class="kn">${[.7, .35, .55].map(t => `<div class="knob">${knobSvg(t, l.k)}</div>`).join('')}</div>`).body}<span class="foot" aria-pressed="true"></span></article>`}</div><div class="lks">
<section><h3>Gövde biçimi</h3><div class="fm">${[['', 'Otomatik'], ...Object.entries(FORMS)].map(([k, n]) => `<button data-g="${k}" ${on((q.g || '') === k)}>${n}</button>`).join('')}</div></section>
<section><h3>Yazı tipi</h3><div class="fl"><button data-f="" ${on(!q.f)}><b style='${faceCss(nm[0])}'>${esc(p.name)}</b><small>Otomatik</small></button>${Object.keys(FACE).map(f => { const s = FACE_TR[f], u = s && s[0].test(p.name) ? s[1] : f; return `<button data-f="${f}" ${on(q.f === f)}><b style='${faceCss(u)}'>${esc(p.name)}</b><small>${FACE[f][0]}</small></button>`; }).join('')}</div></section>
<section><h3>Gövde rengi</h3><div class="sws">${[...new Set([...PCOL, LOOKS[nature(p)][3], p.color])].map(c => `<button class="sw" data-c="${c}" style="background:${c}" aria-label="Renk ${c}" ${on(c === p.color)}></button>`).join('')}<label class="cc">Başka renk <input type="color" value="${p.color}"></label></div></section>
<section><h3>Düğmeler</h3><div class="kl">${[['', 'Otomatik'], ...Object.entries(KNOBS)].map(([k, n]) => `<button data-kn="${k}" ${on((q.k || '') === k)}>${knobSvg(.65, k || yuzOf(p)?.k || nm[1])}<small>${n}</small></button>`).join('')}</div></section>
<section><h3>Yüz çizimi</h3><div class="kl">${[['', ['Otomatik']], ...Object.entries(ARTS)].map(([k, a]) => `<button data-ar="${k}" ${on((q.a || '') === k)}>${artSvg(k || nm[2])}<small>${a[0]}</small></button>`).join('')}</div></section></div></div></div>`;
    dlg(); fitNames($('dlg')); };
  const upd = () => { const y = $('dlg').querySelector('.lks')?.scrollTop, z = $('dlg').scrollTop, fx = $('dlg').querySelector('.fl')?.scrollTop; lookClean(p); commit(); board(); sub(); $('dlg').querySelector('.lks').scrollTop = y; $('dlg').querySelector('.fl').scrollTop = fx; $('dlg').scrollTop = z; bind(); };
  const bind = () => { $('dlg').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.x !== undefined) return; const d = b.dataset; if (d.c) p.color = d.c; else p.look = { ...p.look, ...(d.f !== undefined ? { f: d.f } : d.g !== undefined ? { g: d.g } : d.kn !== undefined ? { k: d.kn } : { a: d.ar }) }; upd(); }; $('dlg').querySelector('input[type=color]').onchange = e => { p.color = e.target.value; upd(); }; };
  $('dlg').classList.add('big'); $('dlg').addEventListener('close', () => $('dlg').classList.remove('big'), { once: true }); sub(); bind();
}
/* Araç çubuğu simgeleri */
const IC = { undo: 'M8 5L3.500 9.500L8 14M4 9.500H13.500A4.500 4.500 0 0 1 13.500 18.500H9', redo: 'M14 5L18.500 9.500L14 14M18 9.500H8.500A4.500 4.500 0 0 0 8.500 18.500H13', left: 'M13.500 5L7 11L13.500 17', right: 'M8.500 5L15 11L8.500 17', copy: 'M8 8H18V18H8ZM5 14H4V4H14V5', save: 'M5 4H17V18L11 14L5 18Z', del: 'M4 6H18M8 6V4H14V6M6 6L7 18H15L16 6M9.500 9.500V14.500M12.500 9.500V14.500', rot: 'M17.500 11A6.500 6.500 0 1 1 14.500 5.500M14.500 2.500V6H11', flip: 'M11 3V19M8 6L3 16H8ZM14 6L19 16H14Z', minus: 'M5 11H17', plus: 'M5 11H17M11 5V17', fit: 'M4 8V4H8M14 4H18V8M18 14V18H14M8 18H4V14', up: 'M5 13.500L11 7.500L17 13.500', down: 'M5 8.500L11 14.500L17 8.500', look: 'M15 4L18 7L9 16L5 17L6 13Z' };
const ic = n => `<svg class="ic" viewBox="0 0 22 22" aria-hidden="true"><path d="${IC[n]}"/></svg>`;

