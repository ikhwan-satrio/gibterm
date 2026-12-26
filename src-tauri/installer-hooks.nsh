; "Open in Gibterm" shell verbs for folders, folder backgrounds, and drives.
; HKCU matches installer currentUser scope. %V = clicked path.
; NoWorkingDirectory keeps Explorer from overriding %V (System32 on Drive).

!macro NSIS_HOOK_POSTINSTALL
  WriteRegStr HKCU "Software\Classes\Directory\shell\OpenInGibterm" "" "Open in Gibterm"
  WriteRegStr HKCU "Software\Classes\Directory\shell\OpenInGibterm" "Icon" '"$INSTDIR\gibterm.exe",0'
  WriteRegStr HKCU "Software\Classes\Directory\shell\OpenInGibterm" "NoWorkingDirectory" ""
  WriteRegStr HKCU "Software\Classes\Directory\shell\OpenInGibterm\command" "" '"$INSTDIR\gibterm.exe" "%V"'

  WriteRegStr HKCU "Software\Classes\Directory\Background\shell\OpenInGibterm" "" "Open in Gibterm"
  WriteRegStr HKCU "Software\Classes\Directory\Background\shell\OpenInGibterm" "Icon" '"$INSTDIR\gibterm.exe",0'
  WriteRegStr HKCU "Software\Classes\Directory\Background\shell\OpenInGibterm" "NoWorkingDirectory" ""
  WriteRegStr HKCU "Software\Classes\Directory\Background\shell\OpenInGibterm\command" "" '"$INSTDIR\gibterm.exe" "%V"'

  WriteRegStr HKCU "Software\Classes\Drive\shell\OpenInGibterm" "" "Open in Gibterm"
  WriteRegStr HKCU "Software\Classes\Drive\shell\OpenInGibterm" "Icon" '"$INSTDIR\gibterm.exe",0'
  WriteRegStr HKCU "Software\Classes\Drive\shell\OpenInGibterm" "NoWorkingDirectory" ""
  WriteRegStr HKCU "Software\Classes\Drive\shell\OpenInGibterm\command" "" '"$INSTDIR\gibterm.exe" "%V"'
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  DeleteRegKey HKCU "Software\Classes\Directory\shell\OpenInGibterm"
  DeleteRegKey HKCU "Software\Classes\Directory\Background\shell\OpenInGibterm"
  DeleteRegKey HKCU "Software\Classes\Drive\shell\OpenInGibterm"
!macroend
