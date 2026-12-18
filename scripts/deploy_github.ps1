$ErrorActionPreference = 'Stop'
$CfgPath = Join-Path $env:USERPROFILE '.eng_exam_studio_github_cfg.txt'
$RootDir = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

$Owner = ''
$Repo = 'eng-exam-studio'
$Branch = 'main'
$Token = ''

if (Test-Path $CfgPath) {
  Get-Content $CfgPath | ForEach-Object {
    if ($_ -match '^OWNER=(.*)$') { $Owner = $Matches[1].Trim() }
    if ($_ -match '^REPO=(.*)$') { $Repo = $Matches[1].Trim() }
    if ($_ -match '^BRANCH=(.*)$') { $Branch = $Matches[1].Trim() }
    if ($_ -match '^TOKEN=(.*)$') { $Token = $Matches[1].Trim() }
  }
}

if (-not $Owner -or -not $Token) {
  Write-Host 'First-time setup (saved outside project at %USERPROFILE%\.eng_exam_studio_github_cfg.txt):'
  $Owner = Read-Host 'GitHub Username (Owner)'
  $RepoIn = Read-Host "GitHub Repo Name [$Repo]"
  if ($RepoIn) { $Repo = $RepoIn.Trim() }
  $BranchIn = Read-Host "GitHub Branch [$Branch]"
  if ($BranchIn) { $Branch = $BranchIn.Trim() }
  $Token = Read-Host 'GitHub Personal Access Token (Contents: Read & Write)'
  @(
    "OWNER=$Owner"
    "REPO=$Repo"
    "BRANCH=$Branch"
    "TOKEN=$Token"
  ) | Set-Content -Path $CfgPath -Encoding ASCII
  Write-Host "Saved config to $CfgPath"
}

$Headers = @{
  'Authorization' = "Bearer $Token"
  'Accept' = 'application/vnd.github+json'
  'X-GitHub-Api-Version' = '2022-11-28'
  'User-Agent' = 'eng-exam-studio-pc-deploy'
}

function Invoke-GhApi($Method, $Path, $BodyObj) {
  $Uri = "https://api.github.com$Path"
  if ($null -ne $BodyObj) {
    $Json = $BodyObj | ConvertTo-Json -Depth 10 -Compress
    return Invoke-RestMethod -Method $Method -Uri $Uri -Headers $Headers -ContentType 'application/json; charset=utf-8' -Body ([System.Text.Encoding]::UTF8.GetBytes($Json))
  }
  return Invoke-RestMethod -Method $Method -Uri $Uri -Headers $Headers
}

Write-Host "Target: $Owner/$Repo ($Branch)"
$Ref = Invoke-GhApi 'GET' "/repos/$Owner/$Repo/git/ref/heads/$Branch" $null
$LatestSha = $Ref.object.sha
$Commit = Invoke-GhApi 'GET' "/repos/$Owner/$Repo/git/commits/$LatestSha" $null
$BaseTree = $Commit.tree.sha

$Files = Get-ChildItem -Path $RootDir -Recurse -File | Where-Object {
  $Rel = $_.FullName.Substring($RootDir.Length + 1).Replace('\', '/')
  (-not $Rel.StartsWith('.git/')) -and
  (-not $Rel.Contains('__pycache__')) -and
  (-not $Rel.EndsWith('.zip')) -and
  (-not $Rel.EndsWith('.pyc'))
}

$TreeItems = @()
$Idx = 0
foreach ($F in $Files) {
  $Idx++
  $Rel = $F.FullName.Substring($RootDir.Length + 1).Replace('\', '/')
  $Bytes = [System.IO.File]::ReadAllBytes($F.FullName)
  $B64 = [Convert]::ToBase64String($Bytes)
  Write-Host "  [$Idx/$($Files.Count)] Uploading blob: $Rel"
  $Blob = Invoke-GhApi 'POST' "/repos/$Owner/$Repo/git/blobs" @{ content = $B64; encoding = 'base64' }
  $TreeItems += @{ path = $Rel; mode = '100644'; type = 'blob'; sha = $Blob.sha }
}

$NewTree = Invoke-GhApi 'POST' "/repos/$Owner/$Repo/git/trees" @{ base_tree = $BaseTree; tree = $TreeItems }
$Stamp = (Get-Date).ToString('dd/MM/yyyy HH:mm')
$NewCommit = Invoke-GhApi 'POST' "/repos/$Owner/$Repo/git/commits" @{
  message = "PC 1-Click Deploy ($Stamp)"
  tree = $NewTree.sha
  parents = @($LatestSha)
}
$null = Invoke-GhApi 'PATCH' "/repos/$Owner/$Repo/git/refs/heads/$Branch" @{ sha = $NewCommit.sha; force = $false }
Write-Host "Atomic commit pushed successfully: $($NewCommit.sha)"
