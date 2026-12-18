# Importa "Lista de Clientes.csv" (Desktop) -> src/lib/clientes-seed.ts
# Uso: pwsh -File scripts/import-clientes.ps1
$ErrorActionPreference = 'Stop'
$f = Join-Path $env:USERPROFILE 'Desktop\Lista de Clientes.csv'
$out = Join-Path (Split-Path -Parent $PSScriptRoot) 'src\lib\clientes-seed.ts'

if (-not (Test-Path $f)) { Write-Error "CSV não encontrado: $f"; exit 1 }

$rows = Import-Csv $f -Delimiter ';' -Encoding UTF8

function To-Iso([string]$d) {
  if (-not $d) { return '' }
  $p = $d.Split('/')
  if ($p.Count -ne 3) { return '' }
  return "$($p[2])-$($p[1])-$($p[0])"
}

function Q([string]$s) {
  if ($null -eq $s) { return '""' }
  return ($s | ConvertTo-Json -Compress)
}

$sb = New-Object System.Text.StringBuilder
[void]$sb.AppendLine('// Base real de clientes da Texas Barbearia — gerado de "Lista de Clientes.csv".')
[void]$sb.AppendLine('// Nao editar a mao: reimportar com scripts/import-clientes.ps1 quando a lista mudar.')
[void]$sb.AppendLine("import type { Cliente } from './store';")
[void]$sb.AppendLine('')
[void]$sb.AppendLine('export const CLIENTES_SEED: Cliente[] = [')

$i = 0
foreach ($r in $rows) {
  $i++
  $nome = if ($r.Nome) { $r.Nome } else { '(sem nome)' }
  $cad = To-Iso $r.Cadastro
  $ult = To-Iso $r.'Última Ativ.'
  $id = 'c' + $i.ToString('D3')
  $line = '  { id: "' + $id + '", nome: ' + (Q $nome) + ', telefone: ' + (Q $r.Telefone) +
          ', email: ' + (Q $r.'E-mail') + ', cadastro: "' + $cad + '", ultimaAtiv: "' + $ult +
          '", status: "' + $r.Status + '" },'
  [void]$sb.AppendLine($line)
}

[void]$sb.AppendLine('];')
[void]$sb.AppendLine('')

[System.IO.File]::WriteAllText($out, $sb.ToString(), (New-Object System.Text.UTF8Encoding($false)))
Write-Output "Gerado: $out ($i clientes, $((Get-Item $out).Length) bytes)"
