# ============================================================================
#  Указать адрес сайта
#  Заменяет адрес «example.ru» на ваш настоящий во всех нужных файлах:
#  robots.txt, sitemap.xml и на страницах сайта.
#  Запускать через файл «Указать адрес сайта.cmd» в этой же папке.
# ============================================================================

$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }

$cur = (Get-Location).Path
if     (Test-Path (Join-Path $cur 'set-domain.ps1')) { $root = Split-Path -Parent $cur }
elseif (Test-Path (Join-Path $cur 'index.html'))     { $root = $cur }
else                                                 { $root = Split-Path -Parent $cur }

Write-Host ''
Write-Host '=== Указать адрес сайта ===' -ForegroundColor Green
Write-Host 'Например:  https://loza-i-svet.ru'
Write-Host ''

$answer = $env:LOZA_DOMAIN
if ([string]::IsNullOrWhiteSpace($answer)) { $answer = Read-Host 'Введите адрес сайта' }

if ([string]::IsNullOrWhiteSpace($answer)) {
  Write-Host 'Адрес не введён — ничего не меняю.' -ForegroundColor Yellow
  Write-Host ''
  exit 0
}

$domain = $answer.Trim().TrimEnd('/') -replace '^https?://', ''

if ($domain -notmatch '^[A-Za-z0-9\.\-]+$' -or $domain -notmatch '\.') {
  Write-Host 'Похоже, в адресе ошибка. Он должен выглядеть примерно так: loza-i-svet.ru' -ForegroundColor Red
  Write-Host ''
  exit 1
}

# Что записано в файлах сейчас
$old = 'example.ru'
$robotsPath = Join-Path $root 'robots.txt'
if (Test-Path $robotsPath) {
  $m = [regex]::Match((Get-Content -Raw -Encoding UTF8 $robotsPath), 'Sitemap:\s*https?://([^/\s]+)')
  if ($m.Success) { $old = $m.Groups[1].Value }
}

if ($old -eq $domain) {
  Write-Host ("Адрес уже указан: {0} — менять нечего." -f $domain) -ForegroundColor Yellow
  Write-Host ''
  exit 0
}

Write-Host ("Меняю адрес: {0}  ->  {1}" -f $old, $domain)
Write-Host ''

# Собираем файлы, в которых может встречаться адрес
$files = @()
$files += @(Get-ChildItem -Path $root -Filter '*.html' -File)
if (Test-Path $robotsPath)                { $files += (Get-Item $robotsPath) }
if (Test-Path (Join-Path $root 'sitemap.xml')) { $files += (Get-Item (Join-Path $root 'sitemap.xml')) }

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$changed = 0

foreach ($file in $files) {
  $text = [System.IO.File]::ReadAllText($file.FullName, [System.Text.Encoding]::UTF8)
  if ($text.Contains($old)) {
    $newText = $text.Replace($old, $domain)
    [System.IO.File]::WriteAllText($file.FullName, $newText, $utf8NoBom)
    Write-Host ('  обновлён: ' + $file.Name)
    $changed++
  }
}

if ($changed -eq 0) {
  Write-Host ('Адрес {0} в файлах не найден — возможно, он уже заменён.' -f $old) -ForegroundColor Yellow
} else {
  Write-Host ''
  Write-Host ("Готово: обновлено файлов — {0}" -f $changed) -ForegroundColor Green
}

Write-Host ''
Write-Host 'Теперь заново выложите папку Loza_net на хостинг, чтобы изменения попали в интернет.'
Write-Host ''
