Add-Type -AssemblyName System.Drawing

$store = Join-Path $PSScriptRoot "..\store"
$iconSrc = Join-Path $PSScriptRoot "..\assets\images\app_icon.png"

function Save-ExactFeatureGraphic {
    param([string]$OutJpg, [string]$OutPng)

    $w = 1024
    $h = 500
    $bmp = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    $rect = New-Object System.Drawing.Rectangle 0, 0, $w, $h
    $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $rect,
        [System.Drawing.Color]::FromArgb(20, 60, 160),
        [System.Drawing.Color]::FromArgb(90, 30, 140),
        0.0
    )
    $g.FillRectangle($brush, $rect)
    $brush.Dispose()

    if (Test-Path $iconSrc) {
        $icon = [System.Drawing.Image]::FromFile($iconSrc)
        $iconSize = 300
        $ix = 72
        $iy = [int](($h - $iconSize) / 2)
        $g.DrawImage($icon, $ix, $iy, $iconSize, $iconSize)
        $icon.Dispose()
    }

    $titleFont = New-Object System.Drawing.Font("Segoe UI", 54, [System.Drawing.FontStyle]::Bold)
    $subFont = New-Object System.Drawing.Font("Segoe UI", 24, [System.Drawing.FontStyle]::Regular)
    $white = [System.Drawing.Brushes]::White
    $g.DrawString("MyArrows", $titleFont, $white, 420, 165)
    $g.DrawString("Calculadora de spine y flechas", $subFont, $white, 422, 245)
    $g.DrawString("GFF", $subFont, $white, 422, 295)
    $titleFont.Dispose()
    $subFont.Dispose()
    $g.Dispose()

    $encoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
    $encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
    $encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality, 95L)
    $bmp.Save($OutJpg, $encoder, $encParams)
    $bmp.Save($OutPng, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

function Save-ExactIcon {
    param([string]$OutPath)

    if (-not (Test-Path $iconSrc)) { throw "Missing $iconSrc" }
    $src = [System.Drawing.Image]::FromFile($iconSrc)
    $size = 512
    $bmp = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.Clear([System.Drawing.Color]::FromArgb(255, 26, 10, 62))
    $g.DrawImage($src, 0, 0, $size, $size)
    $src.Dispose()
    $g.Dispose()
    $bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

$featureJpg = Join-Path $store "play-store-feature-1024x500.jpg"
$featurePng = Join-Path $store "play-store-feature-1024x500.png"
$iconOut = Join-Path $store "play-store-icon-512.png"

Save-ExactFeatureGraphic -OutJpg $featureJpg -OutPng $featurePng
Save-ExactIcon -OutPath $iconOut

foreach ($p in @($featureJpg, $featurePng, $iconOut)) {
    $i = [System.Drawing.Image]::FromFile($p)
    Write-Host "$p -> $($i.Width)x$($i.Height) $($i.PixelFormat)"
    $i.Dispose()
}
