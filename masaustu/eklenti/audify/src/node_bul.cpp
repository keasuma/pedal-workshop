/* node-api işlevleri node.exe'den değil, eklentiyi açan programdan (Pedal Workshop.exe) alınır */
#include <windows.h>
#include <delayimp.h>
#include <string.h>
static FARPROC WINAPI bul(unsigned olay, DelayLoadInfo* b) { return olay == dliNotePreLoadLibrary && !_stricmp(b->szDll, "node.exe") ? (FARPROC)GetModuleHandleW(nullptr) : nullptr; }
extern "C" { PfnDliHook __pfnDliNotifyHook2 = bul; }
