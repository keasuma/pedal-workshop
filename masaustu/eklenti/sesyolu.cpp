// Pedal Atölyesi ses yolu eklentisi: WASAPI özel mod ve JACK. Pedal Atölyesi için yazıldı; JACK kitaplığı içinde değildir, kuruluysa çalışırken bulunur.
// Derleme: derle.sh. N-API işlevleri çalışan programdan (Electron ya da node) adıyla alınır, bu yüzden Electron sürümüne bağlı değildir.
#define UNICODE
#define _WIN32_WINNT 0x0A00
#define INITGUID
#include <windows.h>
#include <mmdeviceapi.h>
#include <audioclient.h>
#include <avrt.h>
#include <functiondiscoverykeys_devpkey.h>
#include <ksmedia.h>
#include <atomic>
#include <string>
#include <thread>
#include <vector>
#include <cstdint>
#include <cstring>
#include <cmath>
#include <cstdio>
#include <algorithm>

/* ---- N-API: yalnız gereken bildirimler ---- */
typedef struct E_* env_t; typedef struct V_* val; typedef struct I_* info; typedef struct T_* tsfn_t; typedef struct R_* ref_t; typedef int st;
typedef val (*cb_t)(env_t, info); typedef void (*tscall)(env_t, val, void*, void*); typedef void (*fin_t)(env_t, void*, void*);
#define NAPI(F) \
  F(napi_create_function, (env_t, const char*, size_t, cb_t, void*, val*)) F(napi_set_named_property, (env_t, val, const char*, val)) \
  F(napi_get_named_property, (env_t, val, const char*, val*)) F(napi_get_cb_info, (env_t, info, size_t*, val*, val*, void**)) \
  F(napi_create_object, (env_t, val*)) F(napi_create_array, (env_t, val*)) F(napi_set_element, (env_t, val, uint32_t, val)) \
  F(napi_create_string_utf8, (env_t, const char*, size_t, val*)) F(napi_create_double, (env_t, double, val*)) F(napi_get_value_double, (env_t, val, double*)) \
  F(napi_get_value_string_utf8, (env_t, val, char*, size_t, size_t*)) F(napi_get_boolean, (env_t, bool, val*)) F(napi_get_undefined, (env_t, val*)) \
  F(napi_create_buffer_copy, (env_t, size_t, const void*, void**, val*)) F(napi_get_buffer_info, (env_t, val, void**, size_t*)) \
  F(napi_throw_error, (env_t, const char*, const char*)) F(napi_call_function, (env_t, val, val, size_t, const val*, val*)) \
  F(napi_create_threadsafe_function, (env_t, val, val, val, size_t, size_t, void*, fin_t, void*, tscall, tsfn_t*)) \
  F(napi_call_threadsafe_function, (tsfn_t, void*, int)) F(napi_release_threadsafe_function, (tsfn_t, int)) \
  F(napi_open_handle_scope, (env_t, void**)) F(napi_close_handle_scope, (env_t, void*))
#define D(n, a) static st (*n) a;
NAPI(D)
static bool napiYukle() { HMODULE m = GetModuleHandleW(nullptr), n = GetModuleHandleW(L"node.dll"); bool ok = true;
#define G(f, a) f = (decltype(f))(void*)GetProcAddress(m, #f); if (!f && n) f = (decltype(f))(void*)GetProcAddress(n, #f); ok = ok && f;
  NAPI(G) return ok; }

static std::string u8(const wchar_t* w) { if (!w) return ""; int n = WideCharToMultiByte(CP_UTF8, 0, w, -1, 0, 0, 0, 0); std::string s(n > 0 ? n - 1 : 0, 0); if (n > 1) WideCharToMultiByte(CP_UTF8, 0, w, -1, &s[0], n, 0, 0); return s; }
static std::wstring u16(const std::string& s) { int n = MultiByteToWideChar(CP_UTF8, 0, s.c_str(), -1, 0, 0); std::wstring w(n > 0 ? n - 1 : 0, 0); if (n > 1) MultiByteToWideChar(CP_UTF8, 0, s.c_str(), -1, &w[0], n); return w; }
template <class T> struct P { T* p = nullptr; P() {} P(const P&) = delete; ~P() { sal(); } void sal() { if (p) p->Release(); p = nullptr; } T** operator&() { sal(); return &p; } T* operator->() { return p; } explicit operator bool() const { return p; } };
/* Ana iş parçacığının COM durumuna asla dokunma: ASIO sürücüleri orada tek iş parçacıklı (STA) COM ister. WASAPI çağrıları kısa ömürlü ayrı bir iş parçacığında yapılır;
   süreç boyunca açık tutulan MTA, akışın nesnelerini yaşatır. */
struct Com { bool ok; Com() { ok = SUCCEEDED(CoInitializeEx(nullptr, COINIT_MULTITHREADED)); } ~Com() { if (ok) CoUninitialize(); } };
template <class F> static void mta(F f) { static void* cz = nullptr; if (!cz) { auto g = (HRESULT(WINAPI*)(void**))(void*)GetProcAddress(GetModuleHandleW(L"ole32.dll"), "CoIncrementMTAUsage"); if (g) g(&cz); } std::thread([&] { Com c; f(); }).join(); }

/* ---- Tek üretici, tek tüketici halka (örnek birimi) ---- */
struct Halka { std::vector<float> b; std::atomic<uint64_t> y{0}, o{0}; void boy(size_t n) { b.assign(n, 0); y = 0; o = 0; }
  size_t dolu() const { return size_t(y.load() - o.load()); }
  bool yaz(const float* x, size_t n) { uint64_t w = y.load(); if (dolu() + n > b.size()) return false; for (size_t i = 0; i < n; i++) b[(w + i) % b.size()] = x[i]; y.store(w + n); return true; }
  bool oku(float* x, size_t n) { uint64_t r = o.load(); if (dolu() < n) return false; for (size_t i = 0; i < n; i++) x[i] = b[(r + i) % b.size()]; o.store(r + n); return true; } };

/* ---- Örnek biçimleri ---- */
enum Bicim { F32, S32, S24_32, S24, S16 };
struct Fmt { WAVEFORMATEXTENSIBLE w; Bicim b; };
static Fmt yap(int ch, int fs, Bicim b, bool sade) {
  Fmt f; memset(&f, 0, sizeof f); f.b = b; int kap = b == S16 ? 16 : b == S24 ? 24 : 32, gec = b == S24_32 ? 24 : kap; auto& x = f.w.Format;
  x.nChannels = ch; x.nSamplesPerSec = fs; x.wBitsPerSample = kap; x.nBlockAlign = ch * kap / 8; x.nAvgBytesPerSec = fs * x.nBlockAlign;
  if (sade) { x.wFormatTag = b == F32 ? WAVE_FORMAT_IEEE_FLOAT : WAVE_FORMAT_PCM; return f; }
  x.wFormatTag = WAVE_FORMAT_EXTENSIBLE; x.cbSize = 22; f.w.Samples.wValidBitsPerSample = gec; f.w.dwChannelMask = ch == 1 ? 4 : ch == 2 ? 3 : ch == 4 ? 0x33 : ch == 6 ? 0x3F : ch == 8 ? 0x63F : 0; f.w.SubFormat = b == F32 ? KSDATAFORMAT_SUBTYPE_IEEE_FLOAT : KSDATAFORMAT_SUBTYPE_PCM; return f;
}
static bool bul(IAudioClient* c, int ch, int fs, Fmt& f) { for (int sade = 0; sade < 2; sade++) for (Bicim b : {F32, S32, S24_32, S24, S16}) { if (sade && ch > 2) continue; f = yap(ch, fs, b, sade); if (c->IsFormatSupported(AUDCLNT_SHAREMODE_EXCLUSIVE, &f.w.Format, nullptr) == S_OK) return true; } return false; }
static inline float al(const uint8_t* p, Bicim b) { switch (b) { case F32: { float f; memcpy(&f, p, 4); return f; } case S32: case S24_32: { int32_t v; memcpy(&v, p, 4); return v / 2147483648.f; } case S24: return int32_t((uint32_t)p[0] << 8 | (uint32_t)p[1] << 16 | (uint32_t)p[2] << 24) / 2147483648.f; default: { int16_t v; memcpy(&v, p, 2); return v / 32768.f; } } }
static inline void koy(uint8_t* p, Bicim b, float x) { x = x > 1 ? 1 : x < -1 ? -1 : x == x ? x : 0; switch (b) { case F32: memcpy(p, &x, 4); break; case S32: case S24_32: { int32_t v = (int32_t)std::min(2147483647.0, x * 2147483648.0); if (b == S24_32) v &= ~255; memcpy(p, &v, 4); break; } case S24: { int32_t v = (int32_t)std::min(8388607.0, x * 8388608.0); p[0] = v; p[1] = v >> 8; p[2] = v >> 16; break; } default: { int16_t v = (int16_t)std::min(32767.f, x * 32768.f); memcpy(p, &v, 2); } } }

#ifdef SAHTE
#include "sahte.h"
#endif
/* ---- Listeleme ---- */
static std::string metin(IPropertyStore* s, const PROPERTYKEY& k) { PROPVARIANT v; PropVariantInit(&v); std::string r; if (SUCCEEDED(s->GetValue(k, &v)) && v.vt == VT_LPWSTR) r = u8(v.pwszVal); PropVariantClear(&v); return r; }
struct Uc { std::string id, ad, kart, uc; int ch; std::vector<int> fs; };
static std::vector<Uc> uclar(EDataFlow yon) {
#ifdef SAHTE
  return {yon == eCapture ? Uc{"g", "Hat (Deneme Karti)", "Deneme Karti", "Hat", 4, {44100, 48000}} : Uc{"c", "Hoparlor (Deneme Karti)", "Deneme Karti", "Hoparlor", 2, {44100, 48000}}};
#endif
  std::vector<Uc> r; P<IMMDeviceEnumerator> e; P<IMMDeviceCollection> c; UINT n = 0;
  if (FAILED(CoCreateInstance(CLSID_MMDeviceEnumerator, nullptr, CLSCTX_ALL, IID_IMMDeviceEnumerator, (void**)&e)) || FAILED(e->EnumAudioEndpoints(yon, DEVICE_STATE_ACTIVE, &c)) || FAILED(c->GetCount(&n))) return r;
  for (UINT i = 0; i < n; i++) { P<IMMDevice> d; P<IPropertyStore> s; P<IAudioClient> a; LPWSTR id = nullptr; Uc u; if (FAILED(c->Item(i, &d)) || FAILED(d->GetId(&id))) continue; u.id = u8(id); CoTaskMemFree(id);
    if (SUCCEEDED(d->OpenPropertyStore(STGM_READ, &s))) { u.ad = metin(s.p, PKEY_Device_FriendlyName); u.kart = metin(s.p, PKEY_DeviceInterface_FriendlyName); u.uc = metin(s.p, PKEY_Device_DeviceDesc); }
    if (FAILED(d->Activate(IID_IAudioClient, CLSCTX_ALL, nullptr, (void**)&a))) continue; WAVEFORMATEX* m = nullptr; if (FAILED(a->GetMixFormat(&m)) || !m) continue; int mc = m->nChannels; CoTaskMemFree(m); u.ch = 0;
    for (int ch : {mc, 2, 1}) { u.fs.clear(); for (int fs : {44100, 48000, 88200, 96000}) { Fmt f; if (bul(a.p, ch, fs, f)) u.fs.push_back(fs); } if (!u.fs.empty()) { u.ch = ch; break; } }
    if (u.ch) r.push_back(u); }
  return r;
}

/* ---- JACK: kitaplık çalışırken bulunur ---- */
typedef void jc; typedef void jp; typedef uint32_t jn;
static struct { HMODULE m; jc* (*open)(const char*, int, int*, ...); int (*close)(jc*); jn (*rate)(jc*); jn (*buf)(jc*); int (*proc)(jc*, int (*)(jn, void*), void*); void (*shut)(jc*, void (*)(void*), void*); int (*bufcb)(jc*, int (*)(jn, void*), void*);
  int (*act)(jc*); int (*deact)(jc*); jp* (*reg)(jc*, const char*, const char*, unsigned long, unsigned long); void* (*pbuf)(jp*, jn); const char* (*pname)(const jp*); const char** (*ports)(jc*, const char*, const char*, unsigned long); int (*con)(jc*, const char*, const char*); void (*jfree)(void*); void (*err)(void (*)(const char*)); void (*inf)(void (*)(const char*)); } J;
static void sus(const char*) {}
static bool jackYukle() {
  if (J.m) return true; HMODULE m = LoadLibraryExW(L"libjack64.dll", nullptr, LOAD_LIBRARY_SEARCH_SYSTEM32 | LOAD_LIBRARY_SEARCH_APPLICATION_DIR); wchar_t p[MAX_PATH];
  if (!m) { UINT n = GetWindowsDirectoryW(p, MAX_PATH); if (n && n < MAX_PATH - 20) { wcscat(p, L"\\libjack64.dll"); m = LoadLibraryExW(p, nullptr, LOAD_WITH_ALTERED_SEARCH_PATH); } }
  if (!m) { DWORD n = GetEnvironmentVariableW(L"ProgramFiles", p, MAX_PATH); if (n && n < MAX_PATH - 40) { wcscat(p, L"\\JACK2\\libjack64.dll"); m = LoadLibraryExW(p, nullptr, LOAD_WITH_ALTERED_SEARCH_PATH); } }
  if (!m) return false;
#define K(f, a) J.f = (decltype(J.f))(void*)GetProcAddress(m, "jack_" a)
  K(open, "client_open"); K(close, "client_close"); K(rate, "get_sample_rate"); K(buf, "get_buffer_size"); K(proc, "set_process_callback"); K(shut, "on_shutdown"); K(bufcb, "set_buffer_size_callback"); K(act, "activate"); K(deact, "deactivate"); K(reg, "port_register"); K(pbuf, "port_get_buffer"); K(pname, "port_name"); K(ports, "get_ports"); K(con, "connect"); K(jfree, "free"); K(err, "set_error_function"); K(inf, "set_info_function");
  if (!J.open || !J.close || !J.rate || !J.buf || !J.proc || !J.act || !J.deact || !J.reg || !J.pbuf || !J.pname || !J.ports || !J.con) { FreeLibrary(m); return false; }
  if (J.err) J.err(sus); if (J.inf) J.inf(sus); J.m = m; return true;
}
#define JSES "32 bit float mono audio"
/* bayraklar: 1 giriş, 2 çıkış, 4 fiziksel */
static std::vector<std::string> jackUc(jc* c, unsigned long f) { std::vector<std::string> r; const char** p = J.ports(c, nullptr, JSES, f); if (p) { for (int i = 0; p[i]; i++) r.push_back(p[i]); if (J.jfree) J.jfree(p); } return r; }

/* ---- Akış ---- */
struct Akis {
  bool jack = false; int fs = 0, ni = 1, no = 2, ig = 0, og = 0, ich = 1, och = 2; UINT32 N = 0, Nr = 0; Fmt fi, fo; Halka cik; std::atomic<bool> dur{false}, basla{false}; std::atomic<int> bos{0}; tsfn_t ts = nullptr; std::thread th;
  P<IAudioClient> ci, co; P<IAudioCaptureClient> cap; P<IAudioRenderClient> ren; HANDLE ei = nullptr, eo = nullptr; std::vector<float> gir, tek; size_t girN = 0; uint64_t calinan = 0, bildirilen = 0; double gecikme = 0;
  jc* jk = nullptr; jp *jin[2] = {}, *jout[2] = {};
};
struct Mesaj { int t; size_t n; float* d; char m[96]; }; // 0 giriş bloğu, 1 çalınan blok sayısı, 2 hata
static void yolla(Akis* a, int t, const float* d, size_t n, const char* m = nullptr) { Mesaj* x = new Mesaj{t, n, nullptr, {}}; if (d) { x->d = new float[n]; memcpy(x->d, d, n * 4); } if (m) snprintf(x->m, sizeof x->m, "%s", m); if (napi_call_threadsafe_function(a->ts, x, 0)) { delete[] x->d; delete x; } }
static void jsCagir(env_t e, val f, void*, void* v) { Mesaj* x = (Mesaj*)v; if (e && f) { val u, a[2]; napi_get_undefined(e, &u); napi_create_double(e, x->t, &a[0]); if (x->t == 0) napi_create_buffer_copy(e, x->n * 4, x->d, nullptr, &a[1]); else if (x->t == 1) napi_create_double(e, (double)x->n, &a[1]); else napi_create_string_utf8(e, x->m, (size_t)-1, &a[1]); napi_call_function(e, u, f, 2, a, nullptr); } delete[] x->d; delete x; }
static void girdi(Akis* a, const float* x, size_t kare) { for (size_t i = 0; i < kare; i++) { for (int k = 0; k < a->ni; k++) a->gir[a->girN * a->ni + k] = x ? x[i * a->ni + k] : 0; if (++a->girN == a->N) { yolla(a, 0, a->gir.data(), (size_t)a->N * a->ni); a->girN = 0; } } }
static bool ciktiAl(Akis* a, float* x, size_t kare) { bool ok = a->cik.oku(x, kare * a->no); if (!ok) { memset(x, 0, kare * a->no * 4); a->bos++; } else { a->calinan += kare; uint64_t b = a->calinan / a->N; if (b > a->bildirilen) { yolla(a, 1, nullptr, size_t(b - a->bildirilen)); a->bildirilen = b; } } return ok; }
static const char* hataAdi(HRESULT h) { switch ((unsigned long)h) { case 0x8889000A: return "MESGUL"; case 0x8889000E: return "KAPALI"; case 0x88890008: return "BICIM"; case 0x88890004: return "KOPTU"; case 0x80070005: return "IZIN"; default: static thread_local char b[24]; snprintf(b, sizeof b, "0x%08lX", (unsigned long)h); return b; } }

/* Özel modda aç; hizalama istenirse boyu sürücünün söylediği değerle yeniden dener */
static HRESULT ac(const std::string& id, bool giris, int fs, int& ch, UINT32 buf, Fmt& f, P<IAudioClient>& c, HANDLE ev, UINT32& N) {
#ifdef SAHTE
  HRESULT h; struct { HRESULT Activate(REFIID, int, void*, void** v) { *v = (IAudioClient*)new SC(g); return S_OK; } SK* operator->() = delete; bool g; } sd{giris}, *d = &sd; if (FAILED(h = d->Activate(IID_IAudioClient, 0, nullptr, (void**)&c))) return h; if (!bul(c.p, ch, fs, f)) return 0x88890008;
#else
  P<IMMDeviceEnumerator> e; P<IMMDevice> d; HRESULT h = CoCreateInstance(CLSID_MMDeviceEnumerator, nullptr, CLSCTX_ALL, IID_IMMDeviceEnumerator, (void**)&e); if (FAILED(h)) return h; if (FAILED(h = e->GetDevice(u16(id).c_str(), &d))) return h;
  if (FAILED(h = d->Activate(IID_IAudioClient, CLSCTX_ALL, nullptr, (void**)&c))) return h; if (!bul(c.p, ch, fs, f)) return 0x88890008;
#endif
  REFERENCE_TIME v = 0, k = 0; c->GetDevicePeriod(&v, &k); REFERENCE_TIME t = (REFERENCE_TIME)(1e7 * buf / fs + .5); if (t < k) t = k;
  for (int i = 0; i < 2; i++) { h = c->Initialize(AUDCLNT_SHAREMODE_EXCLUSIVE, AUDCLNT_STREAMFLAGS_EVENTCALLBACK, t, t, &f.w.Format, nullptr); if ((unsigned long)h != 0x88890019 || i) break; UINT32 n = 0; if (FAILED(c->GetBufferSize(&n))) break; t = (REFERENCE_TIME)(1e7 * n / fs + .5); if (FAILED(h = d->Activate(IID_IAudioClient, CLSCTX_ALL, nullptr, (void**)&c))) return h; }
  if (FAILED(h)) return h; if (FAILED(h = c->SetEventHandle(ev))) return h; return c->GetBufferSize(&N);
}
static HRESULT cal(Akis* a, UINT32 n) { BYTE* p;  HRESULT h = a->ren->GetBuffer(n, &p); if (FAILED(h)) return h; int bs = a->fo.w.Format.nBlockAlign, os = bs / a->och; ciktiAl(a, a->tek.data(), n); memset(p, 0, (size_t)n * bs); for (UINT32 i = 0; i < n; i++) for (int k = 0; k < a->no; k++) koy(p + i * bs + (a->og + k) * os, a->fo.b, a->tek[i * a->no + k]); return a->ren->ReleaseBuffer(n, 0); }
static void dongu(Akis* a) {
  Com com; DWORD g = 0; HANDLE mm = AvSetMmThreadCharacteristicsW(L"Pro Audio", &g); if (mm) AvSetMmThreadPriority(mm, AVRT_PRIORITY_CRITICAL); else SetThreadPriority(GetCurrentThread(), THREAD_PRIORITY_TIME_CRITICAL);
  std::vector<float> x; HRESULT h = cal(a, a->Nr); if (SUCCEEDED(h)) h = a->ci->Start(); if (SUCCEEDED(h)) h = a->co->Start(); HANDLE E[2] = {a->ei, a->eo}; int bosluk = 0;
  while (!a->dur && SUCCEEDED(h)) { DWORD w = WaitForMultipleObjects(2, E, FALSE, 200); if (a->dur) break; if (w == WAIT_TIMEOUT) { UINT32 pd; h = a->co->GetCurrentPadding(&pd); if (++bosluk > 10 && SUCCEEDED(h)) h = 0x88890004; continue; } bosluk = 0;
    // iki olay birlikte gelmiş olabilir: ikisine de bak
    bool gi = w == WAIT_OBJECT_0, cx = w == WAIT_OBJECT_0 + 1 || WaitForSingleObject(a->eo, 0) == WAIT_OBJECT_0;
    if (cx) { h = cal(a, a->Nr); if ((unsigned long)h == 0x88890006) h = S_OK; if (FAILED(h)) break; }
    if (gi) for (int t = 0; t < 8; t++) { UINT32 n = 0; BYTE* p; DWORD f; h = a->cap->GetBuffer(&p, &n, &f, nullptr, nullptr); if (h == AUDCLNT_S_BUFFER_EMPTY || SUCCEEDED(h) && !n) { h = S_OK; break; } if (FAILED(h)) break; int bs = a->fi.w.Format.nBlockAlign, os = bs / a->ich; x.resize((size_t)n * a->ni); if (f & AUDCLNT_BUFFERFLAGS_SILENT) std::fill(x.begin(), x.end(), 0.f); else for (UINT32 i = 0; i < n; i++) for (int k = 0; k < a->ni; k++) x[i * a->ni + k] = al(p + i * bs + (a->ig + k) * os, a->fi.b); h = a->cap->ReleaseBuffer(n); girdi(a, x.data(), n); if (FAILED(h)) break; } }
  a->ci->Stop(); a->co->Stop(); if (mm) AvRevertMmThreadCharacteristics(mm); if (FAILED(h) && !a->dur) yolla(a, 2, nullptr, 0, hataAdi(h));
}
static int jackIsle(jn n, void* v) { Akis* a = (Akis*)v; float* o[2]; for (int k = 0; k < a->no; k++) o[k] = (float*)J.pbuf(a->jout[k], n); if (!a->basla || a->dur || n != a->N) { for (int k = 0; k < a->no; k++) memset(o[k], 0, n * 4); return 0; }
  ciktiAl(a, a->tek.data(), n); for (jn i = 0; i < n; i++) for (int k = 0; k < a->no; k++) o[k][i] = a->tek[i * a->no + k];
  const float* x[2]; for (int k = 0; k < a->ni; k++) x[k] = (const float*)J.pbuf(a->jin[k], n); for (jn i = 0; i < n; i++) for (int k = 0; k < a->ni; k++) a->gir[i * a->ni + k] = x[k][i]; yolla(a, 0, a->gir.data(), (size_t)n * a->ni); return 0; }
static void jackKapandi(void* v) { Akis* a = (Akis*)v; if (!a->dur) yolla(a, 2, nullptr, 0, "JACKDURDU"); }
static int jackBoy(jn n, void* v) { Akis* a = (Akis*)v; if (a->N && n != a->N && !a->dur) yolla(a, 2, nullptr, 0, "JACKBOY"); return 0; }

/* ---- JS yüzü ---- */
static Akis* A = nullptr;
static void kapat() { Akis* a = A; A = nullptr; if (!a) return; a->dur = true; if (a->th.joinable()) a->th.join(); if (a->jk) { J.deact(a->jk); J.close(a->jk); } if (a->ei) CloseHandle(a->ei); if (a->eo) CloseHandle(a->eo); if (a->ts) napi_release_threadsafe_function(a->ts, 1); if (a->jack) delete a; else mta([&] { delete a; }); }
static val sayi(env_t e, double d) { val v; napi_create_double(e, d, &v); return v; }
static val yazi(env_t e, const std::string& s) { val v; napi_create_string_utf8(e, s.c_str(), s.size(), &v); return v; }
static double sAl(env_t e, val o, const char* k) { val v; double d = 0; napi_get_named_property(e, o, k, &v); napi_get_value_double(e, v, &d); return d; }
static std::string yAl(env_t e, val o, const char* k) { val v; char b[1024]; size_t n = 0; napi_get_named_property(e, o, k, &v); if (napi_get_value_string_utf8(e, v, b, sizeof b, &n)) return ""; return std::string(b, n); }
static val dizi(env_t e, const std::vector<Uc>& l) { val r; napi_create_array(e, &r); uint32_t i = 0; for (auto& u : l) { val o, f; napi_create_object(e, &o); napi_set_named_property(e, o, "id", yazi(e, u.id)); napi_set_named_property(e, o, "ad", yazi(e, u.ad)); napi_set_named_property(e, o, "kart", yazi(e, u.kart)); napi_set_named_property(e, o, "uc", yazi(e, u.uc)); napi_set_named_property(e, o, "ch", sayi(e, u.ch)); napi_create_array(e, &f); uint32_t k = 0; for (int x : u.fs) napi_set_element(e, f, k++, sayi(e, x)); napi_set_named_property(e, o, "fs", f); napi_set_element(e, r, i++, o); } return r; }
static val jsListe(env_t e, info) { std::vector<Uc> g, c; mta([&] { g = uclar(eCapture); c = uclar(eRender); }); val o; napi_create_object(e, &o); napi_set_named_property(e, o, "gir", dizi(e, g)); napi_set_named_property(e, o, "cik", dizi(e, c)); return o; }
/* JACK kurulu değilse undefined; kurulu ama çalışmıyorsa {fs: 0} */
static val jsJack(env_t e, info) { val o; if (!jackYukle()) { napi_get_undefined(e, &o); return o; } napi_create_object(e, &o); int s = 0; double fs = 0, ni = 2, no = 2, buf = 0; jc* c = A && A->jk ? A->jk : J.open("Pedal Atolyesi", 1, &s); if (c) { fs = J.rate(c); buf = J.buf(c); ni = (double)jackUc(c, 2 | 4).size(); no = (double)jackUc(c, 1 | 4).size(); if (!A || c != A->jk) J.close(c); } napi_set_named_property(e, o, "fs", sayi(e, fs)); napi_set_named_property(e, o, "buf", sayi(e, buf)); napi_set_named_property(e, o, "ni", sayi(e, ni)); napi_set_named_property(e, o, "no", sayi(e, no)); return o; }
static val at(env_t e, const char* m) { kapat(); napi_throw_error(e, nullptr, m); val u; napi_get_undefined(e, &u); return u; }
/* ac({jack, gid, cid, fs, buf, ni, no, ig, og, ich, och}, geriCagri) → {buf, lat} */
static val jsAc(env_t e, info i) {
  size_t n = 2; val v[2], ad, r; napi_get_cb_info(e, i, &n, v, nullptr, nullptr); kapat(); Akis* a = A = new Akis; val o = v[0]; a->jack = sAl(e, o, "jack") != 0; a->fs = (int)sAl(e, o, "fs"); a->ni = std::clamp((int)sAl(e, o, "ni"), 1, 2); a->no = std::clamp((int)sAl(e, o, "no"), 1, 2); a->ig = (int)sAl(e, o, "ig"); a->og = (int)sAl(e, o, "og"); a->ich = (int)sAl(e, o, "ich"); a->och = (int)sAl(e, o, "och"); UINT32 buf = (UINT32)sAl(e, o, "buf");
  if (a->ig < 0 || a->og < 0) return at(e, "BICIM"); napi_create_string_utf8(e, "sesyolu", (size_t)-1, &ad); if (napi_create_threadsafe_function(e, v[1], nullptr, ad, 0, 1, nullptr, nullptr, nullptr, jsCagir, &a->ts)) return at(e, "BICIM");
  if (a->jack) {
    if (!jackYukle()) return at(e, "JACKYOK"); int s = 0; a->jk = J.open("Pedal Atolyesi", 1, &s); if (!a->jk) return at(e, "JACKKAPALI"); a->fs = J.rate(a->jk); a->N = J.buf(a->jk); a->Nr = a->N; a->gir.assign(a->N * 2, 0); a->tek.assign(a->N * 2, 0); a->cik.boy((size_t)a->N * a->no * 16);
    const char* gn[2] = {"giris_1", "giris_2"}; const char* cn[2] = {"cikis_1", "cikis_2"}; for (int k = 0; k < a->ni; k++) if (!(a->jin[k] = J.reg(a->jk, gn[k], JSES, 1, 0))) return at(e, "JACKKAPALI"); for (int k = 0; k < a->no; k++) if (!(a->jout[k] = J.reg(a->jk, cn[k], JSES, 2, 0))) return at(e, "JACKKAPALI");
    J.proc(a->jk, jackIsle, a); if (J.shut) J.shut(a->jk, jackKapandi, a); if (J.bufcb) J.bufcb(a->jk, jackBoy, a); if (J.act(a->jk)) return at(e, "JACKKAPALI");
    auto g = jackUc(a->jk, 2 | 4), c = jackUc(a->jk, 1 | 4); for (int k = 0; k < a->ni; k++) if (size_t(a->ig + k) < g.size()) J.con(a->jk, g[a->ig + k].c_str(), J.pname(a->jin[k])); for (int k = 0; k < a->no; k++) if (size_t(a->og + k) < c.size()) J.con(a->jk, J.pname(a->jout[k]), c[a->og + k].c_str());
    a->gecikme = 2.0 * a->N;
  } else {
    if (a->ig + a->ni > a->ich || a->og + a->no > a->och || a->fs < 8000) return at(e, "BICIM"); a->ei = CreateEventW(nullptr, FALSE, FALSE, nullptr); a->eo = CreateEventW(nullptr, FALSE, FALSE, nullptr); std::string gid = yAl(e, o, "gid"), cid = yAl(e, o, "cid"); HRESULT h = S_OK; mta([&] { h = ac(gid, true, a->fs, a->ich, buf, a->fi, a->ci, a->ei, a->N); if (SUCCEEDED(h)) h = ac(cid, false, a->fs, a->och, buf, a->fo, a->co, a->eo, a->Nr);
    if (SUCCEEDED(h)) h = a->ci->GetService(IID_IAudioCaptureClient, (void**)&a->cap); if (SUCCEEDED(h)) h = a->co->GetService(IID_IAudioRenderClient, (void**)&a->ren); }); if (FAILED(h)) return at(e, hataAdi(h));
    UINT32 m = std::max(a->N, a->Nr); a->gir.assign((size_t)m * 2, 0); a->tek.assign((size_t)m * 2, 0); a->cik.boy((size_t)m * a->no * 16); REFERENCE_TIME l1 = 0, l2 = 0; a->ci->GetStreamLatency(&l1); a->co->GetStreamLatency(&l2); a->gecikme = a->N + a->Nr + (l1 + l2) * 1e-7 * a->fs;
  }
  napi_create_object(e, &r); napi_set_named_property(e, r, "buf", sayi(e, a->N)); napi_set_named_property(e, r, "fs", sayi(e, a->fs)); napi_set_named_property(e, r, "lat", sayi(e, a->gecikme)); return r;
}
static val jsYaz(env_t e, info i) { size_t n = 1; val v, r; void* p = nullptr; size_t b = 0; napi_get_cb_info(e, i, &n, &v, nullptr, nullptr); bool ok = false; if (A && !napi_get_buffer_info(e, v, &p, &b)) { std::vector<float> x(b / 4); memcpy(x.data(), p, x.size() * 4); ok = A->cik.yaz(x.data(), x.size()); } napi_get_boolean(e, ok, &r); return r; }
static val jsBasla(env_t e, info) { if (A && !A->basla) { A->basla = true; if (!A->jack) A->th = std::thread(dongu, A); } val u; napi_get_undefined(e, &u); return u; }
static val jsKapat(env_t e, info) { kapat(); val u; napi_get_undefined(e, &u); return u; }
static val jsBos(env_t e, info) { return sayi(e, A ? A->bos.load() : 0); }
extern "C" __declspec(dllexport) int32_t node_api_module_get_api_version_v1() { return 8; }
extern "C" __declspec(dllexport) val napi_register_module_v1(env_t e, val x) { if (!napiYukle()) return x; struct { const char* n; cb_t f; } F[] = {{"liste", jsListe}, {"jack", jsJack}, {"ac", jsAc}, {"yaz", jsYaz}, {"basla", jsBasla}, {"kapat", jsKapat}, {"bos", jsBos}}; for (auto& f : F) { val v; napi_create_function(e, f.n, (size_t)-1, f.f, nullptr, &v); napi_set_named_property(e, x, f.n, v); } return x; }
