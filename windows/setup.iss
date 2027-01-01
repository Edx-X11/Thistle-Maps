; The installer. It only touches the person's own account, so it needs no administrator.
[Setup]
AppId={{5B2C9F0E-3C1E-4B1C-8E0B-2F7A6D94C1B7}
AppName=Thistle Maps
AppVersion={#Version}
AppPublisher=E_DX
AppPublisherURL=https://github.com/Edx-X11/Thistle-Maps
DefaultDirName={localappdata}\Programs\Thistle Maps
DisableProgramGroupPage=yes
DisableDirPage=auto
PrivilegesRequired=lowest
#if Arch == "arm64"
ArchitecturesAllowed=arm64
ArchitecturesInstallIn64BitMode=arm64
#elif Arch == "x64"
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
#endif
MinVersion=10.0
OutputBaseFilename=thistle-maps-{#Version}-windows-{#Arch}-setup
SetupIconFile=..\packaging\thistle-maps.ico
UninstallDisplayIcon={app}\Thistle Maps.exe
LicenseFile=..\LICENSE
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
CloseApplications=yes

[Files]
Source: "..\build\windows-{#Arch}\Thistle Maps\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs

[Icons]
Name: "{userprograms}\Thistle Maps"; Filename: "{app}\Thistle Maps.exe"
Name: "{userdesktop}\Thistle Maps"; Filename: "{app}\Thistle Maps.exe"; Tasks: desktop

[Tasks]
Name: desktop; Description: "Put an icon on the desktop"; Flags: unchecked

[Registry]
; lets people choose it for geo: links
Root: HKCU; Subkey: "Software\Classes\ThistleMaps.geo"; ValueType: string; ValueData: "Place link"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Classes\ThistleMaps.geo"; ValueName: "URL Protocol"; ValueType: string; ValueData: ""
Root: HKCU; Subkey: "Software\Classes\ThistleMaps.geo\DefaultIcon"; ValueType: string; ValueData: "{app}\Thistle Maps.exe,0"
Root: HKCU; Subkey: "Software\Classes\ThistleMaps.geo\shell\open\command"; ValueType: string; ValueData: """{app}\Thistle Maps.exe"" ""%1"""
Root: HKCU; Subkey: "Software\Thistle Maps\Capabilities"; ValueName: "ApplicationName"; ValueType: string; ValueData: "Thistle Maps"; Flags: uninsdeletekey
Root: HKCU; Subkey: "Software\Thistle Maps\Capabilities"; ValueName: "ApplicationDescription"; ValueType: string; ValueData: "A free map with no account and no adverts."
Root: HKCU; Subkey: "Software\Thistle Maps\Capabilities\UrlAssociations"; ValueName: "geo"; ValueType: string; ValueData: "ThistleMaps.geo"
Root: HKCU; Subkey: "Software\RegisteredApplications"; ValueName: "Thistle Maps"; ValueType: string; ValueData: "Software\Thistle Maps\Capabilities"; Flags: uninsdeletevalue

[Run]
Filename: "{app}\Thistle Maps.exe"; Description: "Open Thistle Maps"; Flags: nowait postinstall skipifsilent
