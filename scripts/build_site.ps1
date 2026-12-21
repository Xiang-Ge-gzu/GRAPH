<#
.SYNOPSIS
    Cross-platform zero-dependency static site data compiler for the GZU Ge Group Paper Knowledge Graph.
    Works on both Windows PowerShell 5.1 and PowerShell 7 (pwsh on GitHub Actions ubuntu-latest).
#>

[CmdletBinding()]
param(
    [string]$RepoUrl = "https://github.com/Xiang-Ge-gzu/GRAPH",
    [string]$Branch = "main"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

try {
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
    $OutputEncoding = [System.Text.Encoding]::UTF8
} catch {}

$scriptDir = $PSScriptRoot
$siteRoot = Split-Path -Parent $scriptDir
$papersDir = Join-Path $siteRoot (Join-Path "content" "papers")
$outputDataDir = Join-Path $siteRoot (Join-Path "site" "data")

if (-not (Test-Path -LiteralPath $papersDir)) {
    throw "Papers directory not found: $papersDir"
}
if (-not (Test-Path -LiteralPath $outputDataDir)) {
    New-Item -ItemType Directory -Path $outputDataDir -Force | Out-Null
}

function Strip-ObsidianComments {
    param([string]$Text)
    if ([string]::IsNullOrEmpty($Text)) { return "" }
    # Remove %% ... %% private Obsidian blocks (multi-line supported)
    return [regex]::Replace($Text, '%%[\s\S]*?%%', '')
}

function Parse-YamlFrontmatter {
    param([string]$YamlText)
    $result = [ordered]@{
        id = ""
        title = ""
        title_zh = ""
        year = 0
        journal = ""
        journal_abbr = ""
        volume_pages = ""
        doi = ""
        url = ""
        category = ""
        first_author_zh = ""
        authors = ""
        themes = @()
        materials = @()
        methods = @()
        undergrad_first = $false
        citations = 0
        citations_updated = ""
        wechat_links = @()
        extra_badges = @()
        relations = @()
    }

    $lines = $YamlText -split "`r?`n"
    $currentKey = ""
    $currentObj = $null

    foreach ($rawLine in $lines) {
        $trimmed = $rawLine.Trim()
        if ($trimmed -eq "" -or $trimmed.StartsWith("#")) { continue }

        # Top-level key: value or key:
        if ($rawLine -match '^([a-zA-Z0-9_]+)\s*:\s*(.*)$') {
            $key = $matches[1]
            $val = $matches[2].Trim()
            $currentKey = $key
            $currentObj = $null

            if ($val -eq "[]") {
                $result[$key] = @()
            } elseif ($val -ne "") {
                # Strip surrounding quotes if present
                if (($val.StartsWith('"') -and $val.EndsWith('"')) -or ($val.StartsWith("'") -and $val.EndsWith("'"))) {
                    $val = $val.Substring(1, $val.Length - 2)
                }
                if ($key -eq "year" -or $key -eq "citations") {
                    $num = 0
                    if ([int]::TryParse($val, [ref]$num)) { $result[$key] = $num }
                } elseif ($key -eq "undergrad_first") {
                    $result[$key] = ($val.ToLower() -eq "true")
                } else {
                    $result[$key] = $val
                }
            }
            continue
        }

        # List item under currentKey
        if ($rawLine -match '^\s*-\s+(.*)$') {
            $itemText = $matches[1].Trim()
            if ($currentKey -in @("themes", "materials", "methods", "extra_badges")) {
                if (($itemText.StartsWith('"') -and $itemText.EndsWith('"')) -or ($itemText.StartsWith("'") -and $itemText.EndsWith("'"))) {
                    $itemText = $itemText.Substring(1, $itemText.Length - 2)
                }
                $result[$currentKey] += $itemText
            } elseif ($currentKey -in @("relations", "wechat_links")) {
                $currentObj = [ordered]@{}
                if ($itemText -match '^([a-zA-Z0-9_]+)\s*:\s*(.*)$') {
                    $k = $matches[1]
                    $v = $matches[2].Trim()
                    if (($v.StartsWith('"') -and $v.EndsWith('"')) -or ($v.StartsWith("'") -and $v.EndsWith("'"))) {
                        $v = $v.Substring(1, $v.Length - 2)
                    }
                    $currentObj[$k] = $v
                }
                $result[$currentKey] += $currentObj
            }
            continue
        }

        # Nested property inside object list item
        if ($null -ne $currentObj -and $rawLine -match '^\s{4,}([a-zA-Z0-9_]+)\s*:\s*(.*)$') {
            $k = $matches[1]
            $v = $matches[2].Trim()
            if (($v.StartsWith('"') -and $v.EndsWith('"')) -or ($v.StartsWith("'") -and $v.EndsWith("'"))) {
                $v = $v.Substring(1, $v.Length - 2)
            }
            $currentObj[$k] = $v
        }
    }

    return $result
}

function Parse-AuthorThoughts {
    param([string]$BodyText)
    $thoughts = @()
    $m = [regex]::Match($BodyText, '<!--\s*AUTHOR_THOUGHTS_START\s*-->([\s\S]*?)<!--\s*AUTHOR_THOUGHTS_END\s*-->')
    if (-not $m.Success) { return $thoughts }

    $inner = $m.Groups[1].Value
    # Remove HTML comment template blocks inside the thoughts region
    $inner = [regex]::Replace($inner, '<!--[\s\S]*?-->', '')
    $inner = Strip-ObsidianComments $inner

    $lines = $inner -split "`r?`n"
    foreach ($line in $lines) {
        $t = $line.Trim()
        if ($t -eq "") { continue }
        # Pattern: - **[角色 · 姓名]**（日期）：内容  or  - **[角色 · 姓名]**：内容
        if ($t -match '^[-\*]\s*\*\*\[([^\]]+)\]\*\*(?:[（(]([^）)]+)[）)])?\s*[:：]\s*(.+)$') {
            $who = $matches[1].Trim()
            $dateStr = if ($matches[2]) { $matches[2].Trim() } else { "" }
            $content = $matches[3].Trim()
            $role = "课题组成员"
            $author = $who
            if ($who -match '^(.+?)\s*[·・|/]\s*(.+)$') {
                $role = $matches[1].Trim()
                $author = $matches[2].Trim()
            }
            $isAdvisor = ($role -match '导师|PI|教授|讲师') -or ($author -in @('葛翔', '杨绿野'))
            $thoughts += [ordered]@{
                author = $author
                role = $role
                role_type = if ($isAdvisor) { "advisor" } else { "member" }
                date = $dateStr
                text = $content
            }
        } else {
            # Fallback for free-form handwritten thought
            $cleanLine = ($t -replace '^[-\*]\s*', '').Trim()
            if ($cleanLine -ne "") {
                $thoughts += [ordered]@{
                    author = "课题组"
                    role = "亲笔思考"
                    role_type = "advisor"
                    date = ""
                    text = $cleanLine
                }
            }
        }
    }
    return $thoughts
}

function Parse-SectionsAndDetails {
    param([string]$BodyText)
    # Strip private %% comments and HTML comments first
    $clean = Strip-ObsidianComments $BodyText
    $clean = [regex]::Replace($clean, '<!--[\s\S]*?-->', '')

    $sections = [ordered]@{
        one_liner = ""
        abstract_en = ""
        abstract_zh = ""
        methods_conclusions = ""
        relations_text = ""
    }
    $details = @()

    # Extract Obsidian foldable callouts: > [!type]- Title
    $calloutMatches = [regex]::Matches($clean, '(?m)^>\s*\[!([a-zA-Z0-9_-]+)\][-+]?\s*(.+?)\r?\n((?:^>.*(?:\r?\n|$))+)')
    foreach ($cm in $calloutMatches) {
        $kind = $cm.Groups[1].Value.Trim().ToLower()
        $ctitle = $cm.Groups[2].Value.Trim()
        $rawBody = $cm.Groups[3].Value
        $bodyLines = ($rawBody -split "`r?`n") | ForEach-Object { $_ -replace '^>\s?', '' }
        $cbody = ($bodyLines -join "`n").Trim()
        $details += [ordered]@{
            kind = $kind
            title = $ctitle
            body = $cbody
        }
    }

    # Remove callouts before slicing ## sections
    $noCallouts = [regex]::Replace($clean, '(?m)^>\s*\[![^\r\n]+\r?\n(?:^>.*(?:\r?\n|$))+', '')
    $parts = [regex]::Split($noCallouts, '(?m)^##\s+')
    foreach ($part in $parts) {
        $p = $part.Trim()
        if ($p -eq "") { continue }
        $nlIdx = $p.IndexOf("`n")
        if ($nlIdx -lt 0) { continue }
        $heading = $p.Substring(0, $nlIdx).Trim()
        $content = $p.Substring($nlIdx + 1).Trim()

        if ($heading -match '一句话核心贡献') {
            $sections.one_liner = $content
        } elseif ($heading -match '英文摘要|Abstract') {
            $sections.abstract_en = $content
        } elseif ($heading -match '中文摘要') {
            $sections.abstract_zh = $content
        } elseif ($heading -match '核心实验方法|主要结论') {
            $sections.methods_conclusions = $content
        } elseif ($heading -match '与其他研究的关系') {
            $sections.relations_text = $content
        }
    }

    return @{
        sections = $sections
        details = $details
    }
}

function Split-HierarchyList {
    param([array]$Items)
    $out = @()
    foreach ($item in $Items) {
        $s = [string]$item
        if ([string]::IsNullOrWhiteSpace($s)) { continue }
        if ($s -match '^(.+?)\s*>\s*(.+)$') {
            $out += [ordered]@{
                major = $matches[1].Trim()
                sub = $matches[2].Trim()
                raw = $s.Trim()
            }
        } else {
            $out += [ordered]@{
                major = $s.Trim()
                sub = $s.Trim()
                raw = $s.Trim()
            }
        }
    }
    return $out
}

$mdFiles = Get-ChildItem -LiteralPath $papersDir -Filter "*.md" -File | Sort-Object Name -Descending
$papers = @()
$idSet = @{}

foreach ($file in $mdFiles) {
    $raw = [System.IO.File]::ReadAllText($file.FullName, [System.Text.Encoding]::UTF8)
    $fmMatch = [regex]::Match($raw, '(?s)^---\r?\n(.*?)\r?\n---\r?\n(.*)$')
    if (-not $fmMatch.Success) {
        Write-Warning "Skipping file without valid YAML frontmatter: $($file.Name)"
        continue
    }

    $meta = Parse-YamlFrontmatter $fmMatch.Groups[1].Value
    $bodyRaw = $fmMatch.Groups[2].Value

    if ([string]::IsNullOrWhiteSpace($meta.id)) {
        $meta.id = [System.IO.Path]::GetFileNameWithoutExtension($file.Name)
    }

    $thoughts = @(Parse-AuthorThoughts $bodyRaw)
    $parsed = Parse-SectionsAndDetails $bodyRaw

    $relFilePath = "content/papers/$($file.Name)"
    $encodedFileName = [System.Uri]::EscapeDataString($file.Name)
    $githubEditUrl = "$RepoUrl/edit/$Branch/content/papers/$encodedFileName"
    $issueTitle = [System.Uri]::EscapeDataString("[论文批注] $($meta.year) $($meta.first_author_zh) - $($meta.journal_abbr)")
    $githubIssueUrl = "$RepoUrl/issues/new?template=paper_annotation.yml&title=$issueTitle"

    $paperObj = [ordered]@{
        id = $meta.id
        file_name = $file.Name
        source_file = $relFilePath
        github_edit_url = $githubEditUrl
        github_issue_url = $githubIssueUrl
        title = $meta.title
        title_zh = $meta.title_zh
        year = $meta.year
        journal = $meta.journal
        journal_abbr = $meta.journal_abbr
        volume_pages = $meta.volume_pages
        doi = $meta.doi
        url = $meta.url
        category = $meta.category
        first_author_zh = $meta.first_author_zh
        authors = $meta.authors
        themes = @($meta.themes)
        materials = @($meta.materials)
        methods = @($meta.methods)
        materials_tree = @(Split-HierarchyList @($meta.materials))
        methods_tree = @(Split-HierarchyList @($meta.methods))
        undergrad_first = [bool]$meta.undergrad_first
        citations = [int]$meta.citations
        citations_updated = $meta.citations_updated
        cited_50_plus = ([int]$meta.citations -ge 50)
        wechat_links = @($meta.wechat_links)
        has_wechat = (@($meta.wechat_links).Count -gt 0)
        extra_badges = @($meta.extra_badges)
        author_thoughts = @($thoughts)
        has_author_thoughts = (@($thoughts).Count -gt 0)
        relations = @($meta.relations)
        one_liner = $parsed.sections.one_liner
        abstract_en = $parsed.sections.abstract_en
        abstract_zh = $parsed.sections.abstract_zh
        methods_conclusions = $parsed.sections.methods_conclusions
        details = @($parsed.details)
    }

    $papers += $paperObj
    $idSet[$meta.id] = $true
}

# Build deduplicated chronologically-directed edges (ALWAYS older paper -> newer paper)
$paperById = @{}
foreach ($p in $papers) { $paperById[$p.id] = $p }

$edges = @()
$edgeKeys = @{}
# Iterate oldest papers first so forward-evolution labels ("理论奠基", "后续深化", "平台拓展") take priority!
$papersChrono = $papers | Sort-Object @{Expression = { $_.year }; Ascending = $true}, @{Expression = { $_.id }; Ascending = $true}

foreach ($p in $papersChrono) {
    foreach ($rel in $p.relations) {
        if (-not $rel.target -or -not $idSet.ContainsKey($rel.target)) { continue }
        $other = $paperById[$rel.target]
        $pair = @($p.id, $rel.target) | Sort-Object
        $dedupKey = "$($pair[0])|$($pair[1])"
        if (-not $edgeKeys.ContainsKey($dedupKey)) {
            $edgeKeys[$dedupKey] = $true
            # Guarantee source is older (or earlier id if same year) and target is newer
            $srcId = $p.id
            $tgtId = $rel.target
            if ($p.year -gt $other.year) {
                $srcId = $rel.target
                $tgtId = $p.id
            }
            $edges += [ordered]@{
                source = $srcId
                target = $tgtId
                type = $rel.type
                note = $rel.note
            }
        }
    }
}

$themesDef = @(
    [ordered]@{ id = "共轭构型与超级电容器自放电调控"; short = "共轭超电与自放电"; color = "#2563eb"; fill = "rgba(37, 99, 235, 0.08)"; stroke = "rgba(37, 99, 235, 0.35)" },
    [ordered]@{ id = "柔性储能器件与凝胶电解质"; short = "柔性器件与凝胶电解质"; color = "#0d9488"; fill = "rgba(13, 148, 136, 0.08)"; stroke = "rgba(13, 148, 136, 0.35)" },
    [ordered]@{ id = "废旧锂电池绿色回收与浸出液循环"; short = "锂电绿色回收与复用"; color = "#16a34a"; fill = "rgba(22, 163, 74, 0.08)"; stroke = "rgba(22, 163, 74, 0.35)" },
    [ordered]@{ id = "离子热与DES纳米材料合成"; short = "离子热与DES材料合成"; color = "#d97706"; fill = "rgba(217, 119, 6, 0.08)"; stroke = "rgba(217, 119, 6, 0.35)" }
)

$stats = [ordered]@{
    total = $papers.Count
    undergrad_count = @($papers | Where-Object { $_.undergrad_first }).Count
    wechat_count = @($papers | Where-Object { $_.has_wechat }).Count
    cited_50_count = @($papers | Where-Object { $_.cited_50_plus }).Count
    thoughts_count = @($papers | Where-Object { $_.has_author_thoughts }).Count
    cross_domain_count = @($papers | Where-Object { $_.themes.Count -ge 2 }).Count
}

$payload = [ordered]@{
    generated_at = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
    repo_url = $RepoUrl
    group_name = "贵州大学 · 葛翔课题组"
    xmol_url = "https://www.x-mol.com/groups/Ge_Xiang/publications"
    scholar_url = "https://scholar.google.com/citations?user=2LnFS74AAAAJ&hl=en"
    researchgate_url = "https://www.researchgate.net/profile/Xiang_Ge"
    orcid_url = "https://orcid.org/0000-0001-7932-5606"
    themes = $themesDef
    stats = $stats
    papers = $papers
    edges = $edges
}

$json = $payload | ConvertTo-Json -Depth 10
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

$jsonPath = Join-Path $outputDataDir "graph_data.json"
$jsPath = Join-Path $outputDataDir "graph_data.js"

[System.IO.File]::WriteAllText($jsonPath, $json, $utf8NoBom)
[System.IO.File]::WriteAllText($jsPath, "window.PAPER_GRAPH_DATA = $json;`n", $utf8NoBom)

Write-Output "Built paper graph successfully!"
Write-Output "  Papers: $($stats.total) (Cross-domain: $($stats.cross_domain_count), Undergrad: $($stats.undergrad_count), Cited50+: $($stats.cited_50_count), WeChat: $($stats.wechat_count), Thoughts: $($stats.thoughts_count))"
Write-Output "  Edges:  $($edges.Count)"
Write-Output "  Output: $jsPath"
