<#
.SYNOPSIS
    Cross-platform zero-dependency static site data compiler for the GZU Ge Group Paper Knowledge Graph.
    Works on both Windows PowerShell 5.1 and PowerShell 7 (pwsh on GitHub Actions ubuntu-latest).
#>

[CmdletBinding()]
param(
    [string]$RepoUrl = "https://github.com/Xiang-Ge-gzu/GRAPH",
    [string]$Branch = "main",
    [string]$SiteUrl = "https://xiang-ge-gzu.github.io/GRAPH"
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

    $advisorNames = @('葛翔', '杨绿野', '葛老师', '杨老师', 'Xiang Ge', 'Lvye Yang')
    $nonNamePrefix = '^(注意|提示|结论|核心|思路|背景|问题|亮点|总结|参考|备注|实验|方法|机理|优点|缺点|局限|未来|说明|补充|要点|启示|点评|批注)$'

    $lines = $inner -split "`r?`n"
    foreach ($line in $lines) {
        $t = $line.Trim()
        if ($t -eq "") { continue }

        $matched = $false
        $who = ""
        $dateStr = ""
        $content = ""

        # Format 1: Structured - **[角色 · 姓名]**（日期）：内容  (tolerates · ・ 。 . | / - space)
        if ($t -match '^(?:[-\*]\s*)?\*\*\[([^\]]+)\]\*\*(?:[（(]([^）)]+)[）)])?\s*[:：]\s*(.+)$') {
            $who = $matches[1].Trim()
            $dateStr = if ($matches[2]) { $matches[2].Trim() } else { "" }
            $content = $matches[3].Trim()
            $matched = $true
        }
        # Format 2: Ultra-simple natural style: 葛翔：内容 / 杨绿野（2026-12-21）：内容 / - 一作 郭启会：内容
        elseif ($t -match '^(?:[-\*]\s*)?(?:\*\*)?([^:：，,；;！？?!]{1,18}?)(?:\*\*)?(?:[（(]([^）)]+)[）)])?\s*[:：]\s*(.+)$') {
            $candWho = ($matches[1] -replace '[\[\]]', '').Trim()
            $candDate = if ($matches[2]) { $matches[2].Trim() } else { "" }
            $candContent = $matches[3].Trim()
            $isKnownOrRole = ($candWho -match '(葛翔|杨绿野|葛老师|杨老师|导师|一作|共同作者|成员|教授|PI|Xiang Ge|Lvye Yang)')
            $isShortZhName = ($candWho -match '^[\u4e00-\u9fa5]{2,4}$') -and ($candWho -notmatch $nonNamePrefix)
            if ($isKnownOrRole -or $isShortZhName) {
                $who = $candWho
                $dateStr = $candDate
                $content = $candContent
                $matched = $true
            }
        }

        if ($matched) {
            $role = ""
            $author = $who
            if ($who -match '^(.+?)\s*[·・。\.|/\-\s]+\s*(.+)$' -and $who -notmatch '^(Xiang Ge|Lvye Yang)$') {
                $role = $matches[1].Trim()
                $author = $matches[2].Trim()
            }
            $isAdvisor = ($role -match '导师|PI|教授|讲师') -or ($author -in $advisorNames)
            if ([string]::IsNullOrWhiteSpace($role)) {
                $role = if ($isAdvisor) { "导师" } else { "成员" }
            }
            $thoughts += [ordered]@{
                author = $author
                role = $role
                role_type = if ($isAdvisor) { "advisor" } else { "member" }
                date = $dateStr
                text = $content
            }
        } else {
            # Format 3: Pure free-form prose (zero syntax required!)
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

# ==================== SEO + AI Search (GEO) Auto-Generators ====================
function Html-Enc([string]$s) {
    if ([string]::IsNullOrEmpty($s)) { return "" }
    return [System.Net.WebUtility]::HtmlEncode($s)
}

function Strip-Md([string]$s) {
    if ([string]::IsNullOrEmpty($s)) { return "" }
    $r = [regex]::Replace($s, '\*\*(.+?)\*\*', '$1')
    $r = [regex]::Replace($r, '`([^`]+)`', '$1')
    return $r
}

function Format-MdHtml([string]$s) {
    if ([string]::IsNullOrEmpty($s)) { return "" }
    $e = Html-Enc $s
    $e = [regex]::Replace($e, '\*\*(.+?)\*\*', '<strong>$1</strong>')
    $e = [regex]::Replace($e, '`([^`]+)`', '<code>$1</code>')
    return $e
}

function Splice-MarkerBlock([string]$text, [string]$startMarker, [string]$endMarker, [string]$innerContent) {
    $i1 = $text.IndexOf($startMarker)
    $i2 = $text.IndexOf($endMarker)
    if ($i1 -lt 0 -or $i2 -lt 0 -or $i2 -le $i1) { return $text }
    $prefix = $text.Substring(0, $i1 + $startMarker.Length)
    $suffix = $text.Substring($i2)
    return $prefix + "`n" + $innerContent + "`n  " + $suffix
}

$baseSiteUrl = $SiteUrl.TrimEnd('/')
$todayIso = (Get-Date).ToString("yyyy-MM-dd")
$papersSortedDesc = @($papers | Sort-Object @{Expression = { $_.year }; Descending = $true}, @{Expression = { $_.id }; Ascending = $true})
$siteDir = Join-Path $siteRoot "site"

# 1. Build Schema.org JSON-LD (Person: 葛翔 + Organization: 贵州大学 + ItemList of all ScholarlyArticles)
$articleItems = @()
$posIdx = 1
foreach ($p in $papersSortedDesc) {
    $paperDeepUrl = "$baseSiteUrl/?paper=$([System.Uri]::EscapeDataString($p.id))"
    $authorList = @($p.authors -split ',' | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne "" } | ForEach-Object {
        [ordered]@{ "@type" = "Person"; name = $_ }
    })
    $artObj = [ordered]@{
        "@type" = "ListItem"
        position = $posIdx
        item = [ordered]@{
            "@type" = "ScholarlyArticle"
            headline = $p.title
            alternativeHeadline = $p.title_zh
            datePublished = [string]$p.year
            author = $authorList
            isPartOf = [ordered]@{
                "@type" = "Periodical"
                name = $p.journal
            }
            identifier = $(if ($p.doi) { "https://doi.org/$($p.doi)" } else { $paperDeepUrl })
            url = $paperDeepUrl
            sameAs = $p.url
            keywords = (@($p.themes) + @($p.materials) + @($p.methods)) -join ", "
            abstract = Strip-Md $(if ($p.abstract_zh) { $p.abstract_zh } else { $p.one_liner })
        }
    }
    $articleItems += $artObj
    $posIdx++
}

$jsonLdObj = [ordered]@{
    "@context" = "https://schema.org"
    "@graph" = @(
        [ordered]@{
            "@type" = "Person"
            "@id" = "$baseSiteUrl/#xiang-ge"
            name = "葛翔"
            alternateName = @("Xiang Ge", "Ge Xiang", "Prof. Xiang Ge", "贵州大学葛翔")
            jobTitle = "副教授 / 博士 / 硕士生导师"
            affiliation = [ordered]@{
                "@type" = "Organization"
                name = "贵州大学材料与冶金学院"
                alternateName = "College of Materials and Metallurgy, Guizhou University"
                url = "https://mm.gzu.edu.cn/"
            }
            url = "$baseSiteUrl/"
            sameAs = @(
                "https://www.x-mol.com/groups/Ge_Xiang/publications",
                "https://scholar.google.com/citations?user=2LnFS74AAAAJ&hl=en",
                "https://www.researchgate.net/profile/Xiang_Ge",
                "https://orcid.org/0000-0001-7932-5606",
                $RepoUrl
            )
            knowsAbout = @(
                "超级电容器自放电", "共轭构型超级电容器", "废旧锂离子电池绿色回收",
                "柔性储能器件", "水凝胶电解质", "深共熔溶剂 (DES)", "离子热合成",
                "Supercapacitor Self-Discharge", "Conjugated Supercapacitors",
                "Green Recycling of Spent Lithium-Ion Batteries", "Flexible Energy Storage",
                "Hydrogel Electrolytes", "Deep Eutectic Solvents"
            )
        },
        [ordered]@{
            "@type" = "WebSite"
            "@id" = "$baseSiteUrl/#website"
            name = "GRAPH · 贵州大学葛翔课题组论文知识图谱"
            alternateName = "Ge-group Research Archive & Publication Hub"
            url = "$baseSiteUrl/"
            inLanguage = @("zh-CN", "en")
            publisher = [ordered]@{ "@id" = "$baseSiteUrl/#xiang-ge" }
        },
        [ordered]@{
            "@type" = "ItemList"
            name = "贵州大学葛翔课题组已发表论文列表（共 $($papersSortedDesc.Count) 篇）"
            numberOfItems = $papersSortedDesc.Count
            itemListElement = $articleItems
        }
    )
}
$jsonLdStr = ($jsonLdObj | ConvertTo-Json -Depth 12) -replace '</', '<\/'
$jsonLdTag = "  <script type=`"application/ld+json`">`n$jsonLdStr`n  </script>"

# 2. Build clean semantic <noscript> summary for non-JS crawlers on index.html
$nsSb = New-Object System.Text.StringBuilder
[void]$nsSb.AppendLine('  <noscript>')
[void]$nsSb.AppendLine('    <main style="max-width:960px;margin:24px auto;padding:0 18px;font-family:sans-serif;line-height:1.7;color:#0f172a">')
[void]$nsSb.AppendLine("      <h1>贵州大学葛翔课题组论文知识图谱（GRAPH · 共 $($papersSortedDesc.Count) 篇）</h1>")
[void]$nsSb.AppendLine('      <p>贵州大学材料与冶金学院葛翔（Xiang Ge, Guizhou University）课题组官方学术成果档案，涵盖共轭构型与超级电容器自放电调控、废旧锂电池绿色回收与浸出液循环、柔性储能器件与凝胶电解质、离子热与 DES 纳米材料合成四大方向。</p>')
[void]$nsSb.AppendLine('      <p><a href="./papers.html">查看全部 40 篇论文完整静态学术全览页</a> · <a href="./llms.txt">查看 AI/LLM 纯文本知识索引 (llms.txt)</a> · <a href="https://www.x-mol.com/groups/Ge_Xiang/publications">X-MOL 课题组主页</a></p>')
[void]$nsSb.AppendLine('      <ol>')
foreach ($p in $papersSortedDesc) {
    $href = "./index.html?paper=$([System.Uri]::EscapeDataString($p.id))"
    [void]$nsSb.AppendLine("        <li><strong>[$(Html-Enc $p.year)] $(Html-Enc $p.first_author_zh) · $(Html-Enc $p.journal_abbr)</strong> — <a href=`"$href`">$(Html-Enc $p.title)</a>（$(Html-Enc $p.title_zh)）</li>")
}
[void]$nsSb.AppendLine('      </ol>')
[void]$nsSb.AppendLine('    </main>')
[void]$nsSb.AppendLine('  </noscript>')
$noscriptBlock = $nsSb.ToString().TrimEnd()

# 3. Update site/index.html (cache-busting ?v= + JSON-LD + <noscript>)
$indexPath = Join-Path $siteDir "index.html"
if (Test-Path -LiteralPath $indexPath) {
    $ver = (Get-Date).ToString("yyyyMMddHHmmss")
    $idxHtml = [System.IO.File]::ReadAllText($indexPath, [System.Text.Encoding]::UTF8)
    $idxHtml = [regex]::Replace($idxHtml, '(href="\./style\.css)(\?v=[^"]*)?(")', "`$1?v=$ver`$3")
    $idxHtml = [regex]::Replace($idxHtml, '(src="\./data/graph_data\.js)(\?v=[^"]*)?(")', "`$1?v=$ver`$3")
    $idxHtml = [regex]::Replace($idxHtml, '(src="\./app\.js)(\?v=[^"]*)?(")', "`$1?v=$ver`$3")
    $idxHtml = Splice-MarkerBlock $idxHtml "<!-- SEO_JSONLD_START -->" "<!-- SEO_JSONLD_END -->" $jsonLdTag
    $idxHtml = Splice-MarkerBlock $idxHtml "<!-- SEO_NOSCRIPT_START -->" "<!-- SEO_NOSCRIPT_END -->" $noscriptBlock
    [System.IO.File]::WriteAllText($indexPath, $idxHtml, $utf8NoBom)
}

# 4. Generate pure-static zero-JS complete academic catalog: site/papers.html
$catSb = New-Object System.Text.StringBuilder
[void]$catSb.AppendLine('<!DOCTYPE html>')
[void]$catSb.AppendLine('<html lang="zh-CN">')
[void]$catSb.AppendLine('<head>')
[void]$catSb.AppendLine('  <meta charset="UTF-8" />')
[void]$catSb.AppendLine('  <meta name="viewport" content="width=device-width, initial-scale=1.0" />')
[void]$catSb.AppendLine("  <title>贵州大学葛翔课题组全部论文目录与中英文摘要（共 $($papersSortedDesc.Count) 篇）| GRAPH · Xiang Ge, Guizhou University</title>")
[void]$catSb.AppendLine("  <meta name=`"description`" content=`"贵州大学材料与冶金学院葛翔（Xiang Ge）课题组全部 $($papersSortedDesc.Count) 篇学术论文完整静态档案（2013–2026），包含中英文标题、DOI、中英文摘要、实验结论、研究主题分类与媒体报道链接。`" />")
[void]$catSb.AppendLine('  <meta name="keywords" content="贵州大学,葛翔,Xiang Ge,Guizhou University,论文列表,超级电容器自放电,共轭构型,废旧锂电池绿色回收,深共熔溶剂,DES,柔性储能器件,全纤维素水凝胶" />')
[void]$catSb.AppendLine('  <meta name="robots" content="index, follow" />')
[void]$catSb.AppendLine("  <link rel=`"canonical`" href=`"$baseSiteUrl/papers.html`" />")
[void]$catSb.AppendLine("  <script type=`"application/ld+json`">")
[void]$catSb.AppendLine($jsonLdStr)
[void]$catSb.AppendLine('  </script>')
[void]$catSb.AppendLine('  <style>')
[void]$catSb.AppendLine('    body{margin:0;background:#f4f7fb;color:#0f172a;font-family:"PingFang SC","Microsoft YaHei UI",-apple-system,sans-serif;line-height:1.7;}')
[void]$catSb.AppendLine('    .wrap{max-width:980px;margin:0 auto;padding:24px 18px 60px;}')
[void]$catSb.AppendLine('    .hero{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:22px 26px;margin-bottom:20px;box-shadow:0 4px 14px rgba(15,23,42,.05);}')
[void]$catSb.AppendLine('    .hero h1{margin:0 0 8px;font-size:22px;color:#0f172a;}')
[void]$catSb.AppendLine('    .hero p{margin:6px 0;font-size:14px;color:#475569;}')
[void]$catSb.AppendLine('    .nav-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;}')
[void]$catSb.AppendLine('    .btn{display:inline-flex;align-items:center;gap:5px;padding:7px 14px;border-radius:9px;text-decoration:none;font-size:13px;font-weight:700;border:1px solid #cbd5e1;color:#1e293b;background:#fff;}')
[void]$catSb.AppendLine('    .btn-primary{background:#2563eb;border-color:#1d4ed8;color:#fff;}')
[void]$catSb.AppendLine('    .themes-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin-top:14px;}')
[void]$catSb.AppendLine('    .theme-box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;font-size:13px;font-weight:700;color:#1e293b;}')
[void]$catSb.AppendLine('    .paper{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:18px 22px;margin-bottom:14px;box-shadow:0 2px 8px rgba(15,23,42,.04);}')
[void]$catSb.AppendLine('    .p-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12px;margin-bottom:6px;}')
[void]$catSb.AppendLine('    .pill{display:inline-block;padding:2px 8px;border-radius:99px;font-weight:700;background:#f1f5f9;color:#334155;}')
[void]$catSb.AppendLine('    .pill-fire{background:#fff1f2;color:#be123c;} .pill-ug{background:#f5f3ff;color:#6d28d9;} .pill-wc{background:#f0fdf4;color:#15803d;} .pill-th{background:#eff6ff;color:#1d4ed8;} .pill-gold{background:#fffbeb;color:#92400e;}')
[void]$catSb.AppendLine('    .paper h2{margin:4px 0;font-size:16.5px;color:#0f172a;line-height:1.4;}')
[void]$catSb.AppendLine('    .en-title{margin:0 0 6px;font-family:Georgia,"Times New Roman",serif;font-size:14.5px;color:#334155;font-weight:600;}')
[void]$catSb.AppendLine('    .cite{font-family:Georgia,"Times New Roman",serif;font-size:13.5px;color:#475569;margin-bottom:8px;}')
[void]$catSb.AppendLine('    .one{background:#f8fafc;border-left:3px solid #2563eb;padding:7px 11px;border-radius:0 8px 8px 0;font-size:13.5px;margin:8px 0;}')
[void]$catSb.AppendLine('    .thoughts{background:#fffbeb;border-left:3px solid #f59e0b;padding:8px 12px;border-radius:0 8px 8px 0;font-size:13.5px;margin:8px 0;color:#78350f;}')
[void]$catSb.AppendLine('    .abs{font-size:13.5px;color:#334155;margin:8px 0;}')
[void]$catSb.AppendLine('    .abs-en{font-family:Georgia,"Times New Roman",serif;font-size:12.5px;color:#64748b;margin:6px 0;}')
[void]$catSb.AppendLine('    .p-links{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;font-size:12.5px;}')
[void]$catSb.AppendLine('    .p-links a{color:#1d4ed8;text-decoration:none;font-weight:700;} .p-links a:hover{text-decoration:underline;}')
[void]$catSb.AppendLine('    .paper,.cite,.abs,.abs-en,.one,.thoughts{overflow-wrap:anywhere;word-break:break-word;}')
[void]$catSb.AppendLine('    @media (max-width:600px){.wrap{padding:12px 10px 40px;}.hero{padding:15px 14px;border-radius:12px;}.hero h1{font-size:18px;line-height:1.35;}.btn{padding:6px 10px;font-size:12px;}.paper{padding:14px 13px;}.paper h2{font-size:15.5px;}.en-title{font-size:13.5px;}.cite,.one,.thoughts,.abs{font-size:13px;}}')
[void]$catSb.AppendLine('  </style>')
[void]$catSb.AppendLine('</head>')
[void]$catSb.AppendLine('<body>')
[void]$catSb.AppendLine('  <div class="wrap">')
[void]$catSb.AppendLine('    <header class="hero">')
[void]$catSb.AppendLine("      <h1>贵州大学葛翔课题组 · 学术论文全览档案（共 $($papersSortedDesc.Count) 篇，2013–2026）</h1>")
[void]$catSb.AppendLine('      <p><strong>课题组负责人</strong>：葛翔（Xiang Ge），贵州大学材料与冶金学院副教授、博士、硕士生导师（College of Materials and Metallurgy, Guizhou University）。本页为 <strong>GRAPH（Ge-group Research Archive &amp; Publication Hub）</strong> 的纯静态全文索引版，便于学术检索、打印及 AI 知识抓取。</p>')
[void]$catSb.AppendLine('      <div class="nav-row">')
[void]$catSb.AppendLine('        <a class="btn btn-primary" href="./index.html">🎯 返回交互式论文关系图谱 (GRAPH)</a>')
[void]$catSb.AppendLine('        <a class="btn" href="./llms.txt">🤖 AI/LLM 知识索引 (llms.txt)</a>')
[void]$catSb.AppendLine('        <a class="btn" href="https://www.x-mol.com/groups/Ge_Xiang/publications" target="_blank" rel="noopener">X-MOL 主页</a>')
[void]$catSb.AppendLine('        <a class="btn" href="https://scholar.google.com/citations?user=2LnFS74AAAAJ&amp;hl=en" target="_blank" rel="noopener">Google Scholar</a>')
[void]$catSb.AppendLine('        <a class="btn" href="https://orcid.org/0000-0001-7932-5606" target="_blank" rel="noopener">ORCID</a>')
[void]$catSb.AppendLine("        <a class=`"btn`" href=`"$(Html-Enc $RepoUrl)`" target=`"_blank`" rel=`"noopener`">GitHub 仓库</a>")
[void]$catSb.AppendLine('      </div>')
[void]$catSb.AppendLine('      <div class="themes-grid">')
foreach ($th in $themesDef) {
    $tc = @($papersSortedDesc | Where-Object { $_.themes -contains $th.id }).Count
    [void]$catSb.AppendLine("        <div class=`"theme-box`" style=`"border-left:4px solid $($th.color)`">$(Html-Enc $th.id)（$tc 篇）</div>")
}
[void]$catSb.AppendLine('      </div>')
[void]$catSb.AppendLine('    </header>')
[void]$catSb.AppendLine('    <main>')

$numIdx = $papersSortedDesc.Count
foreach ($p in $papersSortedDesc) {
    $deepUrl = "./index.html?paper=$([System.Uri]::EscapeDataString($p.id))"
    $authorsHtml = [regex]::Replace((Html-Enc $p.authors), '(X\.\s*Ge\*?|Ge,\s*X\.\*?)', '<strong><u>$1</u></strong>')
    [void]$catSb.AppendLine("      <article class=`"paper`" id=`"$(Html-Enc $p.id)`">")
    [void]$catSb.AppendLine('        <div class="p-meta">')
    [void]$catSb.AppendLine("          <span class=`"pill`">[$numIdx] $(Html-Enc $p.year) · $(Html-Enc $p.journal_abbr)</span>")
    [void]$catSb.AppendLine("          <span class=`"pill`">一作：$(Html-Enc $p.first_author_zh)</span>")
    if ($p.has_author_thoughts) { [void]$catSb.AppendLine('          <span class="pill pill-gold">✍️ 课题组亲笔点评</span>') }
    if ($p.undergrad_first) { [void]$catSb.AppendLine('          <span class="pill pill-ug">🎓 本科生一作</span>') }
    if ($p.cited_50_plus) { [void]$catSb.AppendLine("          <span class=`"pill pill-fire`">🔥 被引 $($p.citations)+</span>") }
    elseif ($p.citations -gt 0) { [void]$catSb.AppendLine("          <span class=`"pill`">📈 引用 $($p.citations)</span>") }
    if ($p.has_wechat) { [void]$catSb.AppendLine("          <span class=`"pill pill-wc`">📰 媒体报道 ×$($p.wechat_links.Count)</span>") }
    foreach ($th in $p.themes) { [void]$catSb.AppendLine("          <span class=`"pill pill-th`">$(Html-Enc $th)</span>") }
    [void]$catSb.AppendLine('        </div>')
    [void]$catSb.AppendLine("        <h2>$(Html-Enc $p.title_zh)</h2>")
    [void]$catSb.AppendLine("        <p class=`"en-title`">$(Html-Enc $p.title)</p>")
    [void]$catSb.AppendLine("        <div class=`"cite`">$authorsHtml, <strong><em>$(Html-Enc $p.journal_abbr)</em></strong>, $(Html-Enc $p.year), $(Html-Enc $p.volume_pages). DOI: $(Html-Enc $p.doi)</div>")
    if ($p.has_author_thoughts) {
        [void]$catSb.AppendLine('        <div class="thoughts"><strong>✍️ 课题组亲笔思考：</strong>')
        foreach ($t in $p.author_thoughts) {
            $dateSuffix = if (-not [string]::IsNullOrWhiteSpace($t.date)) { "（$(Html-Enc $t.date)）" } else { "" }
            [void]$catSb.AppendLine("          <div><strong>$(Html-Enc $t.role) · $(Html-Enc $t.author)</strong>${dateSuffix}：$(Format-MdHtml $t.text)</div>")
        }
        [void]$catSb.AppendLine('        </div>')
    }
    if ($p.one_liner) { [void]$catSb.AppendLine("        <div class=`"one`"><strong>📌 核心贡献：</strong>$(Format-MdHtml $p.one_liner)</div>") }
    if ($p.abstract_zh) { [void]$catSb.AppendLine("        <p class=`"abs`"><strong>中文摘要：</strong>$(Format-MdHtml $p.abstract_zh)</p>") }
    if ($p.abstract_en) { [void]$catSb.AppendLine("        <p class=`"abs-en`"><strong>Abstract:</strong> $(Format-MdHtml $p.abstract_en)</p>") }
    [void]$catSb.AppendLine('        <div class="p-links">')
    [void]$catSb.AppendLine("          <a href=`"$deepUrl`">🎯 在交互图谱中定位此论文 ↗</a>")
    if ($p.url) { [void]$catSb.AppendLine("          <a href=`"$(Html-Enc $p.url)`" target=`"_blank`" rel=`"noopener`">🔗 原文 DOI ↗</a>") }
    foreach ($wl in $p.wechat_links) {
        [void]$catSb.AppendLine("          <a href=`"$(Html-Enc $wl.url)`" target=`"_blank`" rel=`"noopener`">📰 $(Html-Enc $wl.title) ↗</a>")
    }
    [void]$catSb.AppendLine('        </div>')
    [void]$catSb.AppendLine('      </article>')
    $numIdx--
}
[void]$catSb.AppendLine('    </main>')
[void]$catSb.AppendLine("    <footer style=`"margin-top:26px;padding:16px 20px;text-align:center;font-size:12.5px;color:#64748b;border-top:1px solid #e2e8f0`">© 2026 贵州大学材料与冶金学院 · 葛翔课题组（Prof. Xiang Ge's Group, Guizhou University） · 本项目采用 <a href=`"$(Html-Enc $RepoUrl)/blob/main/LICENSE`" target=`"_blank`" rel=`"noopener`" style=`"color:#1d4ed8;font-weight:700;text-decoration:none`">CC BY-NC-SA 4.0 非商业学术许可（严禁商用）</a></footer>")
[void]$catSb.AppendLine('  </div>')
[void]$catSb.AppendLine('</body>')
[void]$catSb.AppendLine('</html>')
[System.IO.File]::WriteAllText((Join-Path $siteDir "papers.html"), $catSb.ToString(), $utf8NoBom)

# 5. Generate site/llms.txt (AI / LLM-native structured Markdown archive)
$llmSb = New-Object System.Text.StringBuilder
[void]$llmSb.AppendLine("# 贵州大学葛翔课题组 — GRAPH (Ge-group Research Archive & Publication Hub)")
[void]$llmSb.AppendLine("")
[void]$llmSb.AppendLine("> 贵州大学材料与冶金学院葛翔（Xiang Ge, College of Materials and Metallurgy, Guizhou University）课题组官方论文知识图谱与学术档案库。完整收录 2013–2026 年共 $($papersSortedDesc.Count) 篇代表性学术论文。")
[void]$llmSb.AppendLine("")
[void]$llmSb.AppendLine("## 官方入口 / Official Links")
[void]$llmSb.AppendLine("- 交互式论文知识图谱 (Interactive Knowledge Graph): $baseSiteUrl/")
[void]$llmSb.AppendLine("- 纯静态完整论文目录 (Static Full Catalog): $baseSiteUrl/papers.html")
[void]$llmSb.AppendLine("- X-MOL 课题组主页: https://www.x-mol.com/groups/Ge_Xiang/publications")
[void]$llmSb.AppendLine("- Google Scholar: https://scholar.google.com/citations?user=2LnFS74AAAAJ&hl=en")
[void]$llmSb.AppendLine("- ORCID: https://orcid.org/0000-0001-7932-5606")
[void]$llmSb.AppendLine("- ResearchGate: https://www.researchgate.net/profile/Xiang_Ge")
[void]$llmSb.AppendLine("- GitHub Repository: $RepoUrl")
[void]$llmSb.AppendLine("- License: CC BY-NC-SA 4.0 (Non-Commercial Academic Use Only / 严禁商用 — $RepoUrl/blob/main/LICENSE)")
[void]$llmSb.AppendLine("")
[void]$llmSb.AppendLine("## 四大核心研究方向 / Core Research Themes")
foreach ($th in $themesDef) {
    $tc = @($papersSortedDesc | Where-Object { $_.themes -contains $th.id }).Count
    [void]$llmSb.AppendLine("- **$($th.id)**（涉及 $tc 篇论文）")
}
[void]$llmSb.AppendLine("")
[void]$llmSb.AppendLine("## 全部 $($papersSortedDesc.Count) 篇学术论文 / Complete Publications List ($todayIso)")
[void]$llmSb.AppendLine("")
$i = $papersSortedDesc.Count
foreach ($p in $papersSortedDesc) {
    $deepUrl = "$baseSiteUrl/?paper=$([System.Uri]::EscapeDataString($p.id))"
    $flags = @()
    if ($p.undergrad_first) { $flags += "本科生一作" }
    if ($p.cited_50_plus) { $flags += "被引 $($p.citations)+" } elseif ($p.citations -gt 0) { $flags += "引用 $($p.citations)" }
    if ($p.has_wechat) { $flags += "媒体报道×$($p.wechat_links.Count)" }
    $flagStr = if ($flags.Count -gt 0) { " [" + ($flags -join " | ") + "]" } else { "" }
    [void]$llmSb.AppendLine("### [$i] ($($p.year)) $($p.title_zh)$flagStr")
    [void]$llmSb.AppendLine("- **English Title**: $($p.title)")
    [void]$llmSb.AppendLine("- **Authors**: $($p.authors) (First Author: $($p.first_author_zh))")
    [void]$llmSb.AppendLine("- **Journal**: $($p.journal) (*$($p.journal_abbr)*), $($p.year), $($p.volume_pages) | **DOI**: $($p.doi)")
    [void]$llmSb.AppendLine("- **Themes**: $($p.themes -join '; ')")
    [void]$llmSb.AppendLine("- **Graph Link**: $deepUrl")
    if ($p.one_liner) { [void]$llmSb.AppendLine("- **Core Contribution**: $($p.one_liner)") }
    if ($p.has_author_thoughts) {
        foreach ($t in $p.author_thoughts) {
            [void]$llmSb.AppendLine("- **Group Insight ($($t.role) · $($t.author))**: $($t.text)")
        }
    }
    if ($p.has_wechat) {
        $mStr = ($p.wechat_links | ForEach-Object { "[$($_.title)]($($_.url))" }) -join " ; "
        [void]$llmSb.AppendLine("- **Media Coverage**: $mStr")
    }
    [void]$llmSb.AppendLine("")
    $i--
}
[System.IO.File]::WriteAllText((Join-Path $siteDir "llms.txt"), $llmSb.ToString(), $utf8NoBom)

# 6. Generate site/robots.txt and site/sitemap.xml
$robotsTxt = @"
User-agent: *
Allow: /

Sitemap: $baseSiteUrl/sitemap.xml
"@
[System.IO.File]::WriteAllText((Join-Path $siteDir "robots.txt"), $robotsTxt, $utf8NoBom)

$smSb = New-Object System.Text.StringBuilder
[void]$smSb.AppendLine('<?xml version="1.0" encoding="UTF-8"?>')
[void]$smSb.AppendLine('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
[void]$smSb.AppendLine("  <url><loc>$baseSiteUrl/</loc><lastmod>$todayIso</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>")
[void]$smSb.AppendLine("  <url><loc>$baseSiteUrl/papers.html</loc><lastmod>$todayIso</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>")
[void]$smSb.AppendLine("  <url><loc>$baseSiteUrl/llms.txt</loc><lastmod>$todayIso</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>")
foreach ($p in $papersSortedDesc) {
    $loc = "$baseSiteUrl/?paper=$([System.Uri]::EscapeDataString($p.id))"
    [void]$smSb.AppendLine("  <url><loc>$(Html-Enc $loc)</loc><lastmod>$todayIso</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>")
}
[void]$smSb.AppendLine('</urlset>')
[System.IO.File]::WriteAllText((Join-Path $siteDir "sitemap.xml"), $smSb.ToString(), $utf8NoBom)

Write-Output "Built paper graph + SEO/GEO assets (index.html JSON-LD, papers.html, llms.txt, sitemap.xml, robots.txt) successfully!"
Write-Output "  Papers: $($stats.total) (Cross-domain: $($stats.cross_domain_count), Undergrad: $($stats.undergrad_count), Cited50+: $($stats.cited_50_count), WeChat: $($stats.wechat_count), Thoughts: $($stats.thoughts_count))"
Write-Output "  Edges:  $($edges.Count)"
Write-Output "  Output: $jsPath"
