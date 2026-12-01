param(
  [Parameter(Mandatory=$true)][string]$AuditDirectory,
  [Parameter(Mandatory=$true)][string]$MinecraftResources
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$mapping = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'vegetation-textures.json') -Raw | ConvertFrom-Json -AsHashtable
$destination = Join-Path $PSScriptRoot '../dist/assets/vegetation'
[void](New-Item -ItemType Directory -Path $destination -Force)
$icons = [ordered]@{}
$sources = [ordered]@{}
foreach ($id in $mapping.Keys | Sort-Object) {
  $item = $mapping[$id]
  $file = ($id -replace ':','-') + '.png'
  $target = Join-Path $destination $file
  if ($item.jar) {
    $archive = [System.IO.Compression.ZipFile]::OpenRead((Join-Path $AuditDirectory $item.jar))
    try {
      $entry = $archive.GetEntry($item.path)
      if (!$entry) { throw "Missing texture: $($item.path)" }
      [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$target,$true)
    } finally { $archive.Dispose() }
  } else {
    Copy-Item -LiteralPath (Join-Path $MinecraftResources $item.path) -Destination $target
  }
  $icons[$id] = $file
  $sources[$file] = [ordered]@{source=($item.jar ?? 'Minecraft 1.7.10');path=$item.path;sha256=(Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLowerInvariant()}
  if ($item.note) { $sources[$file]['note'] = $item.note }
}
Set-Content -LiteralPath (Join-Path $destination 'catalog.js') -Value ('export const vegetationIcons = ' + ($icons | ConvertTo-Json -Compress) + ';') -Encoding utf8NoBOM
Set-Content -LiteralPath (Join-Path $destination 'sources.json') -Value ($sources | ConvertTo-Json -Depth 5) -Encoding utf8NoBOM
Write-Output "Imported $($icons.Count) vegetation textures."
