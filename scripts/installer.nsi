Unicode True
SetCompressor /SOLID lzma

!include "MUI2.nsh"

!ifndef VERSION
  !define VERSION "2.3.0"
!endif
!ifndef OUT_FILE
  !define OUT_FILE "..\release\SuperMusic-Setup-${VERSION}.exe"
!endif
!ifndef ICON_FILE
  !define ICON_FILE "..\release\supermusic.ico"
!endif
!ifndef EXT_CHROME_DIR
  !define EXT_CHROME_DIR "..\.output\chrome-mv3"
!endif
!ifndef EXT_FIREFOX_DIR
  !define EXT_FIREFOX_DIR "..\.output\firefox-mv3"
!endif
!ifndef ISLAND_EXE
  !define ISLAND_EXE "..\desktop-island\target\release\SuperMusicIsland.exe"
!endif
!ifndef WEBVIEW_DLL
  !define WEBVIEW_DLL "..\desktop-island\target\release\WebView2Loader.dll"
!endif

Name "SuperMusic ${VERSION}"
OutFile "${OUT_FILE}"
InstallDir "$LOCALAPPDATA\SuperMusic"
InstallDirRegKey HKCU "Software\SuperMusic" "InstallDir"
RequestExecutionLevel user
BrandingText "SuperMusic for YouTube Music"

VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "SuperMusic"
VIAddVersionKey "FileDescription" "SuperMusic for YouTube Music Installer"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "SuperMusic"

!define MUI_ABORTWARNING
!define MUI_ICON "${ICON_FILE}"
!define MUI_UNICON "${ICON_FILE}"

!define MUI_WELCOMEPAGE_TITLE "SuperMusic ${VERSION} Setup"
!define MUI_WELCOMEPAGE_TEXT "This installs the pre-built SuperMusic Browser Extension and the optional Windows Desktop Pill + Discord Rich Presence.$\r$\n$\r$\nNo Node.js, Rust, or developer tools are needed.$\r$\n$\r$\nClick Next to continue."

!define MUI_FINISHPAGE_TITLE "SuperMusic ${VERSION} is Ready!"
!define MUI_FINISHPAGE_TEXT "Everything has been installed cleanly.$\r$\n$\r$\nTo finish adding the extension in your browser:$\r$\n1. Turn Developer mode ON (top right of Extensions page).$\r$\n2. Drag the highlighted Extension folder onto the page (or click Load unpacked and press Ctrl+V).$\r$\n$\r$\nClick Finish below to launch!"
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "Launch SuperMusic Desktop Pill"
!define MUI_FINISHPAGE_RUN_FUNCTION LaunchDesktopPill
!define MUI_FINISHPAGE_SHOWREADME
!define MUI_FINISHPAGE_SHOWREADME_TEXT "Open Browser Extensions page && Extension folder now"
!define MUI_FINISHPAGE_SHOWREADME_FUNCTION OpenBrowserExtensionSetup

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "English"

Section "Browser Extension (Chrome, Brave, Edge, Opera, Firefox)" SecExt
  SectionIn RO

  SetOutPath "$INSTDIR\Extension"
  File /r "${EXT_CHROME_DIR}\*.*"

  SetOutPath "$INSTDIR\Extension-Firefox"
  File /r "${EXT_FIREFOX_DIR}\*.*"

  SetOutPath "$INSTDIR"
  File "${ICON_FILE}"
  File "open-extension-setup.ps1"

  WriteRegStr HKCU "Software\SuperMusic" "InstallDir" "$INSTDIR"
  WriteUninstaller "$INSTDIR\Uninstall.exe"

  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SuperMusic" "DisplayName" "SuperMusic"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SuperMusic" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SuperMusic" "DisplayIcon" "$INSTDIR\supermusic.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SuperMusic" "UninstallString" "$\"$INSTDIR\Uninstall.exe$\""
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SuperMusic" "Publisher" "SuperMusic"
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SuperMusic" "NoModify" 1
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SuperMusic" "NoRepair" 1

  CreateDirectory "$SMPROGRAMS\SuperMusic"
  CreateShortcut "$SMPROGRAMS\SuperMusic\Load Browser Extension.lnk" "powershell.exe" "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File $\"$INSTDIR\open-extension-setup.ps1$\"" "$INSTDIR\supermusic.ico"
  CreateShortcut "$SMPROGRAMS\SuperMusic\Open Extension Folder.lnk" "explorer.exe" "$INSTDIR\Extension" "$INSTDIR\supermusic.ico"
  CreateShortcut "$SMPROGRAMS\SuperMusic\Uninstall SuperMusic.lnk" "$INSTDIR\Uninstall.exe" "" "$INSTDIR\supermusic.ico"
SectionEnd

Section "Windows Desktop Pill + Discord Status" SecIsland
  nsExec::ExecToStack 'taskkill /F /IM SuperMusicIsland.exe'
  Pop $0
  Sleep 250

  SetOutPath "$INSTDIR\DesktopIsland"
  File "${ISLAND_EXE}"
  File "${WEBVIEW_DLL}"

  WriteRegStr HKCU "Software\Classes\supermusic-island" "" "URL:SuperMusic HyperOS Island Protocol"
  WriteRegStr HKCU "Software\Classes\supermusic-island" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\supermusic-island\shell\open\command" "" "$\"$INSTDIR\DesktopIsland\SuperMusicIsland.exe$\" $\"%1$\""

  CreateShortcut "$SMPROGRAMS\SuperMusic\SuperMusic Desktop Pill.lnk" "$INSTDIR\DesktopIsland\SuperMusicIsland.exe" "" "$INSTDIR\supermusic.ico"
SectionEnd

Section "Start Desktop Pill with Windows" SecAutostart
  IfFileExists "$INSTDIR\DesktopIsland\SuperMusicIsland.exe" 0 +2
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "SuperMusicIsland" "$\"$INSTDIR\DesktopIsland\SuperMusicIsland.exe$\""
SectionEnd

LangString DESC_SecExt ${LANG_ENGLISH} "Extracts the pre-built SuperMusic browser extension for Chromium browsers and Firefox."
LangString DESC_SecIsland ${LANG_ENGLISH} "Installs SuperMusicIsland.exe (floating pill over desktop & games + Discord Rich Presence)."
LangString DESC_SecAutostart ${LANG_ENGLISH} "Automatically starts the Windows Desktop Pill when you sign in."

!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
  !insertmacro MUI_DESCRIPTION_TEXT ${SecExt} $(DESC_SecExt)
  !insertmacro MUI_DESCRIPTION_TEXT ${SecIsland} $(DESC_SecIsland)
  !insertmacro MUI_DESCRIPTION_TEXT ${SecAutostart} $(DESC_SecAutostart)
!insertmacro MUI_FUNCTION_DESCRIPTION_END

Function LaunchDesktopPill
  IfFileExists "$INSTDIR\DesktopIsland\SuperMusicIsland.exe" 0 +2
    Exec "$\"$INSTDIR\DesktopIsland\SuperMusicIsland.exe$\""
FunctionEnd

Function OpenBrowserExtensionSetup
  Exec "powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File $\"$INSTDIR\open-extension-setup.ps1$\""
FunctionEnd

Section "Uninstall"
  nsExec::ExecToStack 'taskkill /F /IM SuperMusicIsland.exe'
  Pop $0
  Sleep 250

  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "SuperMusicIsland"
  DeleteRegKey HKCU "Software\Classes\supermusic-island"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SuperMusic"
  DeleteRegKey HKCU "Software\SuperMusic"

  Delete "$SMPROGRAMS\SuperMusic\SuperMusic Desktop Pill.lnk"
  Delete "$SMPROGRAMS\SuperMusic\Load Browser Extension.lnk"
  Delete "$SMPROGRAMS\SuperMusic\Open Extension Folder.lnk"
  Delete "$SMPROGRAMS\SuperMusic\Uninstall SuperMusic.lnk"
  RMDir "$SMPROGRAMS\SuperMusic"

  RMDir /r "$INSTDIR\Extension"
  RMDir /r "$INSTDIR\Extension-Firefox"
  RMDir /r "$INSTDIR\DesktopIsland"
  Delete "$INSTDIR\open-extension-setup.ps1"
  Delete "$INSTDIR\supermusic.ico"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
