# Nota bulucunun eğitimi (1.15.0)
Yollar /tmp/nn, /tmp/gd ve /tmp/bm varsayar; gen4.js vuruş zamanı için eski bir motor kopyası (/tmp/engine112.js) ister.
Sıra: `dec.js` (midi-js-soundfonts: FluidR3_GM MIT, MusyngKite ve FatBoy CC BY-SA 3.0) ve `dec2.py` (CC0 gerçek gitarlar: freepats electric-guitar-FSBS-direct, -clean, spanish-classical-guitar) -> `gen4.js` (300 adımlık sahneler) -> `tr4.py` (torch; eski ağın ağırlıklarıyla başlar) -> `koy4.js` (src/notaagi.js). Kayıtlar yalnız eğitimde kullanılır, programa girmez.
`oz3.js`, `src/enstruman.js` içindeki `Ozet` ile aynı hesabı yapmalı (32 ms önceki görüntüyü tr4.py ekler). Karoryfer gitarları eğitime konmaz: ölçümdeki elektro kayıtlarla aynı kaynaktan olabilir.
`bm.js`: eğitimde kullanılmayan gerçek gitar kayıtlarıyla (npm tonejs-instrument-guitar-electric-wav, -acoustic-mp3) ölçüm. `eski/`: 1.13.1 ve 1.14.0 eğitim dosyaları.

1.19.2: `gen6.js` ve `gen7.js` (hızlı, çınlayan ezgi; hızlı değişen iki ve üç ses) -> `tr6.py` (eski ağdan devam) -> `ortala.py` (1.19.1 ağının yüzde 30'u ile ilk eğitim, sonra ikinci eğitimle yüzde 60 pay) -> `koy4.js`. Ağırlık ortalaması, eğitimde olmayan gitarlarda tek ağdan iyi sonuç verdi. Ölçüm: `bm3.js`, eşik denemesi: `ayar3.js`.
Sonuç (`bm3.js`, iki ayrı tohum): yutulan nota yüzde 6,7 yerine 2,4; fazla nota yüzde 6 yerine 5. Beş, altı sesli dolu akorlarda ise fazladan oktav notası arttı (`bm.js`: yüzde 5,6 yerine 11,8).
