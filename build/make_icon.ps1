Add-Type -AssemblyName System.Drawing

$size = 256
$bmp = New-Object System.Drawing.Bitmap($size, $size)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.Clear([System.Drawing.Color]::Transparent)

# deep-space gradient background
$c1 = [System.Drawing.Color]::FromArgb(255, 18, 26, 48)
$c2 = [System.Drawing.Color]::FromArgb(255, 5, 8, 18)
$brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
  (New-Object System.Drawing.Point(0,0)),
  (New-Object System.Drawing.Point(256,256)), $c1, $c2)
$g.FillRectangle($brush, 0, 0, 256, 256)

# subtle glow orb
$glow = New-Object System.Drawing.Drawing2D.GraphicsPath
$glow.AddEllipse(40, 40, 176, 176)
$gb = New-Object System.Drawing.Drawing2D.PathGradientBrush($glow)
$gb.CenterColor = [System.Drawing.Color]::FromArgb(40, 94, 234, 212)
$gb.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 94, 234, 212))
$g.FillPath($gb, $glow)

function New-Pt($x, $y) { return New-Object System.Drawing.Point($x, $y) }
$pts = @(
  (New-Pt 26 138), (New-Pt 72 138), (New-Pt 96 92),
  (New-Pt 128 178), (New-Pt 158 112), (New-Pt 182 138), (New-Pt 230 138)
)

$glowPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(45, 94, 234, 212), 22)
$glowPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
$g.DrawLines($glowPen, $pts)

$midPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(150, 94, 234, 212), 10)
$midPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
$g.DrawLines($midPen, $pts)

$corePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 220, 255, 248), 5)
$corePen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
$g.DrawLines($corePen, $pts)

# accent dot at peak
$dot = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 255))
$g.FillEllipse($dot, 123, 173, 10, 10)

$pngPath = Join-Path $PSScriptRoot 'icon.png'
$icoPath = Join-Path $PSScriptRoot 'icon.ico'
$bmp.Save($pngPath, [System.Drawing.Imaging.ImageFormat]::Png)

$icon = [System.Drawing.Icon]::FromHandle($bmp.GetHicon())
$fs = [System.IO.File]::Create($icoPath)
$icon.Save($fs)
$fs.Close()

$g.Dispose(); $bmp.Dispose(); $icon.Dispose()
Write-Output "ICON_OK png=$pngPath ico=$icoPath"
