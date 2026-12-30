# Pedal Workshop

Gitarını bilgisayara bağla, kendi pedalını tasarla, canlı çal. Windows için ücretsiz ve açık kaynaklı gitar efekt programı.

*Design your own guitar pedals from circuit components or digital blocks and play them live. The program is available in Turkish and English (Ayarlar > Genel > Dil).*

![Pedal Workshop](onizleme.png)

## İndirme

[Son sürümü indir](https://github.com/keasuma/pedal-workshop/releases/latest/download/Pedal-Workshop-Setup.exe) ve çalıştır. Yönetici izni gerekmez.

Program imzalı olmadığı için Windows "bilinmeyen yayımcı" uyarısı gösterebilir. Bu durumda "Ek bilgi", sonra "Yine de çalıştır" seçilir.

Yeni sürüm çıkınca program haber verir; Ayarlar > Genel bölümündeki **Güncelle** düğmesi indirip kurar. Pedallar ve ayarlar korunur.

## Neler yapar

- Direnç, kapasitör, transistör, lamba ve op-amp gibi 492 parça modeliyle devre çizip sesini canlı duyma
- Dijital bloklarla efekt tasarlama
- 89 hazır pedal, amfi ve enstrüman; gitarla piyano, keman, koro, trompet çalma
- ASIO, WASAPI özel mod ve JACK ile düşük gecikme
- Osiloskop, spektrum ve frekans yanıtı grafikleri
- Looper, metronom, MIDI ile ayak kontrolü, kabin sesi (IR) yükleme, bir ile üç arası çıkış
- Tasarlanan devre için malzeme listesi ve delikli plaket yerleşimi

## Kaynaktan derleme

Node.js 22 ile:

```
node build.js                 # dist/pedal-workshop.html
cd masaustu
npm install
npm start                     # programı açar
npm run dist                  # kurulum dosyası; NSIS (makensis) gerekir
```

Dosya düzeni, sınamalar ve yeni sürüm yayımlama adımları: [belgeler/gelistirme.md](belgeler/gelistirme.md)

## Lisans

GNU GPL v3, bkz. [LICENSE](LICENSE). Üçüncü taraf bileşenler: [belgeler/ucuncu-taraf.md](belgeler/ucuncu-taraf.md).

Hazır pedallarda geçen marka ve model adları sahiplerine aittir, yalnız hangi sesten esinlenildiğini anlatır. Bu proje o firmalarla bağlantılı değildir.
