$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$interpreter = Join-Path $PSScriptRoot '.venv/Scripts/python.exe'
if (-not (Test-Path -LiteralPath $interpreter)) {
    throw 'Create the virtual environment and install backend/requirements.txt as described in README.md.'
}
& $interpreter -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
exit $LASTEXITCODE
