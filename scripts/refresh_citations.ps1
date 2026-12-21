<#
.SYNOPSIS
    Semi-annual automatic citation collector using OpenAlex + Semantic Scholar APIs (zero CAPTCHA / zero API key).
    Updates `citations` and `citations_updated` in content/papers/*.md and rebuilds the site.
#>

[CmdletBinding()]
param(
    [switch]$DryRun
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

try {
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
    $OutputEncoding = [System.Text.Encoding]::UTF8
    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072
} catch {}

$scriptDir = $PSScriptRoot
$siteRoot = Split-Path -Parent $scriptDir
$papersDir = Join-Path $siteRoot (Join-Path "content" "papers")
$today = (Get-Date).ToString("yyyy-MM-dd")
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

$mdFiles = Get-ChildItem -LiteralPath $papersDir -Filter "*.md" -File
$updated = 0

foreach ($file in $mdFiles) {
    $raw = [System.IO.File]::ReadAllText($file.FullName, [System.Text.Encoding]::UTF8)
    $doiMatch = [regex]::Match($raw, '(?m)^doi:\s*(10\.\S+)')
    if (-not $doiMatch.Success) { continue }
    $doi = $doiMatch.Groups[1].Value.Trim()

    $oldMatch = [regex]::Match($raw, '(?m)^citations:\s*(\d+)')
    $oldCount = if ($oldMatch.Success) { [int]$oldMatch.Groups[1].Value } else { 0 }

    $oaCount = -1
    $s2Count = -1
    $crCount = -1

    # 1. OpenAlex API
    try {
        $resp = Invoke-RestMethod -Uri "https://api.openalex.org/works/https://doi.org/$doi" -Headers @{ "User-Agent" = "GZU-Ge-Group-PaperGraph/1.0 (mailto:xge@gzu.edu.cn)" } -TimeoutSec 8
        if ($null -ne $resp.cited_by_count) { $oaCount = [int]$resp.cited_by_count }
    } catch {}

    # 2. Crossref API
    try {
        $cr = Invoke-RestMethod -Uri "https://api.crossref.org/works/$doi" -Headers @{ "User-Agent" = "GZU-Ge-Group-PaperGraph/1.0 (mailto:xge@gzu.edu.cn)" } -TimeoutSec 8
        if ($null -ne $cr.message.'is-referenced-by-count') { $crCount = [int]$cr.message.'is-referenced-by-count' }
    } catch {}

    # 3. Semantic Scholar API
    try {
        $s2 = Invoke-RestMethod -Uri "https://api.semanticscholar.org/graph/v1/paper/DOI:$doi`?fields=citationCount" -TimeoutSec 8
        if ($null -ne $s2.citationCount) { $s2Count = [int]$s2.citationCount }
    } catch {}

    $best = [Math]::Max($oldCount, [Math]::Max($oaCount, [Math]::Max($crCount, $s2Count)))
    Write-Output "$($file.Name) | old=$oldCount | OpenAlex=$oaCount | Crossref=$crCount | S2=$s2Count -> final=$best"

    if (-not $DryRun) {
        $newRaw = [regex]::Replace($raw, '(?m)^citations:\s*\d+', "citations: $best")
        $newRaw = [regex]::Replace($newRaw, '(?m)^citations_updated:\s*.*$', "citations_updated: $today")
        [System.IO.File]::WriteAllText($file.FullName, $newRaw, $utf8NoBom)
        $updated++
    }
    Start-Sleep -Milliseconds 300
}

if (-not $DryRun -and $updated -gt 0) {
    Write-Output "Updated $updated paper(s). Rebuilding site..."
    & (Join-Path $scriptDir "build_site.ps1")
}
