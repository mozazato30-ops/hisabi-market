# Copies only the web app assets into ./www for Capacitor Android builds
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$www = Join-Path $root "www"

if (Test-Path $www) { Remove-Item $www -Recurse -Force }
New-Item -ItemType Directory -Path $www | Out-Null

$assets = @(
  "index.html",
  "styles.css",
  "app.js",
  "manifest.json",
  "sw.js",
  "icon.svg",
  "icon-192.png",
  "icon-512.png"
)

foreach ($file in $assets) {
  $src = Join-Path $root $file
  if (Test-Path $src) {
    Copy-Item -Path $src -Destination (Join-Path $www $file) -Force
  }
}

Write-Output "Prepared ./www with $($assets.Count) files for Capacitor."
