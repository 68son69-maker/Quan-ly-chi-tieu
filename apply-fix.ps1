# =====================================================================
# apply-fix.ps1 - Doc Dan-Code-Vao-Day.txt va ap dung vao project
# Chay bang:  .\sua      (huong dan chi tiet nam o dau file Dan-Code-Vao-Day.txt)
# File nay chi chua chu khong dau (ASCII) de PowerShell 5.1 doc khong bi loi font.
# =====================================================================
param(
  [switch]$Push,
  [string]$Msg = "cap nhat app",
  [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot
if (-not $Root) { $Root = (Get-Location).Path }
$Root = $Root.TrimEnd('\')
$RootSep = $Root + '\'
Set-Location -LiteralPath $Root

$Utf8 = New-Object System.Text.UTF8Encoding($false)   # UTF-8 khong BOM
$Src  = Join-Path $Root "Dan-Code-Vao-Day.txt"

$Template = @'
=====================================================================
  DAN-CODE-VAO-DAY.txt  -  Dan code sua app vao day, roi chay lenh
=====================================================================
  SUA GI -> SUA FILE NAO (moi viec chi dung 1 cho):
    Mau sac, font, hieu ung ............ css/Style.css
    So tien / hu / danh muc mac dinh ... js/Data.js
    Sua loi, sua cach tinh, nut co san . js/App.js
    THEM CHUC NANG MOI ................. js/features.js  (1 khoi addFeature, tu co giao dien + logic)
    Chu / bo cuc khung trang (hiem) .... Index.html

  CACH DUNG (3 buoc):
   1) Dan noi dung vao DUOI file nay (theo 1 trong 3 mau ben duoi)
   2) Luu file (Ctrl+S)
   3) Mo Terminal trong VS Code, go:
        .\sua                          ap dung vao file (xem thu bang Live Server)
        .\sua -DryRun                  chi kiem tra, chua ghi gi
        .\sua -Push -Msg "noi dung"    sua xong tu dong commit + push len GitHub

  3 MAU (dong bat dau bang #### phai nam sat le trai, dong mau ben duoi
  thut vao nen khong bi tinh la lenh):

   MAU 1 - Thay ca file:
       #### FILE: js/App.js
       (toan bo noi dung file moi)

   MAU 2 - Sua mot doan nho (doan cu phai khop CHINH XAC, chi xuat hien 1 lan):
       #### EDIT: js/App.js
       <<<<
       chu cu can tim
       ====
       chu moi thay vao
       >>>>
     (1 muc EDIT co the chua nhieu cap <<<< ==== >>>> lien tiep)

   MAU 3 - Them vao cuoi file:
       #### APPEND: js/features.js
       (noi dung them vao cuoi)

  Moi lan chay: file nay duoc dua ve trang. Khong tao ban sao luu.
  EDIT/APPEND chi sua khi doan cu khop CHINH XAC; co loi o BAT KY doan nao
  -> KHONG file nao bi sua. Sua nham thi go:  git restore .
=====================================================================
'@

function Fail([string]$m) {
  Write-Host ""
  Write-Host ("LOI: " + $m) -ForegroundColor Red
  Write-Host "Khong co file nao bi thay doi." -ForegroundColor Yellow
  exit 1
}

function ToLF([string]$s) { return (($s -replace "`r`n", "`n") -replace "`r", "`n") }

function Trim-Blank($list) {
  $a = @($list)
  $s = 0
  $e = $a.Count - 1
  while ($s -le $e -and $a[$s].Trim() -eq "") { $s++ }
  while ($e -ge $s -and $a[$e].Trim() -eq "") { $e-- }
  if ($e -lt $s) { return "" }
  return (($a[$s..$e]) -join "`n")
}

function Resolve-Rel([string]$rel) {
  $rel  = $rel -replace '/', '\'
  $full = [System.IO.Path]::GetFullPath((Join-Path $Root $rel))
  if (-not $full.StartsWith($RootSep, [System.StringComparison]::OrdinalIgnoreCase)) {
    Fail ("Duong dan nam ngoai thu muc project: " + $rel)
  }
  return $full
}

function Do-Push {
  Write-Host ""
  Write-Host "Dang day len GitHub..." -ForegroundColor Cyan
  $ErrorActionPreference = "Continue"
  $st = git status --porcelain
  if (-not $st) {
    Write-Host "Khong co thay doi de commit."
  } else {
    git add -A
    git commit -m $Msg
    git push
    if ($LASTEXITCODE -ne 0) { Write-Host "Push chua thanh cong - xem thong bao o tren." -ForegroundColor Red }
    else { Write-Host "Da push xong. GitHub Pages thuong cap nhat sau 1-2 phut." -ForegroundColor Green }
  }
}

# ---------- 1. DOC VA TACH FILE TXT ----------
if (-not (Test-Path -LiteralPath $Src)) { Fail "Khong thay file Dan-Code-Vao-Day.txt canh script nay." }

$raw   = ToLF ([System.IO.File]::ReadAllText($Src, $Utf8))
$lines = $raw -split "`n"

$sections = @()
$curSec = $null
foreach ($ln in $lines) {
  if ($ln -match '^####\s+(FILE|EDIT|APPEND)\s*:\s*(.+?)\s*$') {
    $curSec = [pscustomobject]@{
      Mode  = $Matches[1].ToUpper()
      Path  = $Matches[2]
      Lines = (New-Object System.Collections.ArrayList)
    }
    $sections += $curSec
  }
  elseif ($curSec -ne $null) {
    [void]$curSec.Lines.Add($ln)
  }
}
if ($sections.Count -eq 0 -and $Push -and -not $DryRun) {
  Write-Host "File Dan-Code-Vao-Day.txt dang trong -> chi commit + push cac thay doi hien co." -ForegroundColor Yellow
  Do-Push
  exit 0
}
if ($sections.Count -eq 0) {
  Fail "Dan-Code-Vao-Day.txt chua co muc nao (dong bat dau bang  #### FILE:  /  #### EDIT:  /  #### APPEND:  ) de ap dung."
}

# ---------- 2. TINH TOAN TRONG BO NHO (chua ghi gi) ----------
$pending = [ordered]@{}
$report  = New-Object System.Collections.ArrayList

function Get-Current([string]$full) {
  if ($pending.Contains($full)) { return $pending[$full] }
  if (Test-Path -LiteralPath $full) { return (ToLF ([System.IO.File]::ReadAllText($full, $Utf8))) }
  return $null
}

foreach ($s in $sections) {
  $full = Resolve-Rel $s.Path

  if ($s.Mode -eq "FILE") {
    $body = Trim-Blank $s.Lines
    if ($body -eq "") { Fail ("FILE: " + $s.Path + " dang trong.") }
    $pending[$full] = $body + "`n"
    [void]$report.Add("THAY CA FILE  : " + $s.Path)
  }
  elseif ($s.Mode -eq "APPEND") {
    $text = Get-Current $full
    if ($text -eq $null) { Fail ("APPEND: khong thay file " + $s.Path) }
    $body = Trim-Blank $s.Lines
    if ($body -eq "") { Fail ("APPEND: " + $s.Path + " dang trong.") }
    $pending[$full] = $text.TrimEnd("`n") + "`n`n" + $body + "`n"
    [void]$report.Add("THEM CUOI FILE : " + $s.Path)
  }
  else {
    # EDIT: nhieu khoi <<<< ... ==== ... >>>>
    $state = 0
    $find  = New-Object System.Collections.ArrayList
    $rep   = New-Object System.Collections.ArrayList
    $n = 0
    foreach ($l in $s.Lines) {
      $t = $l.TrimEnd()
      if ($state -eq 0) {
        if ($t -eq "<<<<") { $state = 1; $find.Clear(); $rep.Clear() }
      }
      elseif ($state -eq 1) {
        if ($t -eq "====") { $state = 2 } else { [void]$find.Add($l) }
      }
      else {
        if ($t -eq ">>>>") {
          $n++
          $f = ($find -join "`n")
          $r = ($rep -join "`n")
          if ($f.Trim() -eq "") { Fail ("EDIT " + $s.Path + " khoi so " + $n + ": phan 'chu cu' dang trong.") }
          $text = Get-Current $full
          if ($text -eq $null) { Fail ("EDIT: khong thay file " + $s.Path) }
          $i = $text.IndexOf($f, [System.StringComparison]::Ordinal)
          $preview = $f.Substring(0, [Math]::Min(70, $f.Length)) -replace "`n", " "
          if ($i -lt 0) { Fail ("EDIT " + $s.Path + " khoi so " + $n + ": KHONG tim thay doan can sua: [" + $preview + "...]  (file da sua roi, hoac chep sai?)") }
          $j = $text.IndexOf($f, $i + $f.Length, [System.StringComparison]::Ordinal)
          if ($j -ge 0) { Fail ("EDIT " + $s.Path + " khoi so " + $n + ": doan can sua xuat hien nhieu hon 1 lan, hay chep dai hon cho duy nhat: [" + $preview + "...]") }
          $pending[$full] = $text.Substring(0, $i) + $r + $text.Substring($i + $f.Length)
          $state = 0
        }
        else { [void]$rep.Add($l) }
      }
    }
    if ($state -ne 0) { Fail ("EDIT " + $s.Path + ": thieu dong ==== hoac >>>> o khoi cuoi.") }
    if ($n -eq 0)     { Fail ("EDIT " + $s.Path + ": khong co khoi <<<< ==== >>>> nao.") }
    [void]$report.Add("SUA " + $n + " CHO     : " + $s.Path)
  }
}

Write-Host ""
Write-Host "Kiem tra xong, tat ca hop le. Se ap dung:" -ForegroundColor Cyan
foreach ($r in $report) { Write-Host ("  - " + $r) }

if ($DryRun) {
  Write-Host ""
  Write-Host "(DryRun) Chua ghi gi ca. Bo -DryRun de ap dung that." -ForegroundColor Green
  exit 0
}

# ---------- 3. GHI FILE ----------
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
foreach ($full in @($pending.Keys)) {
  $dir = Split-Path $full
  if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  [System.IO.File]::WriteAllText($full, $pending[$full], $Utf8)
}

# ---------- 4. TANG PHIEN BAN CACHE CUA sw.js (neu co) ----------
# Giup dien thoai/trinh duyet lay ban moi thay vi ban cu trong cache.
$webChanged = @($pending.Keys | Where-Object { $_ -match '\.(js|css|html)$' -and $_ -notmatch '\\sw\.js$' })
$swPath = Join-Path $Root "sw.js"
if ($webChanged.Count -gt 0 -and (Test-Path -LiteralPath $swPath)) {
  try {
    $sw  = [System.IO.File]::ReadAllText($swPath, $Utf8)
    $rx  = New-Object System.Text.RegularExpressions.Regex('(?i)((?:const|let|var)\s+\w*cache\w*\s*=\s*)(["''])([^"'']*?)(-\d{12,14})?\2')
    $ver = "-" + $stamp.Replace("-", "")
    if ($rx.IsMatch($sw)) {
      $eval = [System.Text.RegularExpressions.MatchEvaluator]{ param($m) $m.Groups[1].Value + $m.Groups[2].Value + $m.Groups[3].Value + $ver + $m.Groups[2].Value }
      $sw2 = $rx.Replace($sw, $eval, 1)
      [System.IO.File]::WriteAllText($swPath, $sw2, $Utf8)
      Write-Host "  - Da tang ma phien ban cache trong sw.js" -ForegroundColor DarkGray
    } else {
      Write-Host "  ! Khong thay ten cache trong sw.js. Neu app khong tu cap nhat tren dien thoai, hay gui sw.js cho tro ly." -ForegroundColor Yellow
    }
  } catch {
    Write-Host "  ! Khong tu cap nhat duoc sw.js (bo qua)." -ForegroundColor Yellow
  }
}

# ---------- 5. DUA FILE TXT VE TRANG ----------
[System.IO.File]::WriteAllText($Src, (ToLF $Template) + "`n", $Utf8)

Write-Host ""
Write-Host "XONG! Da sua file." -ForegroundColor Green
Write-Host "Mo Live Server de xem thu (nhan Ctrl+Shift+R neu chua thay doi)." -ForegroundColor Green
Write-Host "Sua nham? Go:  git restore .   (ve ban da commit gan nhat)" -ForegroundColor DarkGray

# ---------- 6. COMMIT + PUSH (neu co -Push) ----------
if ($Push) { Do-Push }
else {
  Write-Host "Xem thu on roi thi day len GitHub bang:  .\sua -Push -Msg ""noi dung thay doi""" -ForegroundColor DarkGray
}
