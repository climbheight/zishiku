<#
.SYNOPSIS
    字食库桌面终端只读监测脚本（构建/审查双终端协调用）。
.DESCRIPTION
    纯只读：枚举 Windows Terminal 窗口与左右位置、关键进程、5177 端口、
    开发日志尾部、git 状态与近期改动文件、dist/tests 信号，输出 JSON 快照到
    scripts\.cache\monitor\snapshot.json，并在控制台打印人类可读摘要。
    本脚本不注入任何键盘鼠标输入、不停止进程、不修改工程文件。
.PARAMETER Watch
    持续监测模式；省略则只采集一次。
.PARAMETER IntervalSeconds
    持续模式的采集间隔，默认 30 秒。
.PARAMETER TailLines
    每个日志文件读取的尾部行数，默认 25。
.EXAMPLE
    powershell -ExecutionPolicy Bypass -File scripts\monitor.ps1
    powershell -ExecutionPolicy Bypass -File scripts\monitor.ps1 -Watch -IntervalSeconds 20
#>
[CmdletBinding()]
param(
    [switch]$Watch,
    [int]$IntervalSeconds = 30,
    [int]$TailLines = 25
)

Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Continue'

$ProjectRoot = Split-Path -Parent $PSScriptRoot
$CacheDir    = Join-Path $PSScriptRoot '.cache'
$MonitorDir  = Join-Path $CacheDir 'monitor'
$SnapshotPath = Join-Path $MonitorDir 'snapshot.json'

if (-not (Test-Path -LiteralPath $MonitorDir)) {
    New-Item -ItemType Directory -Path $MonitorDir -Force | Out-Null
}

# Win32 窗口枚举：仅用于读取窗口句柄、标题、位置与进程，不做任何输入注入。
if (-not ('Win32WindowReader' -as [type])) {
    Add-Type -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

public static class Win32WindowReader {
    [DllImport("user32.dll")]
    private static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
    private delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    [DllImport("user32.dll")]
    private static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll")]
    private static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
    [DllImport("user32.dll")]
    private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
    [DllImport("user32.dll")]
    private static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);

    [StructLayout(LayoutKind.Sequential)]
    public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }

    public class WindowInfo {
        public IntPtr Handle;
        public uint ProcessId;
        public string Title;
        public int Left;
        public int Top;
        public int Right;
        public int Bottom;
    }

    public static List<WindowInfo> Enumerate(uint targetPid) {
        var result = new List<WindowInfo>();
        EnumWindows((hWnd, lParam) => {
            uint pid;
            GetWindowThreadProcessId(hWnd, out pid);
            if (pid == targetPid && IsWindowVisible(hWnd)) {
                var sb = new StringBuilder(512);
                GetWindowText(hWnd, sb, sb.Capacity);
                RECT rect;
                GetWindowRect(hWnd, out rect);
                result.Add(new WindowInfo {
                    Handle = hWnd, ProcessId = pid, Title = sb.ToString(),
                    Left = rect.Left, Top = rect.Top, Right = rect.Right, Bottom = rect.Bottom
                });
            }
            return true;
        }, IntPtr.Zero);
        return result;
    }
}
"@
}

function Get-TerminalSnapshots {
    $terminalProcs = Get-Process -Name 'WindowsTerminal' -ErrorAction SilentlyContinue
    $raw = @()
    foreach ($p in $terminalProcs) {
        $windows = [Win32WindowReader]::Enumerate([uint32]$p.Id)
        foreach ($w in $windows) {
            $raw += [pscustomobject]@{
                hwnd     = $w.Handle.ToInt64()
                pid      = $p.Id
                title    = $w.Title
                left     = $w.Left
                top      = $w.Top
                right    = $w.Right
                bottom   = $w.Bottom
                width    = ($w.Right - $w.Left)
                height   = ($w.Bottom - $w.Top)
                side     = ''
            }
        }
    }
    # 不依赖屏幕分辨率：按 X 坐标排序，最左为构建侧，其余为审查侧。
    $sorted = $raw | Sort-Object left
    for ($i = 0; $i -lt @($sorted).Count; $i++) {
        $sorted[$i].side = if ($i -eq 0) { 'left-build' } else { 'right-review' }
    }
    return @($sorted)
}

function Get-KeyProcesses {
    $names = 'node','cmd','pwsh','powershell','WindowsTerminal'
    Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
        Where-Object { $names -contains ($_.Name -replace '\.exe$','') } |
        ForEach-Object {
            [pscustomobject]@{
                pid        = $_.ProcessId
                parentPid  = $_.ParentProcessId
                name       = $_.Name
                commandLine = if ($_.CommandLine) {
                    if ($_.CommandLine.Length -gt 300) { $_.CommandLine.Substring(0,300) + '...' } else { $_.CommandLine }
                } else { '' }
                created    = $_.CreationDate
            }
        }
}

function Get-PortStatus {
    $conn = Get-NetTCPConnection -LocalPort 5177 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($null -eq $conn) { return [pscustomobject]@{ port = 5177; listening = $false; pid = $null } }
    [pscustomobject]@{ port = 5177; listening = $true; pid = $conn.OwningProcess }
}

function Get-LogTail {
    param([string]$Path)
    if (-not (Test-Path -LiteralPath $Path)) { return $null }
    $item = Get-Item -LiteralPath $Path
    [pscustomobject]@{
        path      = $item.FullName.Substring($ProjectRoot.Length).TrimStart('\')
        length    = $item.Length
        lastWrite = $item.LastWriteTime
        tail      = ((Get-Content -LiteralPath $Path -Tail $TailLines -ErrorAction SilentlyContinue) -join "`n")
    }
}

function Get-GitSignal {
    $git = Get-Command git -ErrorAction SilentlyContinue
    if ($null -eq $git) { return $null }
    $status = & git -C $ProjectRoot status --porcelain=v1 2>$null
    $log = & git -C $ProjectRoot log -3 --pretty=format:'%h|%ci|%s' 2>$null
    [pscustomobject]@{
        dirtyFileCount = @($status).Count
        dirtyFiles     = @($status | Select-Object -First 20)
        recentCommits  = @($log)
    }
}

function Get-RecentChanges {
    $cutoff = (Get-Date).AddMinutes(-30)
    Get-ChildItem -LiteralPath $ProjectRoot -Recurse -File -Force -ErrorAction SilentlyContinue |
        Where-Object {
            $_.FullName -notmatch '\\node_modules\\|\\\.git\\' -and $_.LastWriteTime -ge $cutoff
        } |
        Sort-Object LastWriteTime -Descending |
        Select-Object -First 25 |
        ForEach-Object {
            [pscustomobject]@{
                path = $_.FullName.Substring($ProjectRoot.Length).TrimStart('\')
                lastWrite = $_.LastWriteTime
                length = $_.Length
            }
        }
}

function Get-ArtifactSignal {
    $dist = Join-Path $ProjectRoot 'dist'
    $tests = Join-Path $ProjectRoot 'tests'
    [pscustomobject]@{
        distExists   = Test-Path -LiteralPath $dist
        distFiles    = if (Test-Path -LiteralPath $dist) { @(Get-ChildItem -LiteralPath $dist -Recurse -File -ErrorAction SilentlyContinue).Count } else { 0 }
        testFiles    = @(Get-ChildItem -LiteralPath $tests -Recurse -Include *.test.*,*.spec.* -File -ErrorAction SilentlyContinue).Count
        packageScripts = ((Get-Content -LiteralPath (Join-Path $ProjectRoot 'package.json') -Raw | ConvertFrom-Json).scripts.PSObject.Properties.Name)
    }
}

function Invoke-Snapshot {
    $now = Get-Date
    $snapshot = [pscustomobject]@{
        capturedAt = $now.ToString('yyyy-MM-dd HH:mm:ss')
        unixSeconds = [int64]($now.ToUniversalTime() - (Get-Date '1970-01-01')).TotalSeconds
        terminals  = @(Get-TerminalSnapshots)
        processes  = @(Get-KeyProcesses)
        port       = Get-PortStatus
        logs       = @(
            Get-LogTail (Join-Path $ProjectRoot '.dev.log')
            Get-LogTail (Join-Path $ProjectRoot '.dev.err')
            Get-LogTail (Join-Path $CacheDir 'build.log')
        ) | Where-Object { $_ -ne $null }
        git        = Get-GitSignal
        recentChanges = @(Get-RecentChanges)
        artifacts  = Get-ArtifactSignal
    }
    $snapshot | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $SnapshotPath -Encoding UTF8

    Write-Host ("===== 监测快照 {0} =====" -f $snapshot.capturedAt) -ForegroundColor Cyan
    foreach ($t in $snapshot.terminals) {
        Write-Host ("[终端 {0}] hwnd={1} 位置=({2},{3}) 标题={4}" -f $t.side, $t.hwnd, $t.left, $t.top, $t.title)
    }
    Write-Host ("[端口] 5177 listening={0} pid={1}" -f $snapshot.port.listening, $snapshot.port.pid)
    Write-Host ("[Git] 未提交文件数={0}；最近提交={1}" -f $snapshot.git.dirtyFileCount, (($snapshot.git.recentCommits | Select-Object -First 1)))
    Write-Host ("[产物] dist={0}({1} 文件) tests 测试文件数={2} npm 脚本={3}" -f $snapshot.artifacts.distExists, $snapshot.artifacts.distFiles, $snapshot.artifacts.testFiles, ($snapshot.artifacts.packageScripts -join ','))
    Write-Host ("[近30分钟改动] {0} 个文件" -f @($snapshot.recentChanges).Count)
    foreach ($l in $snapshot.logs) {
        Write-Host ("--- {0} (最后写入 {1}) ---" -f $l.path, $l.lastWrite) -ForegroundColor Yellow
        Write-Host $l.tail
    }
    Write-Host ("快照已写入: {0}" -f $SnapshotPath) -ForegroundColor Green
}

do {
    Invoke-Snapshot
    if ($Watch) { Start-Sleep -Seconds ([Math]::Max(5, $IntervalSeconds)) }
} while ($Watch)
