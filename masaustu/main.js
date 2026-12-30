/* Pedal Workshop masaüstü kabuğu */
const { app, BrowserWindow, Menu, protocol, session, dialog, shell, ipcMain, net } = require('electron'), { fork, spawn } = require('child_process'), crypto = require('crypto');
const fs = require('fs'), path = require('path');
/* Programın adı 1.19.0'a kadar Pedal Atolyesi idi: o klasör varsa ayarlar ve pedallar orada kalır */
if (!app.commandLine.hasSwitch('user-data-dir')) { const k = ['Pedal Atolyesi', 'Pedal Workshop'].map(a => path.join(app.getPath('appData'), a)); app.setPath('userData', fs.existsSync(k[0]) ? k[0] : k[1]); }
const HOST = 'app://pedal', FILES = { '/': ['index.html', 'text/html; charset=utf-8'], '/worklet.js': ['worklet.js', 'text/javascript; charset=utf-8'] };
const cfgFile = () => path.join(app.getPath('userData'), 'ses-ayari.json');
let mode = 'normal'; try { mode = JSON.parse(fs.readFileSync(cfgFile(), 'utf8')).mode; } catch (e) {}
/* Ses gecikmesi: Chromium anahtarları yalnızca açılışta verilebilir */
if (mode === 'low') app.commandLine.appendSwitch('audio-buffer-size', '128');
if (mode === 'exclusive') { app.commandLine.appendSwitch('enable-exclusive-audio'); app.commandLine.appendSwitch('audio-buffer-size', '128'); }
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-renderer-backgrounding'); app.commandLine.appendSwitch('disable-background-timer-throttling');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
/* Arayüz dilini sayfa bildirir */
let EN = false; const T = (tr, en) => EN ? en : tr;
let win, child = null, seq = 0; const wait = new Map();
/* Günlük: userData/gunluk.txt. Gerçek Windows'ta çıkan sürücü hataları ve programın neden kapandığı buradan anlaşılır; hiçbir yere gönderilmez */
const LOG = path.join(app.getPath('userData'), 'gunluk.txt'); try { fs.mkdirSync(path.dirname(LOG), { recursive: true }); if (fs.statSync(LOG).size > 3e5) fs.renameSync(LOG, LOG + '.eski'); } catch (e) {}
const gun = (...a) => { try { fs.appendFileSync(LOG, new Date().toISOString() + ' ' + a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ').slice(0, 1500) + '\n'); } catch (e) {} };
process.on('uncaughtExceptionMonitor', e => gun('ANA HATA', e && e.stack || String(e))); process.on('exit', c => gun('kapandı, kod', c));
app.on('render-process-gone', (e, w, d) => gun('sayfa süreci bitti', d)); app.on('child-process-gone', (e, d) => gun('yardımcı süreç bitti', d)); app.on('before-quit', () => gun('çıkış istendi'));
/* Ses süreci çökerse program ayakta kalır. Her sürücü yolu kendi sürecinde: biri bozulunca (ya da COM'u değiştirince) öbürlerini etkilemez */
const yolu = n => n === 'JACK' ? 'jack' : /^WASAPI: /.test(n) ? 'wasapi' : 'asio';
function ac(tur) {
  const c = fork(path.join(__dirname, 'asio-host.js'), [], { serialization: 'advanced', stdio: ['ignore', 'ignore', 'pipe', 'ipc'] }); c.tur = tur; let n = 0; gun(tur, 'süreci açıldı', c.pid);
  c.stderr.on('data', b => { if (n++ < 40) gun(tur, 'stderr:', String(b).trim()); }); c.stderr.on('error', () => {});
  c.on('message', m => { if (m.t === 're') { const f = wait.get(m.id); wait.delete(m.id); if (f) f.ok(m.r); return; } if (m.t === 'dead') gun(tur, 'durdu:', m.m); if (m.t === 'tampon') gun(tur, 'tampon büyüdü:', m.n); if (c === child) { if (m.t === 'dead') acik = false; if (win && !win.isDestroyed()) win.webContents.send('asio', m); } });
  let b = false; const end = (k, s) => { if (b) return; b = true; gun(tur, 'süreci kapandı', c.pid, String(k && k.message || k), String(s || '')); for (const [id, f] of wait) if (f.c === c) { wait.delete(id); f.ok({ err: 'sürücü süreci kapandı' }); } if (child !== c) return; child = null; if (acik && win && !win.isDestroyed()) win.webContents.send('asio', { t: 'dead' }); acik = false; }; c.on('exit', end); c.on('error', end); return c;
}
const ask = (c, m, ms = 15000) => new Promise(ok => { const id = ++seq; wait.set(id, { ok, c }); c.send({ ...m, id }, e => { if (e && wait.delete(id)) ok({ err: e.message }); }); setTimeout(() => { if (wait.delete(id)) { gun(c.tur, 'yanıt vermedi:', m.c); ok({ err: 'sürücü yanıt vermedi' }); c.kill(); } }, ms); });
const bitir = c => new Promise(ok => { if (!c || c.exitCode !== null || c.signalCode) return ok(); c.once('exit', ok); c.kill(); setTimeout(ok, 2000); });
const birak = async () => { const c = child; child = null; await bitir(c); };
/* Güncelleme: GitHub'daki son sürüme bakar. Kullanıcı isteyince kurulum dosyasını indirir, SHA-256 özetini doğrular, programı kapatıp sessizce yerinde kurar; kurulum programı yeniden açar.
   Denetimde kişisel bilgi gönderilmez. PEDAL_GUNC yalnız sınama içindir, paketlenmiş programda okunmaz. */
const DEPO = 'keasuma/pedal-workshop', DOSYA = 'Pedal-Workshop-Setup.exe', GURL = !app.isPackaged && process.env.PEDAL_GUNC || `https://api.github.com/repos/${DEPO}/releases/latest`;
let yeni = null, iniyor = null; const buyuk = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
async function guncBak() {
  try {
    const r = await net.fetch(GURL, { headers: { accept: 'application/vnd.github+json' }, cache: 'no-store', signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json(), m = /^v?(\d+\.\d+\.\d+)$/.exec(j.tag_name), f = (j.assets || []).find(a => a.name === DOSYA), h = f && /^sha256:([0-9a-f]{64})$/.exec(f.digest || ''); if (!m) throw new Error('sürüm numarası okunamadı');
    if (!buyuk(m[1], app.getVersion())) { yeni = null; return { d: 'guncel' }; } if (!h) throw new Error('kurulum dosyası ya da özeti yok');
    yeni = { v: m[1], url: f.browser_download_url, boy: f.size, oz: h[1] }; gun('yeni sürüm', yeni.v); return { d: 'var', v: yeni.v, mb: Math.round(yeni.boy / 1e6) };
  } catch (e) { gun('güncelleme denetlenemedi', String(e && e.message || e)); return { d: 'hata' }; }
}
async function guncKur() {
  const y = yeni; if (!y) return { d: 'hata' }; const f = path.join(app.getPath('userData'), 'guncelleme', DOSYA);
  try {
    fs.mkdirSync(path.dirname(f), { recursive: true }); const r = await net.fetch(y.url, { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const h = crypto.createHash('sha256'), o = await fs.promises.open(f, 'w'); let n = 0, son = -1;
    try { for await (const b of r.body) { h.update(b); await o.write(b); n += b.length; const p = Math.min(100, Math.floor(n / y.boy * 100)); if (p !== son && win && !win.isDestroyed()) win.webContents.send('gunc', son = p); } } finally { await o.close(); }
    if (h.digest('hex') !== y.oz) throw new Error('indirilen dosyanın özeti tutmuyor');
    gun('güncelleme kuruluyor', y.v); await birak(); if (process.platform === 'win32') { const c = spawn(f, ['/S', '/AC', '/D=' + path.dirname(process.execPath)], { detached: true, stdio: 'ignore', windowsVerbatimArguments: true, argv0: '"' + f + '"' }); await new Promise((ok, no) => { c.once('spawn', ok); c.once('error', no); }); c.unref(); }
    setTimeout(() => app.quit(), 300); return { d: 'kur' };
  } catch (e) { gun('güncellenemedi', String(e && e.message || e)); try { fs.unlinkSync(f); } catch (e) {} return { d: 'hata' }; }
}
const mine = e => String(e.senderFrame && e.senderFrame.url).startsWith(HOST);
/* Sürücü, takılı olmayan kartı "yok" diye aklında tutabiliyor: ses çalışmıyorken her tarama yeni süreçte yapılır */
let acik = false, son = { names: [] }, tara = null;
const listele = () => { if (acik) return son; return tara = tara || (async () => {
  await birak(); const A = child = ac('asio'), r = await ask(A, { c: 'list', tur: 'asio' }); r.names = r.names || []; r.ek = []; r.kart = r.kart || {};
  const L = await Promise.all(['wasapi', 'jack'].map(async t => { const c = ac(t), x = await ask(c, { c: 'list', tur: t }, 6000); await bitir(c); return x; }));
  for (const x of L) { r.ek.push(...x.names || []); Object.assign(r.kart, x.kart); } gun('liste', { asio: r.names, ek: r.ek, kayit: r.kayit, err: [r.err, ...L.map(x => x.err)] }); return son = r; })().finally(() => { tara = null; }); };
ipcMain.handle('asio', async (e, m) => {
  if (!mine(e) || !['list', 'start', 'stop'].includes(m.c)) return {}; if (m.c === 'list') return listele(); if (tara) await tara;
  if (m.c === 'stop') { acik = false; return child ? ask(child, m) : {}; }
  const t = yolu(m.name); if (!child || child.tur !== t) { await birak(); child = ac(t); } acik = true; const r = await ask(child, m); if (r.err) acik = false; gun('başlat', { name: m.name, buf: m.buf, hz: m.hz, ic: m.ic, oc: m.oc }, r); return r;
});
ipcMain.handle('gunc', (e, k) => { if (!mine(e)) return {}; if (k !== 'kur') return iniyor ? { d: 'iniyor' } : guncBak(); return iniyor = iniyor || guncKur().finally(() => { iniyor = null; }); });
ipcMain.on('asio-msg', (e, m) => { if (mine(e) && child) child.send({ c: 'msg', m }); });
ipcMain.handle('mode', (e, m) => { if (mine(e) && ['normal', 'low', 'exclusive'].includes(m)) setMode(m); return mode; });
ipcMain.handle('sound', e => { if (mine(e) && process.platform === 'win32') shell.openExternal('ms-settings:sound'); });
ipcMain.on('dil', (e, d) => { if (mine(e)) { EN = d === 'en'; menu(); } });
// üst çubuk sayfada çizilir; Windows menü çubuğu sağ uca yazı koyamıyor. Kısayollar uygulama menüsünden çalışmayı sürdürür.
ipcMain.on('menu', (e, i, x, y) => { const m = mine(e) && Menu.getApplicationMenu().items[i], z = win.webContents.getZoomFactor(); if (m && m.submenu) m.submenu.popup({ window: win, x: Math.round(x * z), y: Math.round(y * z) }); });
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
async function setMode(m) {
  if (m === mode) return; fs.mkdirSync(app.getPath('userData'), { recursive: true }); fs.writeFileSync(cfgFile(), JSON.stringify({ mode: m }));
  const r = await dialog.showMessageBox(win, { type: 'info', message: T('Ses ayarı program yeniden açılınca geçerli olur.', 'The audio setting takes effect when the program restarts.'), buttons: [T('Şimdi yeniden başlat', 'Restart now'), T('Sonra', 'Later')], defaultId: 0, cancelId: 1 });
  if (r.response === 0) { app.relaunch({ execPath: process.env.PORTABLE_EXECUTABLE_FILE || process.execPath }); app.quit(); } else { menu(m); }
}
function menu(m = mode) {
  const it = (id, label) => ({ label, type: 'radio', checked: m === id, click: () => setMode(id) });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Program', submenu: [{ label: T('Tam ekran', 'Full screen'), role: 'togglefullscreen' }, { label: T('Yakınlaştır', 'Zoom in'), role: 'zoomIn' }, { label: T('Uzaklaştır', 'Zoom out'), role: 'zoomOut' }, { label: T('Gerçek boyut', 'Actual size'), role: 'resetZoom' }, { type: 'separator' }, { label: T('Çıkış', 'Exit'), role: 'quit' }] },
    { label: T('Ses gecikmesi', 'Audio latency'), submenu: [it('normal', T('Normal (en uyumlu)', 'Normal (most compatible)')), it('low', T('Düşük (128 örnek)', 'Low (128 samples)')), it('exclusive', T('En düşük (özel mod, ses kartını yalnız bu program kullanır)', 'Lowest (exclusive mode, only this program uses the sound card)'))] },
  ]));
}
app.whenReady().then(() => {
  gun('açıldı', app.getVersion(), process.getSystemVersion(), 'gecikme modu', mode);
  protocol.handle('app', req => { const f = FILES[new URL(req.url).pathname]; return f ? new Response(fs.readFileSync(path.join(__dirname, 'app', f[0])), { headers: { 'content-type': f[1] } }) : new Response('', { status: 404 }); });
  const ours = u => String(u || '').startsWith(HOST), s = session.defaultSession, OK = ['media', 'midi', 'midiSysex', 'speaker-selection', 'fullscreen', 'clipboard-sanitized-write'];
  s.setPermissionRequestHandler((wc, p, cb, d) => cb(OK.includes(p) && ours(wc.getURL()) && !(d.mediaTypes || []).includes('video')));
  s.setPermissionCheckHandler((wc, p, origin) => OK.includes(p) && ours(origin));
  menu(); fs.rm(path.join(app.getPath('userData'), 'guncelleme'), { recursive: true, force: true }, () => {});
  win = new BrowserWindow({ width: 1440, height: 940, minWidth: 900, minHeight: 640, show: false, backgroundColor: '#1b1d20', title: 'Pedal Workshop', webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false, preload: path.join(__dirname, 'preload.js') } });
  win.on('close', () => gun('pencere kapatıldı')); win.on('session-end', () => gun('Windows oturumu kapanıyor')); win.on('unresponsive', () => gun('pencere yanıt vermiyor'));
  win.webContents.on('console-message', d => { if (d && (d.level === 'error' || d.level === 3)) gun('sayfa:', String(d.message).slice(0, 400)); });
  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, u) => { if (!ours(u)) e.preventDefault(); });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.loadURL(HOST + '/');
});
app.on('window-all-closed', () => { if (child) child.kill(); app.quit(); });
