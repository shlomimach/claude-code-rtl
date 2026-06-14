# Builds claude-code-rtl-internal-<version>.vsix WITHOUT vsce, using .NET's
# built-in zip. A .vsix is just an OPC (zip) package with a manifest.
# Run:  powershell -ExecutionPolicy Bypass -File dev\build-vsix.ps1
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$pkg = Get-Content (Join-Path $root "package.json") -Raw | ConvertFrom-Json
$version = $pkg.version
$publisher = $pkg.publisher
$id = $pkg.name

$staging = Join-Path $env:TEMP "crm-rtl-vsix"
if (Test-Path $staging) { Remove-Item -Recurse -Force $staging }
$extDir = Join-Path $staging "extension"
New-Item -ItemType Directory -Force -Path $extDir | Out-Null

# Files that ship inside the extension (mirrors .vscodeignore).
$ship = "package.json", "extension.js", "rtl-css.js", "rtl-js.js", "README.md"
foreach ($f in $ship) { Copy-Item (Join-Path $root $f) (Join-Path $extDir $f) }

$utf8 = New-Object System.Text.UTF8Encoding($false)  # no BOM

$manifest = @"
<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">
  <Metadata>
    <Identity Language="en-US" Id="$id" Version="$version" Publisher="$publisher" />
    <DisplayName>$($pkg.displayName)</DisplayName>
    <Description xml:space="preserve">$($pkg.description)</Description>
    <Categories>Other</Categories>
  </Metadata>
  <Installation>
    <InstallationTarget Id="Microsoft.VisualStudio.Code" />
  </Installation>
  <Dependencies />
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true" />
  </Assets>
</PackageManifest>
"@
[System.IO.File]::WriteAllText((Join-Path $staging "extension.vsixmanifest"), $manifest, $utf8)

$contentTypes = @"
<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="json" ContentType="application/json" />
  <Default Extension="js" ContentType="application/javascript" />
  <Default Extension="md" ContentType="text/markdown" />
  <Default Extension="vsixmanifest" ContentType="text/xml" />
</Types>
"@
[System.IO.File]::WriteAllText((Join-Path $staging "[Content_Types].xml"), $contentTypes, $utf8)

$vsix = Join-Path $root "$id-$version.vsix"
if (Test-Path $vsix) { Remove-Item -Force $vsix }
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($staging, $vsix)

Write-Output "Built: $vsix"
