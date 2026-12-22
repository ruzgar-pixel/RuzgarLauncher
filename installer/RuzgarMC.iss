; RuzgarMC Launcher - Inno Setup kurulum betiği
; Derleme: ISCC.exe /DAppVersion=2.0.0 installer\RuzgarMC.iss
; Önce dist\RuzgarMC.exe (PyInstaller) hazır olmalıdır.

#ifndef AppVersion
  #define AppVersion "2.2.0"
#endif

#define AppName "RuzgarMC"
#define AppExeName "RuzgarMC.exe"
#define AppPublisher "RuzgarMC"

[Setup]
; AppId sabit kalmalı: yeni sürümler aynı kurulumun üzerine güncelleme yapar.
AppId={{B4F1D0C2-7A3E-4E59-9D0B-5C6A7E8F9A10}
AppName={#AppName}
AppVersion={#AppVersion}
AppVerName={#AppName} {#AppVersion}
AppPublisher={#AppPublisher}
AppSupportURL=https://github.com/
DefaultDirName={autopf}\{#AppName}
DefaultGroupName={#AppName}
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.17763
OutputDir=..\dist
OutputBaseFilename=RuzgarMC-Setup-{#AppVersion}
SetupIconFile=RuzgarMC.ico
UninstallDisplayIcon={app}\{#AppExeName}
UninstallDisplayName={#AppName}
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
; RuzgarMC.exe arka planda calisan bir backend sureci oldugu icin (arayuz Edge penceresinde)
; Restart Manager pencereyi kibarca kapatamaz; force ile kurulum once RuzgarMC'yi sonlandirir.
CloseApplications=force
RestartApplications=no
SetupLogging=yes
VersionInfoVersion={#AppVersion}
VersionInfoProductName={#AppName} Launcher
VersionInfoDescription={#AppName} Launcher Kurulumu
VersionInfoCompany={#AppPublisher}

[Languages]
Name: "turkish"; MessagesFile: "compiler:Languages\Turkish.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: checkedonce

[Files]
Source: "..\dist\{#AppExeName}"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\README.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\LICENSE"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{autoprograms}\{#AppName}"; Filename: "{app}\{#AppExeName}"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\{#AppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#AppExeName}"; Description: "{cm:LaunchProgram,{#AppName}}"; Flags: nowait postinstall

[UninstallDelete]
; Kaldırma sırasında yalnızca kurulum klasörü temizlenir.
; Oyun dosyaları, modlar ve ayarlar (%APPDATA%\.ruzgarmc) bilinçli olarak korunur.
Type: dirifempty; Name: "{app}"
