# Nota bulucunun eğitimi (1.15.0)
Yollar /tmp/nn, /tmp/gd ve /tmp/bm varsayar; gen4.js vuruş zamanı için eski bir motor kopyası (/tmp/engine112.js) ister.
Sıra: `dec.js` (midi-js-soundfonts: FluidR3_GM MIT, MusyngKite ve FatBoy CC BY-SA 3.0) ve `dec2.py` (CC0 gerçek gitarlar: freepats electric-guitar-FSBS-direct, -clean, spanish-classical-guitar) -> `gen4.js` (300 adımlık sahneler) -> `tr4.py` (torch; eski ağın ağırlıklarıyla başlar) -> `koy4.js` (src/notaagi.js). Kayıtlar yalnız eğitimde kullanılır, programa girmez.
`oz3.js`, `src/enstruman.js` içindeki `Ozet` ile aynı hesabı yapmalı (32 ms önceki görüntüyü tr4.py ekler). Karoryfer gitarları eğitime konmaz: ölçümdeki elektro kayıtlarla aynı kaynaktan olabilir.
`bm.js`: eğitimde kullanılmayan gerçek gitar kayıtlarıyla (npm tonejs-instrument-guitar-electric-wav, -acoustic-mp3) ölçüm. `eski/`: 1.13.1 ve 1.14.0 eğitim dosyaları.
