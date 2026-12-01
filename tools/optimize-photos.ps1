# ============================================================================
#  Обработка фотографий для сайта
#  Что делает: берёт фотографии из папки «фото-исходники», уменьшает их
#  до удобного для сайта размера, сжимает и складывает готовые файлы
#  в папку images\works с понятными именами (латиницей).
#  Запускать не вручную, а через файл «Обработать фото.cmd» в этой же папке.
# ============================================================================

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }

# ---------------------------- где что лежит --------------------------------
$cur = (Get-Location).Path
if     (Test-Path (Join-Path $cur 'optimize-photos.ps1')) { $root = Split-Path -Parent $cur }
elseif (Test-Path (Join-Path $cur 'index.html'))          { $root = $cur }
else                                                      { $root = Split-Path -Parent $cur }

$source = Join-Path $root 'фото-исходники'
$dest   = Join-Path $root 'images\works'

if (-not (Test-Path $source)) { New-Item -ItemType Directory -Path $source | Out-Null }
if (-not (Test-Path $dest))   { New-Item -ItemType Directory -Path $dest   | Out-Null }

$maxSize = 1400   # самая большая сторона фото в точках (1400 — хорошо и быстро)
$quality = 82     # сила сжатия: 0–100 (82 — удачный баланс качества и веса)

# ------------------------- русские буквы -> латиница -----------------------
$translit = @{
  'а'='a'; 'б'='b'; 'в'='v'; 'г'='g'; 'д'='d'; 'е'='e'; 'ё'='e'; 'ж'='zh';
  'з'='z'; 'и'='i'; 'й'='y'; 'к'='k'; 'л'='l'; 'м'='m'; 'н'='n'; 'о'='o';
  'п'='p'; 'р'='r'; 'с'='s'; 'т'='t'; 'у'='u'; 'ф'='f'; 'х'='h'; 'ц'='c';
  'ч'='ch'; 'ш'='sh'; 'щ'='shch'; 'ъ'=''; 'ы'='y'; 'ь'=''; 'э'='e';
  'ю'='yu'; 'я'='ya'
}

function Convert-ToLatin([string]$text) {
  $sb = New-Object System.Text.StringBuilder
  foreach ($ch in $text.ToLower().ToCharArray()) {
    $c = [string]$ch
    if ($translit.ContainsKey($c)) { [void]$sb.Append($translit[$c]) }
    elseif ($c -cmatch '[a-z0-9]') { [void]$sb.Append($c) }
    else                           { [void]$sb.Append('-') }
  }
  $out = ($sb.ToString() -replace '-{2,}', '-').Trim('-')
  if ([string]::IsNullOrWhiteSpace($out)) { $out = 'foto' }
  return $out
}

# ------------------------------ инструменты -------------------------------
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
             Where-Object { $_.MimeType -eq 'image/jpeg' }
$encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
                       [System.Drawing.Imaging.Encoder]::Quality, [long]$quality)

Write-Host ''
Write-Host '=== Обработка фотографий для сайта ===' -ForegroundColor Green
Write-Host "Папка с исходниками: $source"
Write-Host "Готовые файлы попадут: $dest"
Write-Host ''

$all     = @(Get-ChildItem -Path $source -File)
$photos  = @($all | Where-Object { $_.Extension.ToLower() -match '^\.(jpe?g|png|bmp)$' })
$skipped = @($all | Where-Object { $_.Extension.ToLower() -notmatch '^\.(jpe?g|png|bmp)$' })

if ($photos.Count -eq 0) {
  Write-Host 'В папке «фото-исходники» пока нет фотографий.' -ForegroundColor Yellow
  Write-Host 'Положите туда снимки (jpg или png) и запустите этот файл снова.'
  if ($skipped.Count -gt 0) {
    Write-Host ''
    Write-Host 'Эти файлы пропущены (формат не поддерживается):' -ForegroundColor Yellow
    $skipped | ForEach-Object { Write-Host ('  - ' + $_.Name) }
    Write-Host 'Если это HEIC (формат iPhone) — откройте фото на телефоне и сохраните как JPEG.'
  }
  Write-Host ''
  exit 0
}

$used   = @{}
$report = @()
$totalOld = 0
$totalNew = 0

foreach ($file in $photos) {
  try {
    $slug = Convert-ToLatin ([System.IO.Path]::GetFileNameWithoutExtension($file.Name))
    $name = "$slug.jpg"
    $n = 2
    while ($used.ContainsKey($name)) { $name = "$slug-$n.jpg"; $n++ }
    $used[$name] = $true
    $outPath = Join-Path $dest $name

    $img = [System.Drawing.Image]::FromFile($file.FullName)
    try {
      # поворот, записанный в самом снимке (частая история у фото с телефона)
      $orient = 1
      if ($img.PropertyIdList -contains 0x0112) {
        $pv = $img.GetPropertyItem(0x0112)
        if ($pv -and $pv.Value.Length -gt 0) { $orient = [int]$pv.Value[0] }
      }

      $w = $img.Width
      $h = $img.Height
      $scale = 1.0
      if ($w -gt $maxSize -or $h -gt $maxSize) {
        $scale = $maxSize / [double]([Math]::Max($w, $h))
      }
      $nw = [int][Math]::Round($w * $scale); if ($nw -lt 1) { $nw = 1 }
      $nh = [int][Math]::Round($h * $scale); if ($nh -lt 1) { $nh = 1 }

      $bmp = New-Object System.Drawing.Bitmap($nw, $nh)
      $g   = [System.Drawing.Graphics]::FromImage($bmp)
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.SmoothingMode     = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
      $g.PixelOffsetMode   = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $g.DrawImage($img, 0, 0, $nw, $nh)
      $g.Dispose()
    }
    finally {
      $img.Dispose()
    }

    switch ($orient) {
      2 { $bmp.RotateFlip([System.Drawing.RotateFlipType]::RotateNoneFlipX) }
      3 { $bmp.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipNone) }
      4 { $bmp.RotateFlip([System.Drawing.RotateFlipType]::RotateNoneFlipY) }
      5 { $bmp.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipX) }
      6 { $bmp.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipNone) }
      7 { $bmp.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipX) }
      8 { $bmp.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipNone) }
    }

    $bmp.Save($outPath, $jpegCodec, $encParams)
    $bmp.Dispose()

    $oldKb = [int]($file.Length / 1KB)
    $newKb = [int]((Get-Item $outPath).Length / 1KB)
    $totalOld += $file.Length
    $totalNew += (Get-Item $outPath).Length

    Write-Host ("Готово: {0}  ->  {1}   ({2} КБ, было {3} КБ)" -f $file.Name, $name, $newKb, $oldKb)
    $report += ("{0}    <-    было: {1}" -f $name, $file.Name)
  }
  catch {
    Write-Host ("Не получилось обработать файл: {0}  ({1})" -f $file.Name, $_.Exception.Message) -ForegroundColor Red
  }
}

if ($skipped.Count -gt 0) {
  Write-Host ''
  Write-Host 'Пропущены файлы неподдерживаемого формата:' -ForegroundColor Yellow
  $skipped | ForEach-Object { Write-Host ('  - ' + $_.Name) }
  Write-Host 'Если это HEIC (формат iPhone) — откройте фото на телефоне и сохраните как JPEG.'
}

$reportPath = Join-Path $dest 'список фотографий.txt'
$header = @(
  'СПИСОК ГОТОВЫХ ФОТОГРАФИЙ (обновляется при каждом запуске обработки)',
  'Имя в левой колонке — его и нужно вписывать в файл data/items.js в строку  фото:',
  ''
)
($header + $report) | Out-File -FilePath $reportPath -Encoding UTF8

Write-Host ''
Write-Host ("Итого: обработано файлов — {0}   (было {1} КБ, стало {2} КБ)" -f $report.Count, [int]($totalOld/1KB), [int]($totalNew/1KB)) -ForegroundColor Green
Write-Host "Список готовых файлов записан сюда: $reportPath"
Write-Host ''
Write-Host 'ТЕПЕРЬ: откройте файл data\items.js и напишите имя фото в строке  фото: "имя-фото.jpg"'
Write-Host ''
