# Maestro CLI 2.12.1 solo para este proyecto (NO global, NO al PATH).
# Uso: .\e2e\setup-maestro.ps1   (descarga ~350 MB una sola vez)
# Luego: .\e2e\maestro\bin\maestro test .\e2e\flows\login.yaml

$Version = "2.12.1"
$Dest = Join-Path $PSScriptRoot "maestro"
$Zip = Join-Path ([IO.Path]::GetTempPath()) "maestro-$Version.zip"
$Url = "https://github.com/mobile-dev-inc/Maestro/releases/download/cli-$Version/maestro.zip"
$Sha256 = "54dbb0716425626604973cbb374c585ca30272375d9ce15177a1152765ddd9d7"

if (Test-Path (Join-Path $Dest "bin")) {
  Write-Output "Maestro $Version ya instalado en $Dest"
  exit 0
}

Write-Output "Descargando Maestro CLI $Version (~350 MB)..."
Invoke-WebRequest -Uri $Url -OutFile $Zip
$hash = (Get-FileHash $Zip -Algorithm SHA256).Hash.ToLower()
if ($hash -ne $Sha256) { throw "Checksum mismatch: $hash" }
Write-Output "Checksum OK, extrayendo..."
Expand-Archive $Zip -DestinationPath $Dest -Force
Remove-Item $Zip
# El zip trae una carpeta anidada (maestro/maestro): se aplana a e2e/maestro.
$inner = Join-Path $Dest "maestro"
if ((Test-Path $inner) -and (Test-Path (Join-Path $inner "bin"))) {
  Get-ChildItem $inner | Move-Item -Destination $Dest -Force
  Remove-Item $inner
}
if (-not (Test-Path (Join-Path $Dest "bin"))) { throw "Estructura inesperada en $Dest" }
Write-Output "Listo: $(Join-Path $Dest 'bin')"
