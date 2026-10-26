# Open Brief's terminal agent/scope picker; BRIEF_TOKEN enables MCP setup.
$ErrorActionPreference = 'Stop'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw 'Node.js 18 or newer is required. Install Node.js, then run this command again.'
}
$briefInstaller = Join-Path ([IO.Path]::GetTempPath()) ('brief-install-' + [guid]::NewGuid().ToString() + '.mjs')
try {
    Invoke-WebRequest 'https://debriefit.web.app/skill/install.mjs' -OutFile $briefInstaller -UseBasicParsing
    & node $briefInstaller
    if ($LASTEXITCODE -ne 0) { throw 'Brief setup failed. Existing config was preserved or backed up; see the error above.' }
} finally {
    Remove-Item -LiteralPath $briefInstaller -Force -ErrorAction SilentlyContinue
}
