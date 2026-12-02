# Renders the Earth (dark, and light: half veiled over a white page), lays mockup.html over it for each
# palette and each glass, then tiles them into docs/mockup-palettes.png and docs/mockup-glass.png.
# .\mockups.ps1   (software WebGL in headless Edge; a few minutes)
$root = Split-Path $PSScriptRoot
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$shots = Join-Path $PSScriptRoot 'shots'
$prof = Join-Path $PSScriptRoot '.edge-profile'
New-Item -ItemType Directory -Force $shots | Out-Null
$W = 1280; $H = 720
function Save-Shot([string] $page, [string] $query, [string] $name) {
  $url = "file:///$(((Join-Path $PSScriptRoot $page) -replace '\\', '/'))?$query"
  & $edge --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --virtual-time-budget=60000 `
    --allow-file-access-from-files --user-data-dir="$prof" --hide-scrollbars --window-size="$W,$H" `
    --screenshot="$shots\$name.png" $url 2>&1 | Out-Null
}
$tile = Join-Path $PSScriptRoot 'tile.py'
# The mock's conversation column (232 px sidebar, 760 px column centred in the rest),
# which the shader reads in the app to park a small Earth at its edge
$col = 'colL=0.294&colR=0.8875'
# The Earth behind the mock: the quarter sequence, small Earth (default), ring at 40%
Save-Shot 'preview.html' "w=$W&h=$H&shot=2&ph=0.5&fill=0.4&$col" 'bg-dark'
Save-Shot 'preview.html' "w=$W&h=$H&shot=2&ph=0.5&fill=0.4&light=1&$col" 'bg-light'
$pal = @()
foreach ($p in 'limb', 'terminator', 'mission', 'aurora') {
  Save-Shot 'mockup.html' "bg=shots/bg-dark.png&mode=dark&pal=$p&veil=0.62" "mk-$p"; $pal += "mk-$p"
}
foreach ($p in 'stratus', 'albedo', 'cyanotype') {
  Save-Shot 'mockup.html' "bg=shots/bg-light.png&mode=light&pal=$p&veil=0.62" "mk-$p"; $pal += "mk-$p"
}
foreach ($v in @(@('transparent', 0.3), @('clear', 0.45), @('normal', 0.62), @('frosted', 0.78))) {
  Save-Shot 'mockup.html' "bg=shots/bg-dark.png&mode=dark&pal=limb&veil=$($v[1])&tag=Glass: $($v[0]) ($($v[1]))" "gl-d-$($v[0])"
  Save-Shot 'mockup.html' "bg=shots/bg-light.png&mode=light&pal=albedo&veil=$($v[1])&tag=Glass: $($v[0]) ($($v[1]))" "gl-l-$($v[0])"
}
$glass = 'gl-d-transparent', 'gl-d-clear', 'gl-d-normal', 'gl-d-frosted', 'gl-l-transparent', 'gl-l-clear', 'gl-l-normal', 'gl-l-frosted'
python -I $tile $shots (Join-Path $root 'docs\mockup-palettes.png') 4 @pal
python -I $tile $shots (Join-Path $root 'docs\mockup-glass.png') 4 @glass
Get-Item (Join-Path $root 'docs\mockup-*.png') | Select-Object Name, Length
