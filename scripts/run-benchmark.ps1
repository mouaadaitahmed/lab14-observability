# Campagne complète sous Windows (PowerShell) : 3 stacks x 3 scénarios x 10/50/100/200 utilisateurs.
# Paramètres : -Duration 60 -Ramp 10 -ThinkMs 0 -UsersList 10,50,100,200
param(
    [int]$Duration = 60,
    [int]$Ramp = 10,
    [int]$ThinkMs = 0,
    [int[]]$UsersList = @(10, 50, 100, 200),
    [string[]]$Scenarios = @("read", "write", "mixed"),
    [string[]]$Stacks = @("spring", "express", "laravel"),
    [switch]$SkipReset
)
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

$Ports = @{ spring = 8080; express = 3000; laravel = 8000 }
if ($env:SPRING_PORT) { $Ports.spring = [int]$env:SPRING_PORT }
if ($env:EXPRESS_PORT) { $Ports.express = [int]$env:EXPRESS_PORT }
if ($env:LARAVEL_PORT) { $Ports.laravel = [int]$env:LARAVEL_PORT }

if (-not (Get-Command jmeter -ErrorAction SilentlyContinue)) {
    throw "Apache JMeter introuvable dans le PATH."
}

function Reset-Benchmark {
    # Réinitialise les 3 bases avec le même jeu de données (1000 produits).
    $rootPassword = if ($env:MYSQL_ROOT_PASSWORD) { $env:MYSQL_ROOT_PASSWORD } else { "root" }
    foreach ($stack in @("spring", "express", "laravel")) {
        Write-Host "Chargement du jeu de données : $stack"
        Get-Content "database/benchmark/$stack.sql" -Raw |
            docker compose exec -T mysql mysql -uroot "-p$rootPassword"
    }
}

if (-not $SkipReset) { Reset-Benchmark }

foreach ($stack in $Stacks) {
    $port = $Ports[$stack]
    Write-Host "=== $stack (port $port) : échauffement 10 s ==="
    jmeter -n -t jmeter/product-read.jmx "-Jhost=localhost" "-Jport=$port" `
        "-Jusers=5" "-Jramp=5" "-Jduration=10" "-Jthink_ms=$ThinkMs" `
        -l "results/$stack-warmup.jtl" | Out-Null
    Remove-Item "results/$stack-warmup.jtl" -ErrorAction SilentlyContinue

    foreach ($scenario in $Scenarios) {
        foreach ($users in $UsersList) {
            $out = "results/$stack/$scenario"
            New-Item -ItemType Directory -Force $out | Out-Null
            Write-Host "=== $stack / $scenario / $users utilisateurs ($Duration s) ==="
            docker stats --no-stream | Out-File "$out/$users-docker-stats-before.txt"
            jmeter -n -t "jmeter/product-$scenario.jmx" "-Jhost=localhost" "-Jport=$port" `
                "-Jusers=$users" "-Jramp=$Ramp" "-Jduration=$Duration" "-Jthink_ms=$ThinkMs" `
                -l "$out/$users.jtl" -e -o "$out/$users-dashboard"
            docker stats --no-stream | Out-File "$out/$users-docker-stats-after.txt"
            if ($scenario -ne "read" -and -not $SkipReset) { Reset-Benchmark }
        }
    }
}

python scripts/analyze-results.py --results results
Write-Host "Terminé. Résultats bruts dans results/, résumé dans results/summary.md"
