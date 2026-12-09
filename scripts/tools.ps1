<#
.SYNOPSIS
    zishiku 工程结构与审查工具：tree / verify / review。
.DESCRIPTION
    全部逻辑集中在本文件，scripts\*.bat 只做薄封装，避免每次重复写命令。
    仅使用 Windows PowerShell 5.1 可用语法。
.PARAMETER Command
    tree   生成 docs\STRUCTURE.md（与磁盘一致，禁止手改）
    verify 按 docs\REVIEW-STANDARD.md 的规则做结构体检，红黄绿三档
    review 轻审：对比上次快照，列出新增/修改/删除，并追加一条 REVIEW-LOG
.EXAMPLE
    scripts\tree.bat
    scripts\verify.bat
    scripts\review.bat
#>
param(
    [Parameter(Position = 0)]
    [ValidateSet('tree', 'verify', 'review')]
    [string]$Command = 'verify'
)

$ErrorActionPreference = 'Continue'
$script:Root = Split-Path -Parent $PSScriptRoot
$script:IgnoreDirs = @('node_modules', '.git', 'dist', 'build', '.venv', '__pycache__', '.cache', 'tmp', '.next', 'coverage')
$script:StateFile = Join-Path $PSScriptRoot '.cache\review-state.json'
$script:LogFile = Join-Path $script:Root 'docs\reviews\REVIEW-LOG.md'
$script:TreeSelf = Join-Path $script:Root 'docs\STRUCTURE.md'

# 顶层目录职责表：既是 tree 的注释，也是 verify 的判定依据
$script:LayerMap = @{
    'src'       = @('数据/领域/UI/装配 四层源码', '把业务规则塞进 UI 或路由')
    'scripts'   = @('dev/build/test/tree/verify/review 等可复用命令', '一次性的临时命令、下载残留')
    'tests'     = @('与 src 镜像的测试，纯逻辑必须能在命令行跑', '把测试散落到 src 里')
    'docs'      = @('architecture/business/api/db 四件套 + reviews', '放代码片段文件、放临时草稿')
    'public'    = @('可交付静态资源（无版权争议）', '原始站点的版权图片')
    'reference' = @('逆向证据，只读，不进交付包', '被 src/public 引用、被直接拷进交付物')
}

function Get-RelativePath([string]$FullName) {
    return $FullName.Substring($script:Root.Length).TrimStart('\')
}

function Get-ProjectFiles {
    Get-ChildItem -LiteralPath $script:Root -Recurse -File -Force -ErrorAction SilentlyContinue |
    Where-Object {
        $rel = Get-RelativePath $_.FullName
        $parts = $rel.Split('\')
        $skip = $false
        foreach ($p in $parts) {
            if ($script:IgnoreDirs -contains $p) { $skip = $true; break }
        }
        if ($rel -like 'scripts\.cache\*') { $skip = $true }
        -not $skip
    }
}

function Get-StructureFingerprint {
    $paths = @(Get-ProjectFiles | ForEach-Object { Get-RelativePath $_.FullName } | Where-Object { $_ -ne 'docs\STRUCTURE.md' } | Sort-Object -Unique)
    $text = ($paths -join "`n")
    $sha = [System.Security.Cryptography.SHA256]::Create().ComputeHash([System.Text.Encoding]::UTF8.GetBytes($text))
    return ([System.BitConverter]::ToString($sha) -replace '-', '').Substring(0, 16).ToLower()
}

function Format-Tree {
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.AppendLine('zishiku/')
    $children = Get-ChildItem -LiteralPath $script:Root -Force -ErrorAction SilentlyContinue |
    Where-Object { -not ($script:IgnoreDirs -contains $_.Name) -and -not $_.Name.StartsWith('.cache') } |
    Sort-Object -Property @{ Expression = { -not $_.PSIsContainer } }, Name
    Write-TreeLevel -Items $children -Depth 0 -MaxDepth 3 -Builder $sb -Prefix ''
    return $sb.ToString()
}

function Write-TreeLevel {
    param($Items, [int]$Depth, [int]$MaxDepth, $Builder, [string]$Prefix)
    $list = @($Items)
    for ($i = 0; $i -lt $list.Count; $i++) {
        $item = $list[$i]
        # 结构树文件自身不入树：否则文件长度变化会让正文每次都不同，永远写不完
        if (-not $item.PSIsContainer -and $item.FullName -eq $script:TreeSelf) { continue }
        $isLast = ($i -eq $list.Count - 1)
        $branch = if ($isLast) { '└── ' } else { '├── ' }
        $childPrefix = if ($isLast) { '    ' } else { '│   ' }
        if ($item.PSIsContainer) {
            $count = (Get-ChildItem -LiteralPath $item.FullName -Recurse -File -Force -ErrorAction SilentlyContinue).Count
            [void]$Builder.AppendLine($Prefix + $branch + $item.Name + '/  (' + $count + ' files)')
            if ($Depth + 1 -lt $MaxDepth) {
                $sub = Get-ChildItem -LiteralPath $item.FullName -Force -ErrorAction SilentlyContinue |
                Where-Object { -not ($script:IgnoreDirs -contains $_.Name) } |
                Sort-Object -Property @{ Expression = { -not $_.PSIsContainer } }, Name
                if (@($sub).Count -gt 0) {
                    Write-TreeLevel -Items $sub -Depth ($Depth + 1) -MaxDepth $MaxDepth -Builder $Builder -Prefix ($Prefix + $childPrefix)
                }
            }
        }
        else {
            [void]$Builder.AppendLine($Prefix + $branch + $item.Name + '  (' + $item.Length + ' B)')
        }
    }
}

function Invoke-Tree {
    $tree = Format-Tree
    $fingerprint = Get-StructureFingerprint
    $marker = '__TREE_GENERATED_AT__'
    $md = New-Object System.Text.StringBuilder
    [void]$md.AppendLine('# 工程结构树')
    [void]$md.AppendLine('')
    [void]$md.AppendLine('> 本文件由 `scripts\tree.bat` 生成（最近生成：' + $marker + '），**不要手改**。目录有变动就重新生成一次。')
    [void]$md.AppendLine('>')
    [void]$md.AppendLine('> 结构指纹：' + $fingerprint)
    [void]$md.AppendLine('')
    [void]$md.AppendLine('## 1. 目录树')
    [void]$md.AppendLine('')
    [void]$md.AppendLine('```text')
    [void]$md.AppendLine($tree.TrimEnd())
    [void]$md.AppendLine('```')
    [void]$md.AppendLine('')
    [void]$md.AppendLine('## 2. 分层职责')
    [void]$md.AppendLine('')
    [void]$md.AppendLine('| 目录 | 放什么 | 禁止 |')
    [void]$md.AppendLine('|---|---|---|')
    foreach ($k in @('src', 'scripts', 'tests', 'docs', 'public', 'reference')) {
        $v = $script:LayerMap[$k]
        [void]$md.AppendLine('| `' + $k + '/` | ' + $v[0] + ' | ' + $v[1] + ' |')
    }
    [void]$md.AppendLine('')
    [void]$md.AppendLine('## 3. 命名与提交')
    [void]$md.AppendLine('')
    [void]$md.AppendLine('- 文件名 kebab-case，中文内容；目录一律小写。')
    [void]$md.AppendLine('- 提交信息走 Conventional Commits：`feat|fix|docs|refactor|test|chore(scope): 说明`。')
    [void]$md.AppendLine('- 单个提交只做一件事；改结构必须同时更新本文件。')
    $out = Join-Path $script:Root 'docs\STRUCTURE.md'
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $out) | Out-Null

    # 指纹 + 正文都没变就不落盘，避免每次 tree 都产生时间戳 diff
    $nextBody = $md.ToString()
    if (Test-Path $out) {
        $existing = [System.IO.File]::ReadAllText($out, [System.Text.Encoding]::UTF8)
        $existingBody = [regex]::Replace($existing, '（最近生成：[^）]*）', '（最近生成：' + $marker + '）')
        if ($existingBody -eq $nextBody) {
            Write-Host ('[tree] unchanged: fingerprint ' + $fingerprint + '，未重写文件') -ForegroundColor DarkGreen
            return
        }
    }

    $now = Get-Date -Format 'yyyy-MM-dd HH:mm'
    [System.IO.File]::WriteAllText($out, $nextBody.Replace($marker, $now), (New-Object System.Text.UTF8Encoding($false)))
    Write-Host ('[tree] written: ' + $out + ' (fingerprint ' + $fingerprint + ')') -ForegroundColor Green
}

function Test-DocsFour {
    foreach ($p in @('docs\architecture', 'docs\business', 'docs\api', 'docs\db')) {
        if (-not (Test-Path (Join-Path $script:Root $p))) { return $false }
    }
    return (Test-Path (Join-Path $script:Root 'docs\README.md'))
}

function Invoke-Verify {
    param([switch]$Quiet)
    $results = New-Object System.Collections.ArrayList
    function Add-Result($level, $id, $msg) {
        [void]$results.Add([pscustomobject]@{ Level = $level; Id = $id; Message = $msg })
    }

    # S1 版本管理
    if (Test-Path (Join-Path $script:Root '.git')) { Add-Result 'PASS' 'S1' 'git 已初始化' }
    else { Add-Result 'FAIL' 'S1' '缺少 .git：商业交付必须有版本管理' }

    # S2 根级必备文件
    foreach ($f in @('README.md', '.gitignore')) {
        if (Test-Path (Join-Path $script:Root $f)) { Add-Result 'PASS' 'S2' ($f + ' 存在') }
        else { Add-Result 'FAIL' 'S2' ('缺少根级 ' + $f) }
    }
    if (Test-Path (Join-Path $script:Root 'package.json')) { Add-Result 'PASS' 'S2' 'package.json 存在' }
    else { Add-Result 'WARN' 'S2' 'package.json 缺失：技术栈尚未落地，dev/build/test 暂时不可用' }

    # S3 docs 四件套
    if (Test-DocsFour) { Add-Result 'PASS' 'S3' 'docs 四件套 + docs/README.md 齐全' }
    else { Add-Result 'FAIL' 'S3' 'docs 四件套（architecture/business/api/db）或 docs/README.md 缺失' }

    # S4 src 分层白名单
    $src = Join-Path $script:Root 'src'
    if (Test-Path $src) {
        $allowed = @('app', 'components', 'domain', 'features', 'lib', 'stores', 'styles', 'data', 'hooks', 'assets', 'types', 'shared', 'model', 'services')
        $bad = @(Get-ChildItem -LiteralPath $src -Directory -Force -ErrorAction SilentlyContinue | Where-Object { $allowed -notcontains $_.Name })
        if ($bad.Count -eq 0) { Add-Result 'PASS' 'S4' 'src 分层符合白名单（app/components/domain/features/lib/stores/styles…）' }
        else { Add-Result 'WARN' 'S4' ('src 出现白名单外的目录：' + (($bad | ForEach-Object { $_.Name }) -join ', ')) }
        $bootstrap = @('main.tsx', 'main.ts', 'main.jsx', 'main.js', 'index.tsx', 'index.ts', 'vite-env.d.ts')
        $loose = @(Get-ChildItem -LiteralPath $src -File -Force -ErrorAction SilentlyContinue | Where-Object { $_.Extension -in @('.js', '.ts', '.tsx', '.jsx', '.py') -and $bootstrap -notcontains $_.Name })
        if ($loose.Count -gt 0) { Add-Result 'FAIL' 'S4' ('src 根下散落源码文件：' + (($loose | ForEach-Object { $_.Name }) -join ', ')) }
    }
    else { Add-Result 'WARN' 'S4' 'src 目录还不存在（P0 文档阶段）' }

    # S5 大文件入库
    $big = @(Get-ProjectFiles | Where-Object { $_.Length -gt 20MB -and $_.FullName -notlike '*\reference\*' })
    if ($big.Count -eq 0) { Add-Result 'PASS' 'S5' '无 20MB 以上非证据大文件' }
    else { Add-Result 'FAIL' 'S5' ('存在超大文件：' + (($big | ForEach-Object { (Get-RelativePath $_.FullName) + ' ' + [math]::Round($_.Length / 1MB, 1) + 'MB' }) -join '; ')) }

    # S6 证据目录不得被交付物引用
    $leak = @()
    foreach ($dir in @('src', 'public')) {
        $full = Join-Path $script:Root $dir
        if (Test-Path $full) {
            $leak += @(Get-ChildItem -LiteralPath $full -Recurse -File -Force -ErrorAction SilentlyContinue |
                Select-String -Pattern 'reference[/\\]site-capture' -SimpleMatch -ErrorAction SilentlyContinue |
                ForEach-Object { Get-RelativePath $_.Path })
        }
    }
    if ($leak.Count -eq 0) { Add-Result 'PASS' 'S6' '交付目录未引用 reference 证据' }
    else { Add-Result 'FAIL' 'S6' ('交付代码引用了证据目录：' + (($leak | Select-Object -First 3) -join ', ')) }

    # S7 C 盘路径
    $cdrive = @(Get-ProjectFiles | Where-Object { $_.Extension -in @('.js', '.ts', '.tsx', '.json', '.py', '.ps1', '.bat', '.md') -and $_.FullName -notlike '*\reference\*' -and $_.FullName -notlike '*\scripts\tools.ps1' } |
        Select-String -Pattern 'C:\\Users\\' -SimpleMatch -ErrorAction SilentlyContinue |
        ForEach-Object { Get-RelativePath $_.Path } | Select-Object -Unique)
    if ($cdrive.Count -eq 0) { Add-Result 'PASS' 'S7' '未发现写死的 C 盘路径' }
    else { Add-Result 'WARN' 'S7' ('存在 C 盘绝对路径：' + (($cdrive | Select-Object -First 3) -join ', ')) }

    # S8 结构树是否与磁盘一致（按文件清单指纹判定，内容改动不算）
    $treeFile = Join-Path $script:Root 'docs\STRUCTURE.md'
    if (-not (Test-Path $treeFile)) { Add-Result 'WARN' 'S8' 'docs/STRUCTURE.md 未生成，跑一次 scripts\tree.bat' }
    else {
        $recorded = (Select-String -LiteralPath $treeFile -Pattern '结构指纹：' -SimpleMatch | Select-Object -First 1).Line
        $actual = Get-StructureFingerprint
        if (-not $recorded) { Add-Result 'WARN' 'S8' '结构树缺少指纹行，重新生成一次' }
        elseif ($recorded -notmatch $actual) { Add-Result 'WARN' 'S8' ('文件清单已变化（当前 ' + $actual + '），重跑 scripts\tree.bat') }
        else { Add-Result 'PASS' 'S8' '结构树与磁盘一致' }
    }

    # S9 测试基座是否存在
    $tests = Join-Path $script:Root 'tests'
    $testFiles = @(Get-ChildItem -LiteralPath $tests -Recurse -File -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -match '\.(test|spec)\.(ts|tsx|js|jsx|py)$' })
    if ($testFiles.Count -gt 0) { Add-Result 'PASS' 'S9' ('测试文件 ' + $testFiles.Count + ' 个') }
    else { Add-Result 'WARN' 'S9' 'tests 下没有测试文件：核心纯逻辑必须有测试' }

    # S10 文档承诺的 npm 脚本是否存在
    $pkgFile = Join-Path $script:Root 'package.json'
    if (Test-Path $pkgFile) {
        $declared = @((Get-Content -LiteralPath $pkgFile -Raw -Encoding UTF8 | ConvertFrom-Json).scripts.PSObject.Properties.Name)
        $docRefs = @(Get-ChildItem -LiteralPath (Join-Path $script:Root 'docs') -Recurse -File -Filter *.md -ErrorAction SilentlyContinue |
            Select-String -Pattern 'npm run ([a-zA-Z0-9:_-]+)' -AllMatches |
            ForEach-Object { $_.Matches } | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique)
        $missing = @($docRefs | Where-Object { $declared -notcontains $_ })
        if ($missing.Count -eq 0) { Add-Result 'PASS' 'S10' '文档提到的 npm 脚本均已定义' }
        else { Add-Result 'FAIL' 'S10' ('文档承诺但 package.json 没有：' + ($missing -join ', ')) }
    }

    $fail = @($results | Where-Object { $_.Level -eq 'FAIL' })
    $warn = @($results | Where-Object { $_.Level -eq 'WARN' })
    $verdict = if ($fail.Count -gt 0) { 'RED' } elseif ($warn.Count -gt 0) { 'YELLOW' } else { 'GREEN' }

    if (-not $Quiet) {
        foreach ($r in $results) {
            $color = switch ($r.Level) { 'FAIL' { 'Red' } 'WARN' { 'Yellow' } default { 'Green' } }
            Write-Host ('[' + $r.Level + '] ' + $r.Id + ' ' + $r.Message) -ForegroundColor $color
        }
        $vc = switch ($verdict) { 'RED' { 'Red' } 'YELLOW' { 'Yellow' } default { 'Green' } }
        Write-Host ('== verdict: ' + $verdict + '  (FAIL ' + $fail.Count + ' / WARN ' + $warn.Count + ')') -ForegroundColor $vc
    }
    return [pscustomobject]@{ Verdict = $verdict; Results = $results }
}

function Invoke-Review {
    $state = $null
    if (Test-Path $script:StateFile) { $state = Get-Content -LiteralPath $script:StateFile -Raw | ConvertFrom-Json }
    $current = @{}
    foreach ($f in Get-ProjectFiles) {
        $rel = Get-RelativePath $f.FullName
        $current[$rel] = @{ mtime = $f.LastWriteTime.ToString('s'); size = $f.Length }
    }
    $added = @(); $modified = @(); $removed = @()
    foreach ($k in $current.Keys) {
        if ($null -eq $state -or -not ($state.PSObject.Properties.Name -contains $k)) { $added += $k }
        elseif ($state.$k.mtime -ne $current[$k].mtime -or $state.$k.size -ne $current[$k].size) { $modified += $k }
    }
    if ($null -ne $state) {
        foreach ($k in $state.PSObject.Properties.Name) { if (-not $current.ContainsKey($k)) { $removed += $k } }
    }

    $verdict = Invoke-Verify -Quiet
    $now = Get-Date
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $script:LogFile) | Out-Null
    if (-not (Test-Path $script:LogFile)) {
        [System.IO.File]::WriteAllText($script:LogFile, "# 审查流水`r`n`r`n> 由 ``scripts\review.bat`` 每 10 分钟追加一条；只记变化与结论，不记全量目录。`r`n`r`n", (New-Object System.Text.UTF8Encoding($false)))
    }
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.AppendLine('## ' + $now.ToString('yyyy-MM-dd HH:mm') + '  ' + $verdict.Verdict)
    [void]$sb.AppendLine('')
    [void]$sb.AppendLine('- 新增 ' + $added.Count + ' / 修改 ' + $modified.Count + ' / 删除 ' + $removed.Count)
    if ($added.Count -gt 0) { [void]$sb.AppendLine('- 新增：' + (($added | Sort-Object | Select-Object -First 8) -join '、')) }
    if ($modified.Count -gt 0) { [void]$sb.AppendLine('- 改动：' + (($modified | Sort-Object | Select-Object -First 8) -join '、')) }
    if ($removed.Count -gt 0) { [void]$sb.AppendLine('- 删除：' + (($removed | Sort-Object | Select-Object -First 8) -join '、')) }
    foreach ($r in @($verdict.Results | Where-Object { $_.Level -ne 'PASS' })) {
        [void]$sb.AppendLine('- [' + $r.Level + '] ' + $r.Id + ' ' + $r.Message)
    }
    [void]$sb.AppendLine('')
    Add-Content -LiteralPath $script:LogFile -Value $sb.ToString() -Encoding UTF8

    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $script:StateFile) | Out-Null
    ($current | ConvertTo-Json -Depth 4) | Set-Content -LiteralPath $script:StateFile -Encoding UTF8
    Write-Host ('[review] ' + $verdict.Verdict + ' 新增 ' + $added.Count + ' / 修改 ' + $modified.Count + ' / 删除 ' + $removed.Count + '  -> ' + $script:LogFile)
}

switch ($Command) {
    'tree' { Invoke-Tree }
    'verify' { $result = Invoke-Verify; if ($result.Verdict -eq 'RED') { exit 1 } }
    'review' { Invoke-Review }
}
