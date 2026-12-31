/* Ayarlar penceresi ve güncelleme notları. Her yeni sürümde SURUM'un başına o sürümün notu eklenir;
   en üstteki numara masaustu/package.json ve kurulum.nsi ile aynı değilse build.js durur. */
/* Hazır ama henüz yayımlanmamış değişiklikler: yeni sürüm numarası verilirken SURUM'un başına taşınır ve burası boşaltılır. Programda görünmez. */
const SIRADA = [];
const SURUM = [
  ['1.19.3', '31 Aralık 2026', 'Prob kapalı pedalda da çalışır', [
    'Pedal kapalıyken prob düz çizgi gösteriyordu. Artık pedal açık olsaydı göreceğin dalgayı gösterir ve pedalın kapalı olduğunu yazar; sesin değişmez.',
    'Prob dalgası kendi boyuna göre çizilir, küçük sinyaller de görünür. Yanındaki değer artık yalnız probun gerilimidir; önceden giren sinyal daha büyükse onu yazıyordu.']],
  ['1.19.2', '31 Aralık 2026', 'Enstrümanlar daha az nota kaçırır', [
    'Gitarda aynı anda birkaç nota çalarken ya da notaları hızlı değiştirirken saksofon, keman, koro gibi enstrümanlar nota yutuyordu. Nota tanıma yenilendi; denemelerde yutulan notalar yarıdan aza indi.',
    'Aynı notaya yeniden vurunca nefesli, yaylı, koro ve org sesleri artık yeniden vurgulanır; önceden ses kesintisiz sürdüğü için yeni vuruş zor duyuluyordu.']],
  ['1.19.1', '31 Aralık 2026', 'Ses eklentisi yenilendi', [
    'ASIO ses eklentisi yeniden derlendi; Microsoft\'un ek çalışma dosyaları artık gerekmiyor ve paketten çıktı.',
    'Eksik lisans metinleri eklendi, hepsi Lisanslar klasöründe toplandı.']],
  ['1.19.0', '31 Aralık 2026', 'Program kendini günceller', [
    'Yeni sürüm çıkınca program haber verir. Ayarlar, Genel bölümündeki Güncelle düğmesi yeni sürümü indirir, kurar ve programı yeniden açar. Pedalların ve ayarların korunur.',
    'Açılışta denetleme aynı yerden kapatılabilir.',
    'Programın adı Pedal Workshop oldu. Kaynak kodu GitHub\'da herkese açık.']],
  ['1.18.1', '29 Aralık 2026', 'ASIO sürücüsü yeniden listede', [
    '1.18.0\'da WASAPI taraması ASIO\'yu engelliyor, ASIO sürücüsü Sürücü listesinden kayboluyordu. Düzeltildi; artık bir sürücü yolu bozulsa da öbürleri listede kalır.',
    'Sürücü hataları bilgisayarındaki bir günlük dosyasına yazılır. Dosya hiçbir yere gönderilmez.']],
  ['1.18.0', '29 Aralık 2026', 'WASAPI özel mod ve JACK', [
    'Sürücü listesine WASAPI özel mod geldi. ASIO sürücüsü olmayan kartlarda gecikmeyi azaltır, ayrıca bir şey kurmak gerekmez. Çalarken öteki programların sesi o karttan çıkmaz.',
    'Bilgisayarda JACK kuruluysa listede o da çıkar; sesi başka programlara, örneğin bir kayıt programına taşır.',
    'Kartın ASIO sürücüsü varsa en iyisi yine odur.']],
  ['1.17.0', '29 Aralık 2026', 'Bütün ses kartlarıyla çalışır', [
    'Takılan ses kartı kendiliğinden tanınır; Windows\'un ya da ASIO\'nun gösterdiği her kart seçilebilir.',
    'Gitarın takılı olduğu giriş seçilebilir. İkiden çok çıkışı olan kartta çıkış çifti de seçilir.',
    'USB\'li gitar amfileri ve gitar işlemcileri de ses kartı olarak kullanılabilir. Giriş listesinde temiz gitar kanalı yazar ve çoğunda kendiliğinden seçilir.',
    'Örnekleme hızı seçimi geldi. Otomatik çoğu kart için en iyisidir; 88,2 ve 96 kHz işlemciyi yaklaşık iki kat yorar.',
    'Kart seçilen tampon boyunu kabul etmezse program bir büyüğünü kendisi dener.']],
  ['1.15.1', '29 Aralık 2026', 'Enstrümanlar yeniden çalıyor', [
    'Windows (standart) sürücüsüyle çalışırken enstrüman pedalları ses vermiyor, gitarı olduğu gibi geçiriyordu. Düzeltildi.',
    '1.15.0 açılışta ASIO sürücülerini aramıyordu, bu yüzden Sürücü kutusu kayboluyordu. Artık açılışta aranır ve son seçtiğin sürücü kendiliğinden seçilir.']],
  ['1.15.0', '29 Aralık 2026', 'Daha hafif, daha hızlı, daha doğru notalar', [
    'Devre pedalları işlemciyi çok daha az yorar: lambalı amfilerde yük yaklaşık yarıya, Big Muff\'ta üçte ikiye indi. Sesleri değişmedi.',
    'Ses kartı penceresine Otomatik tampon geldi. ASIO\'da 64 ile başlar; ses takılırsa çalmayı kesmeden tamponu kendisi büyütür.',
    'Enstrüman pedallarının nota tanıması yenilendi: çalışın gidişini izler ve gerçek elektro gitar kayıtlarıyla eğitildi. Aynı notaya üst üste vurunca vuruşların çoğu artık duyulur, notalar biraz daha erken gelir, fazladan notalar azaldı.']],
  ['1.14.0', '29 Aralık 2026', 'Trompet, trombon ve saksofon', [
    'Trumpet, Trombone ve Saxophone pedalları geldi. Üçünün de kendi sesi ve kendi yüzü var. Hazır pedal sayısı 89 oldu.',
    'Nota tanıma daha çok gitar sesiyle yeniden eğitildi; hızlı çalışta yanlış nota azaldı.']],
  ['1.13.1', '29 Aralık 2026', 'Enstrümanlar daha hızlı', [
    'Enstrüman pedalları notaları çok daha çabuk tanır; birlikte ve art arda çalınan notalar zamanında duyulur.',
    'Koro, yaylılar, keman, viyola ve çello daha çabuk başlar.',
    'Ses kartı program açıldıktan sonra takılınca da ASIO sürücüsü listeye gelir. Gelmezse Ses kartı penceresi nedenini yazar.',
    'ASIO ile çalarken kısa bir takılmadan sonra gecikme artmış kalmaz.']],
  ['1.13.0', '29 Aralık 2026', 'Bir, iki ya da üç çıkış', [
    'Çıkış sayısını eksi ve artı düğmeleriyle 1 ile 3 arasında değiştirebilirsin.',
    'Ses ayrılmadan önceye pedal koyabilirsin; bu pedal bütün çıkışlara ortak olur.',
    'Her çıkışa ayrı pedal, çıkışlar birleştikten sonraya da ortak pedal koyabilirsin.',
    'Çıkış sayısını azaltınca pedalların silinmez, kapatılıp önceki çıkışa taşınır.']],
  ['1.12.0', '29 Aralık 2026', 'İngilizce seçeneği', ['Program artık İngilizce de kullanılabilir: Ayarlar, Genel, Dil. Menüler, parça açıklamaları, kılavuz ve bu notlar da çevrilir. Kayıtlı pedalların değişmez.', 'Enstrüman pedallarında ayak düğmesi ve ışığı ortalandı.', 'Orchestra pedalı kırmızı perdeli, oval sahneli ve spot ışıklı yeni bir yüz aldı.']],
  ['1.11.0', '29 Aralık 2026', 'Keman, viyola, çello ve yeni enstrüman yüzleri', ['Violin, Viola ve Cello pedalları geldi. Üçünün de sesi ayrı, titreşimi Vibrato düğmesiyle ayarlanır. Hazır pedal sayısı 86 oldu.', 'Sekiz enstrüman pedalının her biri kendi enstrümanını gösteren yeni bir yüz aldı.', 'Angel Strings listeden kalktı; kayıtlı olanlar çalışmaya devam eder.']],
  ['1.10.0', '29 Aralık 2026', 'Gitardan piyano, arp ve koro', ['Yeni "Enstrüman" türü: Grand Piano, Concert Harp, Heavenly Choir, Cathedral Organ, Angel Strings ve Orchestra. Gitarda çaldığın notaları ve akorları bu enstrümanlarla çalar. Hazır pedal sayısı 84 oldu.', 'Orchestra pedalında altı enstrümanı istediğin oranda karıştırabilirsin.', '"İki çıkışa ayır" düğmesi gitarı iki ayrı çıkışa böler, ikisi aynı hoparlörden çalar. Çıkışları ayrı ayrı susturabilir ya da tek başına dinleyebilirsin.', 'Bütün pedallar, düğmeler, ayak butonları ve ışıklar amfiler gibi düz (2D) çiziliyor; parlama ve gölgeler kalktı.', 'Üstteki beyaz çubuğun sağ ucunda sürüm numarası yazıyor. Tıklayınca güncelleme notları açılıyor.']],
  ['1.9.0', '26 Aralık 2026', 'Ayarlar ve güncelleme notları', ['Üst çubuğa Ayarlar düğmesi geldi: görünüm, ses kartı ve MIDI ayarlarına buradan da ulaşılır.', 'İlk sürümden bugüne bütün güncelleme notları Ayarlar\'da duruyor.']],
  ['1.8.0', '26 Aralık 2026', '18 amfinin yeni görünümü', ['18 amfinin her biri kendine özgü bir ön yüz aldı.', 'Dokuz amfinin altındaki şerit kabini değiştirir, Level düğmesi gürlüğünü ayarlar.', 'Pedal, amfi ve kabinlerin üstündeki yazılar İngilizce oldu: Gain, Volume, Treble gibi. Kendi pedallarına verdiğin adlar değişmez.', 'Kayıtlı zincirler aynı sesle açılır.']],
  ['1.7.0', '26 Aralık 2026', 'Dokuz yeni amfi sesi', ['Tweed Combo, Class A Combo, Twin Clean, Hot Rod Lead, Jazz Amp, Rectifier Head, Doom Stack, Acoustic Amp ve Stereo Amp eklendi. Hazır pedal sayısı 78 oldu.', 'Altı yeni kabin sesi geldi.']],
  ['1.6.1', '26 Aralık 2026', 'İngilizce pedal adları', ['Bütün hazır pedal, amfi ve kabinler orijinal ya da yaygın İngilizce adını aldı.', 'Eski Türkçe adla arama da çalışır.']],
  ['1.6.0', '26 Aralık 2026', '41 yeni pedal', ['Hazır pedal sayısı 69 oldu.', 'Amfiler büyüdü, kabinlerde hoparlörler göründü.', '"Pedal ekle" penceresine tür düğmeleri ve arama geldi.']],
  ['1.5.2', '25 Aralık 2026', 'Yerinde güncelleme', ['Kurulum, programın kurulu olduğu klasörü bulur ve orada günceller.']],
  ['1.5.1', '25 Aralık 2026', 'Kayma düzeltmeleri', ['Yazı ve düğme kaymaları düzeltildi.', 'Güç amfileri tek başlıkta toplandı.']],
  ['1.5.0', '25 Aralık 2026', 'Daha çok parça ve açıklamalar', ['Yeni transistör, op-amp ve güç amfisi modelleriyle parça modeli sayısı 492 oldu.', 'Fareyle bir parçanın üstüne gelince açıklaması açılır.']],
  ['1.4.1', '25 Aralık 2026', 'Sade bağlantı çizgisi', ['Pedalların arasındaki kabloların yerine düz bir çizgi geldi.']],
  ['1.4.0', '25 Aralık 2026', 'Yeni tasarım', ['Program koyu ve sade bir görünüm aldı.', 'Her pedalın kendi yazı tipi, düğmesi ve çizimi oldu.', 'Kendi pedalının yüzünü değiştirebileceğin "Görünüm" penceresi geldi.']],
  ['1.3.0', '25 Aralık 2026', 'Kullanım kılavuzu', ['F1 ile açılan kılavuz ve ses sorunlarının çözümleri eklendi.']],
  ['1.2.0', '25 Aralık 2026', 'Ses kartı ışığı ve sekiz yeni özellik', ['Ses kartının bağlı olup olmadığını gösteren ışık ve ses kartı ayarları geldi.', 'Looper ve metronom, MIDI ile ayak kontrolü, paralel yol eklendi.', 'Kabin sesi (IR) yükleme, A/B karşılaştırma ve parça toleransı eklendi.', 'Malzeme listesi ve delikli plaket yerleşimi eklendi.', 'Daha düşük gecikme için ASIO desteği eklendi.']],
  ['1.1.0', '25 Aralık 2026', '261 parça modeli', ['Op-amp, güç amfisi, pil, lamba, hoparlör, trafo ve başka parçalar eklendi.']],
  ['1.0.0', '25 Aralık 2026', 'İlk sürüm', ['Devre çizerek ya da dijital blokları dizerek efekt tasarlama.', 'Canlı gitar girişi, osiloskop, spektrum ve frekans yanıtı grafikleri.', 'Tarayıcı gerektirmeyen Windows programı.']],
];
/* Güncelleme (yalnız Windows programında): durum GN'de durur, Ayarlar açıksa yazısı yenilenir */
let GN = { d: '' }, gnCiz = () => {}; const gnOto = () => { try { return localStorage.getItem('pedal-gunc') !== '0'; } catch (e) { return true; } };
const gnYazi = () => ({ bak: 'Denetleniyor…', guncel: 'En yeni sürümü kullanıyorsun.', var: `Yeni sürüm var: ${GN.v}`, iniyor: `İndiriliyor: %${GN.p || 0}`, kur: 'Kuruluyor. Program birazdan yeniden açılacak.', hata: 'Güncellemeye ulaşılamadı. İnternet bağlantını denetleyip yeniden dene.' }[GN.d] || '');
const gnYap = o => { GN = { ...GN, ...o }; if (GN.d === 'var') { $('surum').textContent = `Yeni sürüm: ${GN.v}`; $('surum').classList.add('yeni'); } gnCiz(); };
async function gnBak(elle) { if (['bak', 'iniyor', 'kur'].includes(GN.d)) return; gnYap({ d: 'bak' }); const r = await N8.guncBak(); gnYap(r.d === 'hata' && !elle ? { d: '' } : r); if (r.d === 'var' && !elle) toast(`Yeni sürüm var: ${r.v}. Ayarlar'dan güncelleyebilirsin.`); }
async function gnKur() { try { localStorage.setItem('pedal-rig', JSON.stringify(rig)); localStorage.setItem('pedal-mine', JSON.stringify(mine)); } catch (e) {} gnYap({ d: 'iniyor', p: 0 }); gnYap(await N8.guncKur()); }
function ayarlar(at = 0) {
  const secs = ['Genel', 'Güncelleme notları'], koyu = () => document.documentElement.dataset.theme === 'dark';
  $('dlg').innerHTML = `<div class="in wide ayar"><div class="row"><h2 class="g">Ayarlar</h2><button data-x>Kapat</button></div><div class="gd"><nav>${secs.map((s, i) => `<button data-ay="${i}">${s}</button>`).join('')}</nav><article id="ayb" tabindex="-1"></article></div></div>`;
  dlg(); $('dlg').classList.add('big'); $('dlg').addEventListener('close', () => $('dlg').classList.remove('big'), { once: true });
  const genel = () => {
    $('ayb').innerHTML = `<h3>Genel</h3><div class="ays"><span>Dil / Language</span><button data-dil="tr" lang="tr" aria-pressed="${DIL === 'tr'}">Türkçe</button><button data-dil="en" lang="en" aria-pressed="${DIL === 'en'}">English</button></div><div class="ays"><span>Görünüm</span><button data-tm="dark">Koyu</button><button data-tm="light">Açık</button></div><div class="ays"><span>Ses kartı</span><button data-go="card">Ses kartı ayarlarını aç</button></div><div class="ays"><span>MIDI</span><button data-go="midib">MIDI ayarlarını aç</button></div><div class="ays"><span>Sürüm</span><b>${SURUM[0][0]}</b><button data-not>Bu sürümde neler var?</button></div>${N8 && N8.guncBak ? `<div class="ays"><span>Güncelleme</span><button data-gb>Şimdi denetle</button><button data-gk class="g">Güncelle</button><b data-gy role="status"></b><label class="go"><input type="checkbox" data-go8> Açılışta denetle</label></div>` : ''}`;
    if (N8 && N8.guncBak) { const q = s => $('ayb').querySelector(s); gnCiz = () => { if (!q('[data-gy]')) return; q('[data-gy]').textContent = gnYazi(); q('[data-gk]').hidden = GN.d !== 'var'; q('[data-gb]').hidden = GN.d === 'var'; q('[data-gb]').disabled = ['bak', 'iniyor', 'kur'].includes(GN.d); }; gnCiz(); q('[data-gb]').onclick = () => gnBak(true); q('[data-gk]').onclick = gnKur; q('[data-go8]').checked = gnOto(); q('[data-go8]').onchange = e => { try { localStorage.setItem('pedal-gunc', e.target.checked ? '1' : '0'); } catch (x) {} }; }
    const m = () => $('ayb').querySelectorAll('[data-tm]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.tm === 'dark') === koyu())); m();
    $('ayb').querySelectorAll('[data-tm]').forEach(b => b.onclick = () => { tema(b.dataset.tm); m(); });
    $('ayb').querySelectorAll('[data-dil]').forEach(b => b.onclick = () => { if (b.dataset.dil === DIL) return; try { localStorage.setItem('pedal-dil', b.dataset.dil); localStorage.setItem('pedal-rig', JSON.stringify(rig)); localStorage.setItem('pedal-mine', JSON.stringify(mine)); } catch (e) { return toast('Dil seçimi burada saklanamıyor.'); } stopAll(); location.reload(); });
    $('ayb').querySelectorAll('[data-go]').forEach(b => b.onclick = () => { $('dlg').addEventListener('close', () => $(b.dataset.go).click(), { once: true }); $('dlg').close(); });
    $('ayb').querySelector('[data-not]').onclick = () => show(1);
  };
  const notlar = () => { $('ayb').innerHTML = `<h3>Güncelleme notları</h3>${SURUM.map(([v, t, b, l], i) => `<section class="sur"><div><b>${v}</b><small>${t}</small>${i ? '' : '<small class="simdi">Bu sürüm</small>'}</div><div><h4>${b}</h4><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></div></section>`).join('')}`; };
  const show = i => { [genel, notlar][i](); $('ayb').scrollTop = 0; $('dlg').querySelectorAll('[data-ay]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.ay === i)); };
  $('dlg').querySelectorAll('[data-ay]').forEach(b => b.onclick = () => show(+b.dataset.ay)); show(at);
}
$('ayar').onclick = () => ayarlar();
/* Windows programındaki üst menü çubuğu: menüleri main.js açar, sürüm sağ uçta durur */
if (N8 && N8.dil) N8.dil(DIL);
if (N8 && N8.menu) { $('mbar').hidden = false; $('surum').textContent = 'Sürüm ' + SURUM[0][0]; $('surum').onclick = () => ayarlar(GN.d === 'var' ? 0 : 1); $('mbar').querySelectorAll('[data-mn]').forEach(b => b.onclick = () => { const r = b.getBoundingClientRect(); N8.menu(+b.dataset.mn, r.left, r.bottom); }); }

if (N8 && N8.guncBak) { N8.onGunc(p => { if (GN.d === 'iniyor') gnYap({ p }); }); /* son yüzde, sonuçtan sonra gelebilir */ if (gnOto()) setTimeout(() => gnBak(), 4000); }
