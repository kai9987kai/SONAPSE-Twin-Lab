$ErrorActionPreference='Stop'
$role=(Get-Content -LiteralPath (Join-Path $PSScriptRoot 'worker-role.txt')).Trim()
$node=(Get-Content -LiteralPath (Join-Path $PSScriptRoot 'node-path.txt')).Trim()
& $node (Join-Path $PSScriptRoot 'worker.cjs') run $role >> (Join-Path $PSScriptRoot 'last-worker.log')
exit $LASTEXITCODE
