#Requires -Version 5.1
<#
.SYNOPSIS
    Launches ShellDeck (Linux & PowerShell Command Helper) in the default browser.
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $ScriptDir) { $ScriptDir = $PSScriptRoot }
Set-Location -Path $ScriptDir

$IndexPath = Join-Path -Path $ScriptDir -ChildPath 'index.html'
if (-not (Test-Path -Path $IndexPath -PathType Leaf)) {
    throw [System.IO.FileNotFoundException]::new("Could not find index.html at '$IndexPath'.")
}

Write-Output "Opening ShellDeck: $IndexPath"
Start-Process -FilePath $IndexPath
