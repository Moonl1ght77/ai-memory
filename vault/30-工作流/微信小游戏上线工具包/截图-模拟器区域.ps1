# 截模拟器画面存 PNG（放大 2 倍，保证 > 60KB）。坐标用 computer-use 截图的坐标系（宽 1389 时）：左上 x0,y0 到右下 x1,y1。
# 例：& .\截图-模拟器区域.ps1 -out D:\shot.png -x0 350 -y0 66 -x1 662 -y1 744
# 屏幕宽度不同要把下面的 1389 换成当时截图坐标系的宽。
param([string]$out, [double]$x0, [double]$y0, [double]$x1, [double]$y1)
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type @'
using System.Runtime.InteropServices;
public class DpiA { [DllImport("user32.dll")] public static extern bool SetProcessDPIAware(); }
'@
[DpiA]::SetProcessDPIAware() | Out-Null
$b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$k = $b.Width / 1389.0
$x = [int]($x0 * $k); $y = [int]($y0 * $k); $w = [int](($x1 - $x0) * $k); $h = [int](($y1 - $y0) * $k)
$bmp = New-Object System.Drawing.Bitmap $w, $h
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen($x, $y, 0, 0, (New-Object System.Drawing.Size $w, $h))
$big = New-Object System.Drawing.Bitmap ([int]($w * 2)), ([int]($h * 2))
$g2 = [System.Drawing.Graphics]::FromImage($big)
$g2.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g2.DrawImage($bmp, 0, 0, $big.Width, $big.Height)
$big.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
"$($b.Width)x$($b.Height) -> ${w}x${h} " + (Get-Item $out).Length
