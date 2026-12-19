param(
  [string]$InstallDir = $PSScriptRoot
)

$ErrorActionPreference = 'SilentlyContinue'

$chromExt = Join-Path $InstallDir 'Extension'
$ffManifest = Join-Path $InstallDir 'Extension-Firefox\manifest.json'

function Get-DefaultProgId {
  try {
    $key = 'HKCU:\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https\UserChoice'
    return (Get-ItemProperty -Path $key -Name ProgId).ProgId
  } catch {
    return ''
  }
}

$progId = (Get-DefaultProgId).ToLowerInvariant()

$candidates = @(
  @{ Name = 'Brave'; Match = 'brave'; Url = 'brave://extensions/'; Paths = @(
      "$env:ProgramFiles\BraveSoftware\Brave-Browser\Application\brave.exe",
      "${env:ProgramFiles(x86)}\BraveSoftware\Brave-Browser\Application\brave.exe",
      "$env:LOCALAPPDATA\BraveSoftware\Brave-Browser\Application\brave.exe"
    )
  },
  @{ Name = 'Chrome'; Match = 'chrome'; Url = 'chrome://extensions/'; Paths = @(
      "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
      "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
      "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
    )
  },
  @{ Name = 'Edge'; Match = 'edge'; Url = 'edge://extensions/'; Paths = @(
      "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
      "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
    )
  },
  @{ Name = 'Opera'; Match = 'opera'; Url = 'opera://extensions/'; Paths = @(
      "$env:LOCALAPPDATA\Programs\Opera\opera.exe",
      "$env:LOCALAPPDATA\Programs\Opera GX\opera.exe",
      "$env:ProgramFiles\Opera\opera.exe"
    )
  },
  @{ Name = 'Vivaldi'; Match = 'vivaldi'; Url = 'vivaldi://extensions/'; Paths = @(
      "$env:LOCALAPPDATA\Vivaldi\Application\vivaldi.exe",
      "$env:ProgramFiles\Vivaldi\Application\vivaldi.exe"
    )
  },
  @{ Name = 'Firefox'; Match = 'firefox'; Url = 'about:debugging#/runtime/this-firefox'; Paths = @(
      "$env:ProgramFiles\Mozilla Firefox\firefox.exe",
      "${env:ProgramFiles(x86)}\Mozilla Firefox\firefox.exe",
      "$env:LOCALAPPDATA\Mozilla Firefox\firefox.exe"
    )
  }
)

function Find-Exe($paths) {
  foreach ($p in $paths) {
    if ($p -and (Test-Path -LiteralPath $p)) { return $p }
  }
  return $null
}

$chosen = $null
# 1. Prefer user's default browser if found
foreach ($c in $candidates) {
  if ($progId -like "*$($c.Match)*") {
    $exe = Find-Exe $c.Paths
    if ($exe) {
      $chosen = @{ Info = $c; Exe = $exe }
      break
    }
  }
}

# 2. Otherwise pick first installed Chromium browser, then Firefox
if (-not $chosen) {
  foreach ($c in $candidates) {
    $exe = Find-Exe $c.Paths
    if ($exe) {
      $chosen = @{ Info = $c; Exe = $exe }
      break
    }
  }
}

if ($chosen -and $chosen.Info.Name -eq 'Firefox') {
  if (Test-Path -LiteralPath $ffManifest) {
    Set-Clipboard -Value $ffManifest
    Start-Process -FilePath 'explorer.exe' -ArgumentList "/select,`"$ffManifest`""
  }
  Start-Process -FilePath $chosen.Exe -ArgumentList $chosen.Info.Url
} else {
  if (Test-Path -LiteralPath $chromExt) {
    Set-Clipboard -Value $chromExt
    Start-Process -FilePath 'explorer.exe' -ArgumentList "/select,`"$chromExt`""
  }
  if ($chosen) {
    Start-Process -FilePath $chosen.Exe -ArgumentList $chosen.Info.Url
  }
}
