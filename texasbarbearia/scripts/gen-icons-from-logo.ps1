# Gera favicon + ícones PWA + logo da casa a partir de logo.jpeg (1254x1254)
# Uso: pwsh -File scripts/gen-icons-from-logo.ps1
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$srcPath = Join-Path $root 'logo.jpeg'
$iconsDir = Join-Path $root 'public\icons'

if (-not (Test-Path $srcPath)) {
  Write-Error "logo.jpeg não encontrado em $root"
  exit 1
}
if (-not (Test-Path $iconsDir)) { New-Item -ItemType Directory -Path $iconsDir | Out-Null }

$src = [System.Drawing.Image]::FromFile($srcPath)

function New-Canvas([int]$w, [int]$h) {
  $bmp = New-Object System.Drawing.Bitmap($w, $h)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.Clear([System.Drawing.Color]::FromArgb(255, 10, 10, 10))  # fundo preto da casa
  return @($bmp, $g)
}

function Save-Png($bmp, [string]$rel) {
  $out = Join-Path $root $rel
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Output "ok $rel"
}

function Save-Jpg($bmp, [string]$rel, [int]$quality) {
  $out = Join-Path $root $rel
  $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
  $params = New-Object System.Drawing.Imaging.EncoderParameters(1)
  $params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$quality)
  $bmp.Save($out, $codec, $params)
  $bmp.Dispose()
  Write-Output "ok $rel"
}

# --- ícones cheios (a logo já é quadrada com fundo preto) ---
function Full([int]$size, [string]$rel) {
  $c = New-Canvas $size $size
  $c[1].DrawImage($src, 0, 0, $size, $size)
  $c[1].Dispose()
  Save-Png $c[0] $rel
}

Full 512 'public/icons/icon-512.png'
Full 192 'public/icons/icon-192.png'
Full 180 'public/icons/apple-touch-icon.png'
Full 48  'public/icons/favicon-48.png'
Full 32  'public/icons/favicon-32.png'
Full 16  'public/icons/favicon-16.png'

# --- maskable: logo a 66% no centro (zona segura do Android) ---
$c = New-Canvas 512 512
$inner = [int](512 * 0.66)
$off = [int]((512 - $inner) / 2)
$c[1].DrawImage($src, $off, $off, $inner, $inner)
$c[1].Dispose()
Save-Png $c[0] 'public/icons/icon-maskable-512.png'

# --- logo da casa (hero/cabeçalho) — JPEG leve ---
$c = New-Canvas 400 400
$c[1].DrawImage($src, 0, 0, 400, 400)
$c[1].Dispose()
Save-Jpg $c[0] 'public/logo.jpg' 82

$src.Dispose()
Write-Output 'done'
