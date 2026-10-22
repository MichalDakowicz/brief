# Android capture editor fixes — 22 October 2026

Scope: the normal/raw dump editor and the shared project capture editor. This
does not accept the remaining mobile audit or change the iOS/web editor behavior.

## Change

Android now uses one native `EditText` for the complete draft. Paragraph spans
preserve the R21 title/note typography and indentation; the same native text
layout draws the note tree, including wrapped and empty notes. Return and held
Backspace never transfer focus between native input connections. Formatting
updates spans without replacing the editable text or its composing region.

Native edit revisions reject stale React echoes. External draft changes still
apply when they acknowledge the current revision. Placeholder drawing and
reserved trailing-row height keep the box stable when its first character is
typed. Native layout reports growth only when the required row height changes.

The shared input ref exposes the `focus()` operation used by project capture.
An Android-specific component connects native edits, selection, clipboard split
suggestions, editable state and text-scale preferences to the existing flow.

## Fresh APK checks

The final ARM64 standalone release APK was built from the changed sources,
copied to ignored `artifacts/capture-editor.apk`, installed with `adb install -r`
and exercised on the connected Android phone. No Expo Go or Metro was used.

- Tapping the soft keyboard's Return followed immediately by typing produced
  the expected new note. Repeated Returns preserved intentional empty notes.
- A five-second hold on the soft keyboard's delete key removed six notes and
  continued through the title to an empty editor without releasing the key.
- Before/after typing the title, the main input retained screen bounds
  `[47,360][1033,570]`. A trailing blank note and that note with its first glyph
  both retained `[47,360][1033,668]`.
- A recording of repeated soft-keyboard Returns and deletion showed the existing
  notes and title remaining visible as rows were added and removed. Wrapped note
  text remained visible, and tree arms aligned to logical notes rather than wraps.
- Raw/normal switching preserved the draft. Project capture opened with focus;
  its title/note sizing, Return placement and deletion checks passed too.
- Draft text and notes survived process restart; verification text was cleared.
- The final targeted ReactNativeJS warning/error and AndroidRuntime error log
  query returned no entries. A pre-existing stored crash notice was dismissed
  during launch; it was not submitted as a new glitch.

Local screenshots, recordings, hierarchies and build logs remain in ignored
`artifacts/`; they can include account content and are not committed.

## Repeatable checks

With a freshly installed standalone APK, open normal dump or expanded project
capture with an empty draft, then run:

```powershell
./scripts/capture-editor-check.ps1
```

This checks a single editor, stable first-character title/note bounds, repeated
Return caret placement and uninterrupted deletion across the title boundary.
It aborts on a nonempty draft and clears only its own temporary draft. It never
submits a brief. Soft-keyboard held deletion and visual flashing were checked
separately on the phone.

Workspace typecheck, lint, all 32 existing tests, production web export and the
final Android release build passed. These checks do not establish the full
TalkBack, hardware keyboard, system font-size or third-party IME matrix.
