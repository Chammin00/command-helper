#Requires -Version 5.1
<#
.SYNOPSIS
    ShellDeck Terminal Companion (sd.ps1) — Instant Linux & PowerShell command lookup and clipboard copy.
.EXAMPLE
    .\sd.ps1 "kill port"
    .\sd.ps1 "large files" -Copy
    .\sd.ps1 "docker logs" -Linux -Copy
    .\sd.ps1 -Category network
    .\sd.ps1 -Web
#>
[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [string]$Query = '',

    [Parameter()]
    [string]$Category = '',

    [Parameter()]
    [switch]$Linux,

    [Parameter()]
    [switch]$Copy,

    [Parameter()]
    [switch]$Web,

    [Parameter()]
    [int]$Limit = 8
)

$ErrorActionPreference = 'Stop'

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $ScriptDir) { $ScriptDir = $PSScriptRoot }
Set-Location -Path $ScriptDir

if ($Web) {
    $IndexPath = Join-Path -Path $ScriptDir -ChildPath 'index.html'
    if (-not (Test-Path -Path $IndexPath -PathType Leaf)) {
        throw [System.IO.FileNotFoundException]::new("Could not find index.html at '$IndexPath'.")
    }
    Start-Process -FilePath $IndexPath
    Write-Output "Opened ShellDeck Web Companion: $IndexPath"
    return
}

$DataPath = Join-Path -Path $ScriptDir -ChildPath 'commands.json'
if (-not (Test-Path -Path $DataPath -PathType Leaf)) {
    throw [System.IO.FileNotFoundException]::new("Missing commands.json at '$DataPath'.")
}

$Library = Get-Content -Path $DataPath -Raw -Encoding UTF8 | ConvertFrom-Json
$Commands = @($Library.commands)

if ($Category) {
    $Commands = @($Commands | Where-Object { $_.category -like "*$Category*" })
}

$Tokens = @()
if ($Query.Trim()) {
    $Tokens = @($Query.Trim().ToLower().Split(' ', [System.StringSplitOptions]::RemoveEmptyEntries))
}

$Scored = @()
foreach ($cmd in $Commands) {
    $score = 1
    if ($Tokens.Count -gt 0) {
        $score = 0
        $title = if ($null -ne $cmd.title) { $cmd.title.ToLower() } else { '' }
        $desc = if ($null -ne $cmd.description) { $cmd.description.ToLower() } else { '' }
        $kw = if ($null -ne $cmd.keywords) { ($cmd.keywords -join ' ').ToLower() } else { '' }
        $lCmd = if ($null -ne $cmd.linux -and $null -ne $cmd.linux.cmd) { $cmd.linux.cmd.ToLower() } else { '' }
        $pCmd = if ($null -ne $cmd.powershell -and $null -ne $cmd.powershell.cmd) { $cmd.powershell.cmd.ToLower() } else { '' }
        $cat = if ($null -ne $cmd.category) { $cmd.category.ToLower() } else { '' }

        $allMatched = $true
        foreach ($tok in $Tokens) {
            $matched = $false
            if ($title.Contains($tok)) { $score += 10; $matched = $true }
            if ($kw.Contains($tok)) { $score += 8; $matched = $true }
            if ($lCmd.Contains($tok) -or $pCmd.Contains($tok)) { $score += 6; $matched = $true }
            if ($desc.Contains($tok)) { $score += 4; $matched = $true }
            if ($cat.Contains($tok)) { $score += 3; $matched = $true }
            if (-not $matched) { $allMatched = $false; break }
        }
        if (-not $allMatched) { continue }
    }

    $Scored += [PSCustomObject]@{
        Score   = $score
        Command = $cmd
    }
}

$Results = @($Scored | Sort-Object -Property Score -Descending | Select-Object -First $Limit | ForEach-Object { $_.Command })

if (@($Results).Count -eq 0) {
    Write-Output "No commands matched query '$Query'."
    return
}

function Resolve-DefaultParams {
    param([string]$Template, [object[]]$Params)
    $resolved = $Template
    if ($null -ne $Params) {
        foreach ($p in $Params) {
            $placeholder = '{{' + $p.key + '}}'
            $resolved = $resolved.Replace($placeholder, [string]$p.defaultValue)
        }
    }
    return $resolved
}

if ($Copy) {
    $Top = $Results[0]
    $TargetTemplate = if ($Linux) { $Top.linux.cmd } else { $Top.powershell.cmd }
    $FinalCmd = Resolve-DefaultParams -Template $TargetTemplate -Params $Top.params
    Set-Clipboard -Value $FinalCmd
    $ShellName = if ($Linux) { 'Linux' } else { 'PowerShell' }
    Write-Output "Copied [$ShellName] ($($Top.title)):"
    Write-Output "  $FinalCmd"
    return
}

$Index = 1
foreach ($item in $Results) {
    $LinuxText = Resolve-DefaultParams -Template $item.linux.cmd -Params $item.params
    $PsText = Resolve-DefaultParams -Template $item.powershell.cmd -Params $item.params
    Write-Output "[$Index] $($item.title)  [$($item.category) | $($item.risk)]"
    Write-Output "    Linux : $LinuxText"
    Write-Output "    PS    : $PsText"
    Write-Output ""
    $Index++
}
Write-Output "Tip: Re-run with -Copy (PowerShell) or -Linux -Copy (Linux) to copy #1 directly, or -Web for the full UI."
