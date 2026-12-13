$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$count = [int]$env:AE_FRAMES
$columns = [Math]::Ceiling([Math]::Sqrt($count))
$rows = [Math]::Ceiling($count / $columns)
$canvas = $null
$graphics = $null
try {
    for ($i = 0; $i -lt $count; $i++) {
        $path = Join-Path $env:AE_INPUT "frame$i.png"
        $image = $null
        for ($attempt = 0; $attempt -lt 100; $attempt++) {
            try { $image = [Drawing.Image]::FromFile($path); break }
            catch { Start-Sleep -Milliseconds 50 }
        }
        if (!$image) { throw "Missing or unreadable frame $i" }
        try {
            if (!$canvas) {
                $scale = [Math]::Min(1.0, [double]$env:AE_WIDTH / $image.Width)
                $scale = [Math]::Min($scale, 1080.0 / $image.Height)
                $scale = [Math]::Min($scale, 3840.0 / ($columns * $image.Width))
                $scale = [Math]::Min($scale, 3840.0 / ($rows * $image.Height))
                $w = [Math]::Max(1, [int]($image.Width * $scale))
                $h = [Math]::Max(1, [int]($image.Height * $scale))
                $canvas = [Drawing.Bitmap]::new([int]($w * $columns), [int]($h * $rows))
                $graphics = [Drawing.Graphics]::FromImage($canvas)
                $graphics.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            }
            $x = [int](($i % $columns) * $w)
            $y = [int]([Math]::Floor($i / $columns) * $h)
            $graphics.DrawImage($image, $x, $y, $w, $h)
        } finally { $image.Dispose() }
    }
    $canvas.Save($env:AE_OUTPUT, [Drawing.Imaging.ImageFormat]::Png)
} finally {
    if ($graphics) { $graphics.Dispose() }
    if ($canvas) { $canvas.Dispose() }
}
