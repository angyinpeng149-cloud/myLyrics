$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$root = $PSScriptRoot
$launcherDir = Join-Path $root "launcher"
$icoPath = Join-Path $launcherDir "app.ico"
$csPath = Join-Path $launcherDir "SpotifySongLogo.cs"
$exePath = Join-Path $root "SpotifySongLogo.exe"

# 1. Generate a crisp 64x64 Spotify-themed app icon (PNG-in-ICO)
$size = 64
$bmp = New-Object System.Drawing.Bitmap($size, $size)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.Color]::Transparent)

# Dark rounded background
$bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 16, 20, 26))
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$r = 16
$path.AddArc(2, 2, $r, $r, 180, 90)
$path.AddArc($size - $r - 2, 2, $r, $r, 270, 90)
$path.AddArc($size - $r - 2, $size - $r - 2, $r, $r, 0, 90)
$path.AddArc(2, $size - $r - 2, $r, $r, 90, 90)
$path.CloseFigure()
$g.FillPath($bgBrush, $path)

# Spotify green ring
$ringPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 29, 185, 84), 4.5)
$g.DrawEllipse($ringPen, 12, 12, 40, 40)

# White play triangle inside ring
$playBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$pts = [System.Drawing.PointF[]]@(
  (New-Object System.Drawing.PointF(27, 22)),
  (New-Object System.Drawing.PointF(27, 42)),
  (New-Object System.Drawing.PointF(43, 32))
)
$g.FillPolygon($playBrush, $pts)
$g.Dispose()

# Save PNG bytes wrapped as a valid single-image ICO file
$pngMs = New-Object System.IO.MemoryStream
$bmp.Save($pngMs, [System.Drawing.Imaging.ImageFormat]::Png)
$pngBytes = $pngMs.ToArray()
$bmp.Dispose()
$pngMs.Dispose()

$icoMs = New-Object System.IO.MemoryStream
$bw = New-Object System.IO.BinaryWriter($icoMs)
$bw.Write([UInt16]0)        # Reserved
$bw.Write([UInt16]1)        # Type: ICO
$bw.Write([UInt16]1)        # Image count
$bw.Write([Byte]64)         # Width
$bw.Write([Byte]64)         # Height
$bw.Write([Byte]0)          # Colors
$bw.Write([Byte]0)          # Reserved
$bw.Write([UInt16]1)        # Planes
$bw.Write([UInt16]32)       # BitCount
$bw.Write([UInt32]$pngBytes.Length)
$bw.Write([UInt32]22)       # Offset
$bw.Write($pngBytes)
$bw.Flush()
[System.IO.File]::WriteAllBytes($icoPath, $icoMs.ToArray())
$bw.Dispose()
$icoMs.Dispose()

# 2. Compile self-contained SpotifySongLogo.exe with all app files embedded
$servePath = Join-Path $root "serve.ps1"
$indexPath = Join-Path $root "public\index.html"
$stylePath = Join-Path $root "public\style.css"
$appJsPath = Join-Path $root "public\app.js"

$csc = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& $csc `
  /nologo `
  /target:winexe `
  /optimize+ `
  /win32icon:"$icoPath" `
  /resource:"$servePath,serve.ps1" `
  /resource:"$indexPath,public.index.html" `
  /resource:"$stylePath,public.style.css" `
  /resource:"$appJsPath,public.app.js" `
  /out:"$exePath" `
  /r:System.Windows.Forms.dll `
  /r:System.Drawing.dll `
  "$csPath"

if ($LASTEXITCODE -ne 0) {
  throw "Compilation failed with exit code $LASTEXITCODE"
}

Write-Host "Built $exePath successfully!"
