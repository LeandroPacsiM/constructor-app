# E2E smoke de la app en el emulador (Fase 7). No requiere instalar nada:
# usa adb + uiautomator del Android SDK. Toca la app real en Expo Go y
# verifica textos en pantalla. Deja capturas en e2e/shots (sirven de
# evidencia para el informe).
#
# Uso: .\e2e\smoke.ps1 [-DevUrl exp://192.168.18.228:8081]
# Requiere: emulador arriba, `npx expo start` corriendo, API corriendo.
# Crea 1 pedido real como cliente (visible en Dashboard: es demo util).

param([string]$DevUrl = "exp://192.168.18.228:8081")

$ErrorActionPreference = "Stop"
$pass = 0; $fail = 0; $failed = @()
$shots = Join-Path $PSScriptRoot "shots"
New-Item -ItemType Directory -Force $shots | Out-Null
$shotN = 0

function Check([string]$name, [scriptblock]$body) {
  try { & $body; $script:pass++; Write-Output "  OK   $name" }
  catch {
    $script:fail++; $script:failed += $name
    Write-Output "  FALLA $name -> $($_.Exception.Message)"
    Shot ("falla-" + ($name -replace "[^a-z0-9]+", "-"))
    adb pull /sdcard/e2e.xml (Join-Path $shots ("falla-" + ($name -replace "[^a-z0-9]+", "-") + ".xml")) | Out-Null
  }
}
function Assert($cond, [string]$msg) { if (-not $cond) { throw $msg } }

function Dump() {
  adb shell uiautomator dump /sdcard/e2e.xml | Out-Null
  $tmp = Join-Path ([IO.Path]::GetTempPath()) "e2e-ui.xml"
  adb pull /sdcard/e2e.xml $tmp | Out-Null
  return [xml](Get-Content $tmp -Raw)
}

function Shot([string]$name) {
  $script:shotN++
  $file = Join-Path $shots ("{0:D2}-{1}.png" -f $script:shotN, $name)
  $p = New-Object Diagnostics.Process
  $p.StartInfo.FileName = "adb"
  $p.StartInfo.Arguments = "exec-out screencap -p"
  $p.StartInfo.RedirectStandardOutput = $true
  $p.StartInfo.UseShellExecute = $false
  $p.Start() | Out-Null
  $ms = New-Object IO.MemoryStream
  $p.StandardOutput.BaseStream.CopyTo($ms)
  $p.WaitForExit()
  [IO.File]::WriteAllBytes($file, $ms.ToArray())
  Write-Output "       captura: $file"
}

function Center([string]$bounds) {
  $m = [regex]::Match($bounds, '\[(\d+),(\d+)\]\[(\d+),(\d+)\]')
  if (-not $m.Success) { return $null }
  $cx = ([int]$m.Groups[1].Value + [int]$m.Groups[3].Value) / 2
  $cy = ([int]$m.Groups[2].Value + [int]$m.Groups[4].Value) / 2
  $out = @()
  $out += [int]$cx
  $out += [int]$cy
  return $out
}

function FindNode($xml, [string]$text) {
  $parents = @{}
  foreach ($n in $xml.SelectNodes("//node")) {
    foreach ($c in $n.SelectNodes("node")) { $parents[$c] = $n }
  }
  foreach ($n in $xml.SelectNodes("//node[@text='$text']")) {
    $cur = $n
    while ($cur -ne $null) {
      $c = Center $cur.bounds
      if ($c -and ($c[0] -ne 0 -or $c[1] -ne 0)) { return $c }
      $cur = $parents[$cur]
    }
  }
  return $null
}

function TapText($xml, [string]$text) {
  $c = FindNode $xml $text
  Assert ($c -ne $null) "no se ve '$text'"
  adb shell input tap ([int]$c[0]) ([int]$c[1]) | Out-Null
  Start-Sleep -Seconds 2
}

function Texts($xml) {
  return @($xml.SelectNodes("//node[@text!='']") | ForEach-Object { $_.text } | Select-Object -Unique)
}

function WaitFor([string]$text, [int]$secs = 30) {
  $t = 0
  while ($t -lt $secs) {
    $x = Dump
    if (FindNode $x $text) { return $x }
    Start-Sleep -Seconds 2; $t += 2
  }
  throw "timeout esperando '$text'"
}

function SwipeDown() {
  adb shell input swipe 672 2200 672 800 | Out-Null
  Start-Sleep -Seconds 1
}

function KeyboardShown() {
  return (adb shell dumpsys input_method | Select-String "mInputShown=true") -ne $null
}

function HideKeyboard() {
  if (KeyboardShown) { adb shell input keyevent 4 | Out-Null; Start-Sleep -Seconds 1 }
}

function TypeAscii([string]$s) {
  adb shell input text ($s -replace " ", "%s") | Out-Null
  Start-Sleep -Seconds 1
}

function EditFields($xml) {
  $list = New-Object Collections.ArrayList
  foreach ($n in $xml.SelectNodes("//node[@class='android.widget.EditText']")) {
    $c = Center $n.bounds
    if ($c) { [void]$list.Add(@{ c = $c; n = $n }) }
  }
  $sorted = @($list | Sort-Object { $_.c[1] })
  return ,$sorted
}

Write-Output "== E2E El Constructor =="
Write-Output "Dev: $DevUrl"

# 1. Abrir la app en Expo Go
Check "abrir app" {
  adb shell am start -a android.intent.action.VIEW -d $DevUrl | Out-Null
  $x = WaitFor "El Constructor" 60
  Shot "01-arranque"
}

# 2. Si hay sesion recordada, cerrar sesion para partir del login
Check "partir del login" {
  $x = Dump
  if (FindNode $x "Ingresar") { return }
  TapText $x "Perfil"
  $x = WaitFor "Cerrar sesión"
  TapText $x "Cerrar sesión"
  $x = WaitFor "Salir"
  TapText $x "Salir"
  WaitFor "Ingresar" | Out-Null
  Shot "02-login"
}

# 3. Login como cliente
Check "login cliente" {
  $x = Dump
  $fields = EditFields $x
  Assert ($fields.Count -ge 2) "no hay 2 campos (hay $($fields.Count))"
  $f = $fields[0].c; adb shell input tap ([int]$f[0]) ([int]$f[1]) | Out-Null
  Start-Sleep -Seconds 1
  TypeAscii "cliente@test.com"
  $f = $fields[1].c; adb shell input tap ([int]$f[0]) ([int]$f[1]) | Out-Null
  Start-Sleep -Seconds 1
  TypeAscii "123456"
  HideKeyboard
  $x = Dump
  TapText $x "Ingresar"
  WaitFor "Agregar" | Out-Null
  Shot "03-catalogo"
}

# 4. Catalogo con productos de la API (sube arriba: FlatList virtualiza)
Check "catalogo con datos" {
  $x = Dump
  if (FindNode $x "Todos") { TapText $x "Todos"; $x = Dump }
  $seen = $false
  for ($i = 0; $i -lt 4 -and -not $seen; $i++) {
    if (FindNode $x "Cemento Andino 42.5kg") { $seen = $true }
    else { SwipeDown; $x = Dump }
  }
  Assert ($seen) "falta producto API"
  Assert ((Texts $x) -contains "Agregar") "falta boton Agregar"
  Shot "03b-catalogo-arriba"
}

# 5. Busqueda filtra (EditText, o el placeholder como respaldo)
Check "busqueda filtra" {
  $found = $null
  for ($i = 0; $i -lt 8 -and -not $found; $i++) {
    $x = Dump
    $fields = EditFields $x
    if ($fields.Count -ge 1) { $found = $fields[0].c }
    else { $found = FindNode $x "Buscar cemento, fierro." }
    if (-not $found) { Start-Sleep -Seconds 2 }
  }
  Assert ($found -ne $null) "no hay buscador"
  adb shell input tap ([int]$found[0]) ([int]$found[1]) | Out-Null
  Start-Sleep -Seconds 1
  TypeAscii "martillo"
  $hit = $false
  for ($i = 0; $i -lt 4 -and -not $hit; $i++) {
    Start-Sleep -Seconds 2
    $x = Dump
    if ((Texts $x) -contains "Martillo mango fibra 16oz") { $hit = $true }
  }
  Assert ($hit) "no filtra martillo"
  Shot "04-busqueda"
  HideKeyboard
}

# 6. Agregar al carrito (primer Agregar visible)
Check "agregar al carrito" {
  $x = Dump
  TapText $x "Agregar"
  Start-Sleep -Seconds 2
  Shot "05-agregado"
}

Write-Output ""
Write-Output "== Resultado: $pass OK, $fail FALLAS =="
if ($fail -gt 0) { Write-Output ($failed -join "`n"); exit 1 }
