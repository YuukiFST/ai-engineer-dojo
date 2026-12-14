# Generates the app icons from icons/logo-source.png using the .NET
# System.Drawing that ships with Windows. Run: powershell -File scripts/make-icons.ps1
Add-Type -AssemblyName System.Drawing
$iconsDir = Join-Path $PSScriptRoot '..\icons'
$source = [System.Drawing.Image]::FromFile((Resolve-Path (Join-Path $iconsDir 'logo-source.png')))
# Padding colour for the maskable icon comes from the artwork's own corner.
$background = ([System.Drawing.Bitmap]$source).GetPixel(4, 4)

function Save-Icon([int]$size, [double]$artScale, [string]$name) {
  $bitmap = New-Object System.Drawing.Bitmap $size, $size
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $graphics.Clear($background)
  $artSize = [int]($size * $artScale)
  $offset = [int](($size - $artSize) / 2)
  $graphics.DrawImage($source, $offset, $offset, $artSize, $artSize)
  $bitmap.Save((Join-Path $iconsDir $name), [System.Drawing.Imaging.ImageFormat]::Png)
  $graphics.Dispose(); $bitmap.Dispose()
}

Save-Icon 512 1.0 'icon-512.png'
Save-Icon 192 1.0 'icon-192.png'
Save-Icon 48 1.0 'favicon-48.png'
# Android crops maskable icons to a circle; shrink the art into the safe zone.
Save-Icon 512 0.8 'icon-maskable-512.png'
$source.Dispose()
