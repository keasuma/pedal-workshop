# Geliştirme notları

Tarayıcıda çalışan gitar efekt tasarım uygulaması. `dist/pedal-workshop.html` tek başına çalışır (Chrome ya da Edge).

- `src/engine.js`: ses motoru. Devreler düğüm analizi ve örnek başına Newton çözümüyle, dijital bloklar doğrudan DSP ile çalışır.
- `src/models.js`: parça modelleri (yeni parça buraya eklenir)
- `src/worklet.js`: AudioWorklet kabuğu ve yedek yol
- `src/netlist.js`: şemadan net listesi
- `src/library.js`: hazır devreler ve dijital efektler
- `src/ui.js`, `src/style.css`, `src/index.tpl.html`: arayüz

Derleme: `node build.js`
Test: `node test/engine.test.js && node test/parts.test.js && node test/library.test.js` (önce derle); arayüz testi Playwright ister: `node test/shots.js`

Yazı tipi: Barlow (SIL OFL, `fonts/OFL.txt`).

## Windows programı

`masaustu/` Electron kabuğudur. `npm install`, sonra `npm start` ile çalışır. `npm run dist` kurulum dosyasını üretir; bunun için NSIS'in `makensis` komutu gerekir.

## 1.2.0 ile gelenler
- `src/ui2.js`: ses kartı ışığı, ASIO, A/B, tolerans, kabin IR, paralel yol, looper, metronom, MIDI, yapım penceresi (`ui.js` içine gömülür)
- `src/yapim.js`: malzeme listesi ve delikli plaket yerleşimi
- `test/extra.test.js`, `test/yapim.test.js` (node), `test/ozellik.js` (Playwright)
- `masaustu/asio-host.js`: ASIO sesi ayrı süreçte çalışır. `masaustu/native/`: audify 1.10.1 (MIT, RtAudio) Windows ikilisi ve MSVC çalışma zamanı DLL'leri.
- Linux'ta hazır audify ikilisi Electron içinde çöker (boyutlu delete); sınama için `PEDAL_AUDIFY` ile sahte modül verilir.
- ASIO SDK GPLv3 ya da Steinberg lisanslıdır. Programı başkalarına dağıtmadan önce lisansa bakılmalı.

## 1.3.0
- `src/kilavuz.js`: program içi kullanım kılavuzu ve ses sorunları; `test/ozellik.js` içinde sınanır.

## 1.4.0
- `src/gorunum.js`: her pedalın yazı tipi, düğmesi, yüz çizimi ve rengi; "Görünüm" penceresi. `node test/gorunum.js` ile sınanır.
- `fonts/pedal/`: pedal yüzlerinin yazı tipleri ve lisansları (`LISANS.txt`, SIL OFL 1.1 ve Apache 2.0).

## 1.5.0
- `src/modeller2.js`: ek transistör, op-amp ve amfi modelleri (toplam 492). `src/aciklama.js`: fareyle açılan açıklamalar ve model listesi. `node test/parts.test.js`, `node test/aciklama.js` ile sınanır.

## 1.5.1
- `node test/duzen.js`: bütün pedal, liste ve pencerelerde kayma, taşma ve üst üste binme denetimi (dört ekran boyutu; `HIZLI=1` tek boyut).

## 1.5.2
Kurulum, kurulu programın klasörünü bulur (kayıt defteri, yoksa Belgeler\Pedal Atolyesi) ve orada günceller; klasör sayfasında gösterir. Program kodu 1.5.1 ile aynıdır. Kurulum, wine altında ilk kurulum, yerinde güncelleme, eksik kayıt, `/D=` ve kaldırma durumlarıyla denendi.

## 1.6.0
41 yeni hazır pedal (12 devre, 29 dijital; toplam 69), her birinin kendi yazı tipi ve çizimi var. Pedal ekle penceresinde tür düğmeleri ve arama (`LIB.CATS`, `LIB.CAT`). Amfiler pedaldan büyük, çıtalı gövdeli ve pencereli; pencerede devredeki lambalar ve güç entegreleri çizilir (`winSvg`). Kabinler hoparlörleriyle çizilir. `b.ad`: dijital blok düğmesinin pedaldaki adı. `look.g`: gövde biçimi.

## 1.6.1
Hazır pedalların adları orijinal ya da yaygın İngilizce adları oldu. `LIB.OLD` eski adı yenisine çevirir: eski kayıtlar açılırken adı elle değiştirilmemiş pedallar yeni adını alır, aramada eski Türkçe ad da bulunur. Sınama: `node test/adlar.js`.

## 1.7.0
Dokuz yeni dijital amfi: Tweed Combo, Class A Combo, Twin Clean, Hot Rod Lead, Jazz Amp, Rectifier Head, Doom Stack, Acoustic Amp, Stereo Amp. Yüzleri geçici ve sadedir; asıl tasarımları ayrıca yapılıyor. Ses motoruna `tube` (besleme çökmeli lamba katı), `tone` (Yeh 2006, üç düğmeli pasif ton katı) blokları ve altı kabin eğrisi eklendi; kabinler gerçek kayıt değildir. `b.rg` düğmenin aralığını, `b.o.side` bloğun hangi kanala uygulanacağını belirler. İki kanal aynıyken kırpma bir kez hesaplanır. Sınama: `node test/amfi.test.js`.

## 1.8.0
- `src/amfiyuz.js`: 18 amfinin onaylanan yüzleri (`YUZ`), 588 x 288. Çizim kaynağı: tasarimlar/pedal-baglama/gen9.js. Düğme sayısı değişirse yerler yeniden dağıtılır, sığmazsa eski amfi gövdesine dönülür. Rengi elle değiştirilen amfide kumaş ve yazılar renge uyar.
- Normal sesli dokuz amfinin altındaki şerit kabini seçer (`kabin`, `kabGec`). Dijital amfide ilk kabin bloğunu, devrede `p.cab` ({ t, lv }) değerini değiştirir; motorda `CircuitFx` ardında çalışır. Eski kayıtlarda `cab` yoktur, sesleri değişmez.
- Pedal yüzündeki yazılar İngilizce (`LIB.ETIKET`, `LIB.YUZAD`); eski kayıtlar açılırken çevrilir, kullanıcının kendi pedalındaki adlara dokunulmaz. Sınama: `node test/amfiyuz.js`.

## 1.9.0
`src/surumler.js`: Ayarlar penceresi ve güncelleme notları (`SURUM`). Her yeni sürümde listenin başına not eklenir; numara `masaustu/package.json` ve `kurulum.nsi` ile aynı değilse `build.js` hata verip durur. Sınama: `node test/ayarlar.js`.

## 1.10.0
`src/enstruman.js`: gitardan enstrüman. `Notalar` çalınan notaları tanır: `Ozet` perde resmi çıkarır, `Ag` (küçük sinir ağı, ağırlıkları `src/notaagi.js`) hangi notaların çaldığını söyler; eğitim ve gerçek gitar ölçümü `arac/nota-egitim/`, `Tel` ve `Ses` sesleri üretir, `enst` bloğu bunları karıştırır. Çıkışlar: `par.n` 1 ile 3 arası, `par.a/b/c` seviye, `pa/pb/pc` yön, `ma/mb/mc` susturma; pedalın yeri `ln` (0 önce, 1, 2 ve 4 çıkışlar, 3 birleşince). Pedallar düz çizilir. Üst menü çubuğu sayfada (`#mbar`). Sınama: `node test/enstruman.test.js`.

## 1.11.0
Solo keman, viyola, çello (`GOVDE`: gövde çınlamaları). `src/enstyuz.js`: sekiz enstrümanın onaylanan yüzleri (`ENS`), sınama `node test/enstyuz.js`. Angel Strings listede yok ama `LOOKS` içinde kaldı, eski kayıtlar açılır.

## 1.12.0
İngilizce arayüz. Kaynak Türkçe kalır; `build.js`, `arac/dil.js` (acorn ile ayrıştırır) ve `src/en/` sözlükleriyle İngilizce kopyayı üretip aynı HTML'e koyar. Seçim `localStorage['pedal-dil']`, `globalThis.EN`. Türkçe harfli yeni bir yazının çevirisi yoksa derleme durur: `src/en/arayuz.txt` ya da `metin.txt` içine `Türkçe ⇒ İngilizce` satırı ekle. Parça modeli ve tür adları kayıtlarda Türkçe kalır, ekranda `SCH.ad` ile çevrilir. Ses işçisi hep Türkçe kopyayla çalışır. Sınama: `node test/ingilizce.js`.

## 1.19.0
- Program adı Pedal Workshop oldu. Eski `%APPDATA%\Pedal Atolyesi` klasörü varsa veriler orada kalır; kurulum eski adlı kurulumu tanır ve yerinde günceller. Kayıt defteri anahtarı değişmedi.
- Güncelleme: `masaustu/main.js` (`guncBak`, `guncKur`) GitHub'daki son sürüme bakar. Sınama: `test/guncelleme.js`.

## 1.19.1
- `masaustu/native/audify.node` artık `masaustu/eklenti/derle-audify.sh` ile MinGW'de derlenir; Opus çıkarıldı, MSVC çalışma zamanı DLL'leri gerekmez. ASIO SDK'sı GPLv3 lisanslı 2025 sürümüdür. ASIO SDK'sındaki örnek sürücüyle Wine'da denendi.

## 1.19.2
- Nota yutma: ağ hızlı ve çınlayan ezgi, hızlı değişen iki ve üç ses sahneleriyle (`arac/nota-egitim/gen6.js`, `gen7.js`) yeniden eğitildi; eski ve yeni ağın ağırlıkları ortalandı (`ortala.py`), böylece işlemci yükü aynı kaldı.
- `Notalar.izle`: çalan nota, ağ az emin olsa da gücü 32 ms içinde `PR.yr` katına çıkmışsa yeniden vurulmuş sayılır. `Enstruman.tus`: süren seslerde yeniden vuruş kısa boşluk ve vurguyla duyulur.
- Ölçüm: `arac/nota-egitim/bm3.js` (`TOHUM` başka sahneler üretir), karar eşikleri için `ayar3.js`.

## 1.19.3
- `Engine.ped`: seçili pedal kapalıyken prob konmuşsa devre yalnız ölçüm için çalışır, çıkışı zincire karışmaz. Sınama: `node test/prob.js`, masaüstünde `xvfb-run -a node test/prob.js masa`.

## Yeni sürüm yayımlama
1. Numarayı `masaustu/package.json` ve `masaustu/kurulum.nsi` içinde artır, `src/surumler.js` listesinin başına notunu, `src/en/metin.txt` dosyasına çevirisini ekle.
2. `cd masaustu && npm install && npm run dist` çalıştır (NSIS'in `makensis` komutu gerekir; Linux'ta Wine da gerekir).
3. GitHub'da `v1.20.0` biçiminde etiketle bir Release aç ve `masaustu/dist/Pedal-Workshop-Setup.exe` dosyasını adını değiştirmeden ekle. Taslak ve ön sürümler programda görünmez.

Kurulu programlar açılışta yeni sürümü görür. Dosyanın SHA-256 özetini GitHub kendisi üretir, program indirdiği dosyayı bununla karşılaştırır.
