# Builds Thistle Maps for Windows.   windows\build.ps1 -Arch x64 [-Out dist]
param([ValidateSet('x64', 'arm64', 'x86')] [string] $Arch = 'x64', [string] $Out = 'dist')
$ErrorActionPreference = 'Stop'; Set-Location (Join-Path $PSScriptRoot '..'); $v = (Get-Content VERSION).Trim(); $d = "build\windows-$Arch\Thistle Maps"
Remove-Item -Recurse -Force "build\windows-$Arch" -ErrorAction Ignore; New-Item -ItemType Directory -Force $d, $Out | Out-Null
function Ok { if ($LASTEXITCODE) { throw "That step failed ($LASTEXITCODE)" } }
Copy-Item -Recurse web "$d\web"; Remove-Item "$d\web\sw.js", "$d\web\manifest.webmanifest", "$d\web\icons\card.png", "$d\web\lenses\*.rbis"; Copy-Item LICENSE "$d\LICENSE.txt"
$n = 'build\webview2'; if (!(Test-Path "$n\lib")) { Invoke-WebRequest https://www.nuget.org/api/v2/package/Microsoft.Web.WebView2 -OutFile build\webview2.zip; Expand-Archive -Force build\webview2.zip $n }
$lib = Get-ChildItem "$n\lib" -Directory | Where-Object Name -match '^net4' | Select-Object -First 1; Copy-Item "$($lib.FullName)\Microsoft.Web.WebView2.Core.dll", "$($lib.FullName)\Microsoft.Web.WebView2.WinForms.dll", "$n\runtimes\win-$Arch\native\WebView2Loader.dll" $d
$fx = "$env:SystemRoot\Microsoft.NET\Framework64\v4.0.30319"; Set-Content build\version.cs "[assembly: System.Reflection.AssemblyVersion(`"$v.0`")]"; $p = @{ x64 = 'anycpu'; arm64 = 'anycpu'; x86 = 'x86' }[$Arch]
& "$fx\csc.exe" /nologo /target:winexe /optimize "/platform:$p" "/win32icon:packaging\thistle-maps.ico" "/out:$d\Thistle Maps.exe" "/r:$d\Microsoft.Web.WebView2.Core.dll" "/r:$d\Microsoft.Web.WebView2.WinForms.dll" "/r:$fx\System.Web.Extensions.dll" /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Core.dll windows\Window.cs build\version.cs; Ok
Compress-Archive -Force $d "$Out\thistle-maps-$v-windows-$Arch.zip"
$iscc = 'C:\Program Files (x86)\Inno Setup 6\ISCC.exe'; if (!(Test-Path $iscc)) { choco install innosetup -y --no-progress; Ok }
& $iscc /Q "/DVersion=$v" "/DArch=$Arch" "/O$((Resolve-Path $Out).Path)" windows\setup.iss; Ok
