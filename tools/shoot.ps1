# Renders preview.html frames to PNG with headless Edge (software WebGL).
# .\shoot.ps1 -Out <folder> [-Query 'clouds=1'] [-Phase 0.5] [-Tex '../docs/map-preview.svg']
param(
  [Parameter(Mandatory)] [string] $Out,
  [string] $Query = '',
  [double] $Phase = 0.5,
  [string] $Tex = '../docs/map-preview.svg',
  [int[]] $Shots = @(0, 1, 2, 3, 4, 5)
)
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$page = ((Join-Path $PSScriptRoot 'preview.html') -replace '\\', '/')
New-Item -ItemType Directory -Force $Out | Out-Null
foreach ($s in $Shots) {
  $url = "file:///$page`?shot=$s&ph=$Phase&tex=$([uri]::EscapeDataString($Tex))&$Query"
  & $edge --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --allow-file-access-from-files `
    --hide-scrollbars --window-size=1280,720 --virtual-time-budget=20000 `
    --screenshot="$Out\shot$s.png" $url 2>&1 | Out-Null
}
Get-ChildItem $Out -Filter 'shot*.png' | Select-Object Name, Length
