; Windows kurulum dosyası (kullanıcı hesabına kurulur, yönetici izni istemez)
Unicode true
!include "MUI2.nsh"
!include "FileFunc.nsh"
!ifndef KAYNAK
!define KAYNAK "dist\win-unpacked"
!define CIKTI "dist\Pedal-Workshop-Setup.exe"
!endif
!define AD "Pedal Workshop"
!define EXE "Pedal Workshop.exe"
!define ESKI "Pedal Atolyesi.exe" ; 1.18.1 ve öncesi
!define REG "Software\Microsoft\Windows\CurrentVersion\Uninstall\PedalAtolyesi"
Name "${AD}"
Var Bilgi
OutFile "${CIKTI}"
!define VARSAYILAN "$LOCALAPPDATA\Programs\Pedal Workshop"
InstallDir "${VARSAYILAN}"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "dist\.icon-ico\icon.ico"
!define MUI_UNICON "dist\.icon-ico\icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE KlasorTamam
!define MUI_DIRECTORYPAGE_TEXT_TOP "$Bilgi"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Turkish"
VIProductVersion "1.19.2.0"
VIAddVersionKey /LANG=1055 "ProductName" "${AD}"
VIAddVersionKey /LANG=1055 "FileDescription" "${AD} kurulumu"
VIAddVersionKey /LANG=1055 "FileVersion" "1.19.2"
VIAddVersionKey /LANG=1055 "LegalCopyright" ""
; Kurulu programın klasörünü bulur ve yerinde günceller. /D= ile verilen klasöre dokunmaz.
; 1.5.1 ve öncesi InstallLocation yazmıyordu; klasör DisplayIcon ve UninstallString içinden alınır.
!macro DENE YOL
  StrCpy $1 `${YOL}`
  StrCpy $2 $1 1
  ${If} $2 == '"'
    StrCpy $1 $1 "" 1
  ${EndIf}
  StrCpy $2 $1 1 -1
  ${If} $2 == '"'
    StrCpy $1 $1 -1
  ${EndIf}
  ${If} $1 != ""
    ${If} ${FileExists} "$1\${EXE}"
    ${OrIf} ${FileExists} "$1\${ESKI}"
      StrCpy $INSTDIR $1
      Goto bulundu
    ${EndIf}
  ${EndIf}
!macroend
!macro DENEDOSYA AD_
  ReadRegStr $0 HKCU "${REG}" "${AD_}"
  StrCpy $2 $0 1
  ${If} $2 == '"'
    StrCpy $0 $0 "" 1
  ${EndIf}
  ${GetParent} $0 $0
  !insertmacro DENE $0
!macroend
Function .onInit
  StrCpy $Bilgi "Programın kurulacağı klasör:"
  ${If} $INSTDIR != "${VARSAYILAN}"
    Return
  ${EndIf}
  ReadRegStr $0 HKCU "${REG}" "InstallLocation"
  !insertmacro DENE $0
  !insertmacro DENEDOSYA "DisplayIcon"
  !insertmacro DENEDOSYA "UninstallString"
  !insertmacro DENE "$DOCUMENTS\Pedal Atolyesi"
  Return
  bulundu:
  StrCpy $Bilgi "Program bu klasörde kurulu. Yerinde güncellenecek; pedalların ve ayarların korunur."
FunctionEnd
; Başka dosyaların olduğu bir klasör seçilirse içine kendi klasörünü açar
Function KlasorTamam
  ${IfNot} ${FileExists} "$INSTDIR\${EXE}"
  ${AndIfNot} ${FileExists} "$INSTDIR\${ESKI}"
    ${DirState} "$INSTDIR" $0
    ${If} $0 == 1
      StrCpy $INSTDIR "$INSTDIR\Pedal Workshop"
    ${EndIf}
  ${EndIf}
FunctionEnd
; Programın içinden güncellendiyse (/AC) program yeniden açılır; kurulum olmadıysa eldeki sürüm açılır
Function Ac
  ${GetParameters} $0
  ClearErrors
  ${GetOptions} $0 "/AC" $1
  ${If} ${Errors}
    Return
  ${EndIf}
  ${If} ${FileExists} "$INSTDIR\${EXE}"
    Exec '"$INSTDIR\${EXE}"'
  ${ElseIf} ${FileExists} "$INSTDIR\${ESKI}"
    Exec '"$INSTDIR\${ESKI}"'
  ${EndIf}
FunctionEnd
Function .onInstSuccess
  Call Ac
FunctionEnd
Function .onInstFailed
  Call Ac
FunctionEnd
Section
  StrCpy $R9 0
  retry:
  ClearErrors
  Delete "$INSTDIR\${EXE}"
  Delete "$INSTDIR\${ESKI}"
  IfErrors 0 copy
  ; Programın içinden güncellemede (/S /AC) programın kapanması 30 saniye beklenir
  ${If} ${Silent}
    IntOp $R9 $R9 + 1
    ${If} $R9 < 60
      Sleep 500
      Goto retry
    ${EndIf}
    Abort
  ${EndIf}
  MessageBox MB_RETRYCANCEL "Program açık görünüyor. Kapatıp yeniden dene." IDRETRY retry
  Abort
  copy:
  ; eski sürümün ses eklentileri kalmasın
  RMDir /r "$INSTDIR\resources\app.asar.unpacked"
  ; lisanslar 1.19.1'den beri Lisanslar klasöründe
  Delete "$INSTDIR\LICENSE.electron.txt"
  Delete "$INSTDIR\LICENSES.chromium.html"
  Delete "$INSTDIR\LICENSE.txt"
  Delete "$INSTDIR\UCUNCU-TARAF.md"
  Delete "$INSTDIR\BARLOW-LISANSI.txt"
  Delete "$INSTDIR\YAZI-TIPI-LISANSLARI.txt"
  SetOutPath "$INSTDIR"
  File /r "${KAYNAK}\*.*"
  WriteUninstaller "$INSTDIR\Kaldir.exe"
  Delete "$SMPROGRAMS\Pedal Atölyesi.lnk"
  Delete "$DESKTOP\Pedal Atölyesi.lnk"
  CreateShortcut "$SMPROGRAMS\${AD}.lnk" "$INSTDIR\${EXE}"
  CreateShortcut "$DESKTOP\${AD}.lnk" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${REG}" "DisplayName" "${AD}"
  WriteRegStr HKCU "${REG}" "DisplayVersion" "1.19.2"
  WriteRegStr HKCU "${REG}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${REG}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${REG}" "UninstallString" '"$INSTDIR\Kaldir.exe"'
  WriteRegDWORD HKCU "${REG}" "NoModify" 1
  WriteRegDWORD HKCU "${REG}" "NoRepair" 1
SectionEnd
Section "Uninstall"
  ; yalnızca kurulan dosyalar silinir, kaydedilen pedallar (AppData) kalır
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  RMDir /r "$INSTDIR\Lisanslar"
  Delete "$INSTDIR\*.dll"
  Delete "$INSTDIR\*.pak"
  Delete "$INSTDIR\*.bin"
  Delete "$INSTDIR\*.dat"
  Delete "$INSTDIR\vk_swiftshader_icd.json"
  Delete "$INSTDIR\LICENSE.electron.txt"
  Delete "$INSTDIR\YAZI-TIPI-LISANSLARI.txt"
  Delete "$INSTDIR\LICENSES.chromium.html"
  Delete "$INSTDIR\LICENSE.txt"
  Delete "$INSTDIR\UCUNCU-TARAF.md"
  Delete "$INSTDIR\BARLOW-LISANSI.txt"
  Delete "$INSTDIR\${EXE}"
  Delete "$INSTDIR\Kaldir.exe"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\${AD}.lnk"
  Delete "$DESKTOP\${AD}.lnk"
  DeleteRegKey HKCU "${REG}"
SectionEnd
