# Run against a freshly installed standalone APK with an empty normal or expanded project capture.
# This edits only a temporary draft, never submits it, and clears it when finished.
$ErrorActionPreference = 'Stop'
$captureRoot = Join-Path $PSScriptRoot '..\artifacts\capture-editor-check'
New-Item -ItemType Directory -Path $captureRoot -Force | Out-Null
$ownedDraft = $false

function Invoke-Adb {
  & adb @args | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "adb failed: $args" }
}

function Read-Editor([string]$name) {
  Invoke-Adb shell uiautomator dump /sdcard/brief-editor-check.xml
  $path = Join-Path $captureRoot "$name.xml"
  Invoke-Adb pull /sdcard/brief-editor-check.xml $path
  [xml]$tree = Get-Content -LiteralPath $path
  $nodes = @($tree.SelectNodes('//node[@package="app.brief.mobile" and @class="android.widget.EditText"]'))
  if ($nodes.Count -ne 1 -or $nodes[0].'content-desc' -ne 'what just hit you?') {
    throw 'Open normal dump or expanded project capture with its single editor before running this check.'
  }
  $node = $nodes[0]
  $text = $node.text
  if ($node.hint -and $text -eq $node.hint) { $text = '' }
  return [pscustomobject]@{ Text = $text; Bounds = $node.bounds; Focused = $node.focused }
}

function Assert-Text($editor, [string]$expected) {
  if ($editor.Text -cne $expected) { throw "Unexpected draft: expected '$expected', got '$($editor.Text)'" }
  if ($editor.Focused -ne 'true') { throw 'Capture lost keyboard focus.' }
}

try {
  $empty = Read-Editor 'empty'
  if ($empty.Text) { throw 'Draft must be empty. Existing draft was left untouched.' }
  $points = @([regex]::Matches($empty.Bounds, '\d+') | ForEach-Object { [int]$_.Value })
  Invoke-Adb shell input tap ([int](($points[0] + $points[2]) / 2)) ([int](($points[1] + $points[3]) / 2))
  $ownedDraft = $true
  Invoke-Adb shell input text 12345
  $title = Read-Editor 'title'
  Assert-Text $title '12345'
  if ($empty.Bounds -ne $title.Bounds) { throw 'First title character resized the editor.' }

  Invoke-Adb shell input keyevent 66 66 66 66
  $blank = Read-Editor 'blank-note'
  Assert-Text $blank "12345`n`n`n`n"
  Invoke-Adb shell input text 1
  $filled = Read-Editor 'filled-note'
  Assert-Text $filled "12345`n`n`n`n1"
  if ($blank.Bounds -ne $filled.Bounds) { throw 'First note character resized the editor.' }

  Invoke-Adb shell input keyevent 66
  Invoke-Adb shell input text 222
  Assert-Text (Read-Editor 'return-caret') "12345`n`n`n`n1`n222"

  Invoke-Adb shell input keycombination 113 29
  Invoke-Adb shell input text I
  Invoke-Adb shell input keyevent 66
  Invoke-Adb shell input text I
  Invoke-Adb shell input keyevent 66
  Invoke-Adb shell input text I
  Invoke-Adb shell input keyevent 66
  $paragraphs = Read-Editor 'paragraphs'
  Assert-Text $paragraphs "I`nI`nI`n"
  & node (Join-Path $PSScriptRoot 'capture-editor-geometry.mjs') $paragraphs.Bounds $captureRoot notes
  if ($LASTEXITCODE -ne 0) { throw 'Paragraph or cursor geometry failed.' }

  # Remove notes while keeping the title; paragraph styles must not leak back.
  Invoke-Adb shell input keyevent 67 67 67 67 67
  $titleOnly = Read-Editor 'title-after-notes'
  Assert-Text $titleOnly 'I'
  & node (Join-Path $PSScriptRoot 'capture-editor-geometry.mjs') $titleOnly.Bounds $captureRoot title
  if ($LASTEXITCODE -ne 0) { throw 'Title geometry after deleting notes failed.' }
  Invoke-Adb shell input keyevent 66
  Invoke-Adb shell input text 222

  # Send one continuous key sequence across notes and title, with no refocus.
  $deleteKeys = @('shell', 'input', 'keyevent', '--delay', '30') + (@('67') * 20)
  Invoke-Adb @deleteKeys
  Assert-Text (Read-Editor 'deleted-through-title') ''
  Write-Output 'PASS: stable bounds, Return, paragraph/cursor alignment, uninterrupted deletion through title.'
} finally {
  if ($ownedDraft) {
    Invoke-Adb shell input keycombination 113 29
    Invoke-Adb shell input keyevent 67
  }
}
