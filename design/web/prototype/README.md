# Web prototypes

Review [W001-rail.html](W001-rail.html), based on
[W001-rail.dc.html](../W001-rail.dc.html) and
[the prototype prompt](../../PROTOTYPE-PROMPT.md).

All active web component boards now have prototypes. W1201/W1202 complete the
sequence; W1102 outside-capture UI is scrapped by user decision. Source UI stays
unchanged, including the earlier requested retirement comment in W1103.
Production work is listed in [IMPLEMENTATION-TASKS.md](../IMPLEMENTATION-TASKS.md);
prototype completion is not production implementation or acceptance.

## Scope

- One navigation component: 68 px narrow, 232 px expanded, narrow only from
  600 through 1023 px, bottom islands below 600 px.
- Mark/Ctrl+B toggles width at 1024 px and above; width preference persists.
- Destinations, context action, sort cycle, pinned projects, badges, desk states,
  hover/focus labels, touch hold labels, pressed states, reduced motion styles.
- Search, capture, shelf, settings, and project interiors belong to other boards.
  Their boundary actions announce through the live status region and emit
  `prototype:navigate`; repeated selection emits `prototype:scroll-top`.
- Desk activity, inbox count, and unread status use small simulation controls.

## Verification — 2026-10-24

Codex browser checks: appearance at 1280×800, 800×700, and 420×700; width toggle
and reload persistence; destination clicks and 1–5 keys; N action; full inbox
sort cycle; Ctrl+B and Ctrl+K; repeat-selection scroll event announcement;
keyboard suppression while editing simulation input; all five desk states;
zero inbox count and unread removal; keyboard tooltip and 2 px lime focus ring.
No horizontal overflow at 420 px. No browser errors or warnings observed.

`node --check W001-rail.js` and `git diff --check` pass. Reduced motion and touch
hold behavior were inspected in source; physical touch was not exercised.

## Motion review fix

The review browser reported `prefers-reduced-motion: reduce`, so the original
accessibility rule disabled every animation. A prototype-only motion selector now
supports system, full, and reduced motion, remembering the reviewer choice.
System remains the default; full motion is selected in the current review tab.
Badge entry also uses the board's 120 ms pop animation.

Browser verification: full mode restores the 180 ms indicator transition and
1.1 s running animation; intermediate indicator transforms and rotating spinner
transforms were observed. Reduced mode disables both. Full mode survives reload.


## W002 palette

Review [W002-palette.html](W002-palette.html), based on
[W002-palette.dc.html](../W002-palette.dc.html). One dialog switches among recent,
grouped query results, dollar-prefixed commands, project matches, and no matches.
Source fixtures include `redir`, `$`, `sol`, and `redirct auth`.

Arrow keys select, Enter activates, Ctrl+Enter requests opening beside or running
and watching. Ctrl+K toggles; Escape and backdrop click close. Focus returns to
the search button. The combobox announces result counts and active options.
The 140 ms opening follows the stored motion review choice from W001.

Activation emits `prototype:navigate` with action, title, query, beside, and PC.
Command execution, pane content, capture storage, and the full search page stay
at these boundaries and belong to their own prototypes. No command is executed.

W001 follow-up: brand button hover and pressed backgrounds now have 12 px corners.

W002 browser verification (2026-10-24): recent items, `redir` groups and highlights,
`$` commands, `sol` project matches, no-match capture, arrow selection,
Ctrl+Enter handoff, Escape, backdrop dismissal, Ctrl+K toggle, full-search link,
slash handoff, focus restoration and Tab cycling. Query markup renders as text.
The palette opening animation uses 140 ms; full-motion preference carries over.
JavaScript syntax and whitespace checks pass.


## W003 panes and tabs

Review [W003-panes.html](W003-panes.html), based on
[W003-panes.dc.html](../W003-panes.dc.html). The content shell owns tab strips,
linked tabs, split/follow/swap/close controls, drag targets, dividers, empty
panes, a preview surface, and project figures. Interior headings and a local
reply field provide fixtures for follow and draft preservation; complete brief
and chat interiors remain with their own prototypes.

- Split button or Ctrl+\ toggles two panes at 1024 px and above. At 1440 px and
  above, the second pane's preview button adds a third pane.
- Pick a brief from the project fixture to follow its chat into the right pane.
  Follow starts on; its tool toggles it. Drag tabs across pane boundaries.
- Dividers drag and snap near one third, one half, and two thirds. Double-click
  resets; arrow keys adjust and Home resets.
- Figures resize from 260 to 440 px by dragging their edge or using its slider
  keys. Close with x and reopen using the project head's figures button.
- Display controls hide tab strips and figures. Chat activity simulates a
  running spinner, an amber needs-you dot, and quiet tabs.
- Layout ratios and figures width persist locally. The URL names active panes
  and restores them on reload. Motion follows the W001 review preference.
- An empty pane offers new chat (a W702 boundary event) and open dump. Closing
  its last tab closes the split. No server, command, or remote preview is used.

Implementation is split into small local modules for model, views, layout,
pointer resizing, and keyboard controls, with no runtime dependencies.

Browser verification (2026-10-24): one/two/three panes; 800 px narrow restriction
and 1600 px preview; follow on/off; running/waiting signals; cross-pane tab drag;
pointer divider snap to two thirds and double-click reset; keyboard divider
control; figures pointer resize from 260 to 340 px; figures close/reopen;
107 px figures scroll retained through swap; reply draft retained through swap;
empty-pane actions; last-tab split closure; Ctrl+PageUp; tab-strip setting;
URL reload. JavaScript syntax and whitespace checks pass.


### W003 figures correction

Replaced the incorrect large-number tiles and plain lists with the source's
stacked status bar, six-item two-column color legend, kind icons and proportional
bars, and desk rows with status dots. Restored the inline 15 px figures heading
and project count, 16 by 20 px content padding, section spacing, original type
sizes, and resize grip. A separate scrolling content container keeps the resize
edge fixed while reviewing lower desk rows. Existing reviewer width persists.

Browser checks: six status segments, two legend columns, six kind bars, five desk
dots, all source icons resolved, exact padding and heading size, keyboard resize
round trip, close/reopen, and content scrolling with a stationary resize edge.


## W004 menus, dialogs, and toasts

Review [W004-overlays.html](W004-overlays.html), based on
[W004-overlays.dc.html](../W004-overlays.dc.html). Source rows provide minimal
triggers for overlays without recreating the project or inbox screens.

- Right-click a row, use its ellipsis, or press Shift+F10 for the context menu.
  Arrow keys, Home/End, typeahead, and one-level submenus work; Escape closes
  the top menu layer. Move and kind choices change local fixture rows.
- The state chip opens view choices; the shelf chip opens shelves, counts,
  edit pencils, and new shelf. Shelf editing/creation, filters, open/beside,
  send-to-agent, copy, and bulk state actions emit prototype boundary events.
  Their destination screens belong to later prototypes.
- Click the auth question for its 560 px answer dialog. Pick any choices, edit
  the note, wave off or send through local boundary events. Outside clicks
  preserve written answers; Escape closes. Tab cycles within the dialog and
  focus returns to its trigger. No answer leaves the browser.
- Drop opens a 420 px confirm: keep focused by default, Escape keeps, Enter
  drops local fixture rows. Ctrl-click/Shift-click selects multiple rows and
  shows the source action bar. Escape releases selection.
- Move/drop actions create six-second undo toasts. Up to three stack at the
  bottom right; newest stays lowest. Undo button and Ctrl+Z restore local data.
  Pointer/focus pauses expiry and countdown. Reload restores all fixture data.
- Original templates remain unchanged. Motions follow the W001 review choice
  or system preference: menu 120 ms, submenu 100 ms, dialog 140 ms, toast 180 ms.

Browser verification: right-click/ellipsis/Shift+F10; move/kind submenus;
ArrowRight and top-layer Escape; typeahead; view and shelf pick; confirm focus
and Enter; single and three-row drop with undo; Ctrl+Z; answer choice toggles,
written-note outside-click protection, focus trap/return; capped three-toast
stack with 46 px rows; 16 px menu radius and 36 px menu rows; all icons resolve.
JavaScript syntax and whitespace checks pass.


## W101 login

Review [W101-login.html](W101-login.html), based on
[W101-login.dc.html](../W101-login.dc.html). The 380 px column has provider,
email, and phone-code states. All authentication is local simulation: no
credentials are sent, no real provider endpoint is opened, and source QR art
is a nonfunctional review fixture.

Entry uses the source's logo stroke keyframes and dash patterns, corner flight,
per-letter delays (3.45, 3.50, 3.73, 3.78, 3.89 s), 6.5 s rise, and option
fades from 6.6 s. Any page click/key skips directly. Entry plays once per load;
explicit replay and entry-version controls permit review. Reduced motion uses
the final lockup and a 200 ms fade. Signed-in entry shows the rail immediately.

Provider buttons open a local 460 by 620 review window. Parent simulation
controls complete or fail it; Escape closes it without error. Simulated blocked
windows visit the local provider fixture in this tab and return. Browser popup
blocking follows the same fallback. Last-used method is stored locally.

Email offers sign-in/create, show password, Enter submit, and an inline wrong
password state. Forgot/legal buttons emit boundary events. Phone state has the
source's 184 px code and K7 · 4Q match, two-minute timer, simulated scan/approval,
expiry, and renewal. Successful simulation shows signing-in, flies the mark to
the rail, and focuses a minimal dump-field fixture. Complete dump content is
owned by W201.

Browser checks: final column, exact stroke dasharray and per-letter timing,
instant skip, email wrong password, create mode, visibility toggle, Enter,
phone scan/pending/expire/renew/approve, provider failure/retry/Escape, provider
success, local blocked-window redirect/return, signed-in short entry, reduced
motion, and final dump focus. JavaScript syntax and whitespace checks pass.


## W201–W203 capture, filing, and lately

Review [W201-dump-field.html](W201-dump-field.html) for the combined capture
region, [W202-file-it.html](W202-file-it.html) for filing alone, and
[W203-lately.html](W203-lately.html) for history alone. Sources remain unchanged.
All three share local browser fixture state and update across open tabs.

W201 supports thought plus indented notes, raw lists, Enter/Ctrl+Enter drop,
Shift+Enter notes, N focus, Escape blur, selection bold/italic/copy, pasted-list
split/keep, and draft restoration. Pictures enter through picker, paste, or drag;
the crop dialog supports free/fixed ratios, rotation, corner/frame dragging,
keyboard nudges, Enter use, and Escape skip. Offline and first-run controls expose
otherwise hidden states. Drop adds newest entries and offers six-second undo.

W202 preserves source chip geometry and icons, guessed kind until explicit pick,
project multi-pick with Ctrl/Shift, roving arrows, Space/Ctrl+Space, bracket shelf
steps, horizontal wheel/swipe, and current shelf focus. Every-shelf separator,
empty school shelf, shelf pencils, and new-shelf boundary are included.

W203 supports hover actions, X/range selection, bulk copy/drop, keyboard row
navigation, confirmation with keep focused, undo, and background pane tabs.
Context menus support project and kind changes, copying text/link, and drop.
Dragging to project pins moves local entries with undo. Open/beside/agent and
shelf editing emit prototype boundary events; their destination screens remain
owned by their respective templates. History is capped at twenty entries.

Browser verification: thought/note sizing and line breaks; raw three-line count;
drop/undo; pasted list Tab split; multi-project selection; empty shelf and cross-tab
sync; history X/Shift+Down range; bulk confirmation Enter/drop/undo; kind submenu;
Ctrl-click background tab; rotated square crop and attachment. Shared source icons
resolve. Full/reduced motion follows W001 preference or system setting.
JavaScript syntax and whitespace checks pass.

W201/W202 review correction: “to brief” uses a solid border. Thought notes use
a continuous vertical stem with rounded elbow arms, matching the mobile
reference, including empty and wrapped note rows. Verified in the browser.


## W301 shelf

Review [W301-shelf.html](W301-shelf.html), based on
[W301-shelf.dc.html](../W301-shelf.dc.html). The pane keeps source fitted tiles:
112 px minimum, 18 px gaps, 170 px rows; at 1280 px the narrow-rail offset gives
eight 127.75 px tiles. Only the rail's relevant new-project action is included.
Source templates remain unchanged. The home folder uses existing fixture names
from [R31-projects.dc.html](../../mobile/R31-projects.dc.html).

Click or Space opens a folder inline, leaving its art empty and drawing a neutral
loop around the actual cells. Enter opens its folder page; breadcrumb returns.
Ctrl/middle-click opens a background pane tab. Project open/beside and search
emit prototype boundary events; their interiors belong to later boards.

Arrows move roving focus; Alt+Left/Right reorder within folder, pinned, or ordinary
bands. Pointer dragging closes the original gap, shows a lime slot, and permits
folder targets or the page breadcrumb to move projects in/out. New/moved tiles
keep whole art with a 28 px inset fold. Non-folder reordering animates for 200 ms, hover for
100 ms, targets for 120 ms, folder page for 240 ms. Reduced motion follows W001
preference or system setting.

Right-click, ellipsis, and Shift+F10 open project/folder menus. They support local
pinning, shelf moves, edit, project creation, folder release, copying a prompt,
and confirmation/undo for drop. E edits; Delete confirms. The 560 px new/edit
dialog includes source colours and fifteen icons, shelf, optional repo/path,
pinning, custom colour field/hue/hex, SVG tinting, and cropped pictures. SVGs
join the icon row marked as custom. Look choices and fixture changes persist
locally; shelf data updates across tabs. Bracket keys and heading switch shelves;
school exposes the source empty state. Dialogs trap focus and return it on close.

Browser checks: inline folder and folder page; source icons; custom colour/save;
SVG upload and Enter creation; picture crop/nudge/save and focus return; pointer
folder drop/undo; Alt-arrow reorder/undo; shelf move menu/undo; Delete/Enter drop
and undo; empty school shelf; bracket switching; Ctrl-click background folder tab;
breadcrumb drag out/undo; folder route reload; 1280 px eight-column and
800 px five-column layouts. Browser console, JavaScript
syntax, and whitespace checks pass. All data is a local review fixture.

W301 review update: removed the folder close ×; click/Space toggles it. Folder
motion now follows the current mobile app in the primary checkout
(`C:/stuff/brief/mobile/src/features/projects/`), specifically `ShelfCell.tsx`,
`FolderTile.tsx`, `FolderLoop.tsx`, and `shelfLayout.ts`, rather than design-board
or mobile-prototype animation. Opening uses the actual folded origins, 0.58
scale and −7°/3°/−2° rotations, 70 ms per-sheet stagger, 24 px lift over 120 ms,
then 360 ms cubic-out flight. Closing flies back for 360 ms per staggered sheet;
preview sheets return after `360 + (count - 1) * 70` ms and the front returns
over 240 ms. The front scale is 40/48 about its bottom edge; its count stays
unscaled. The neutral loop draws over 280 ms after `120 + count * 70` ms,
using the app’s outline geometry and stroke. React Native’s default timing
curve is sampled directly for lift/front motion. Reduced motion remains instant.

Browser verification for the app-motion port: opening has staggered rotated
0.58-scale sheets; closing retains four noninteractive flying sheets while the
front stays at 40/48 and previews stay hidden. Settled states remove flights and
restore the appropriate front/preview state. Rapid toggle cleanup and reduced
motion pass; no close × control remains and browser console stays clean.


## W302 project

Review [W302-project.html](W302-project.html), based on
[W302-project.dc.html](../W302-project.dc.html). The project column is 640 px
including its 20 px inner gutters. The 300 px figures side scrolls separately;
header toggle, close, and F show/hide it. Source stacked state bar, legend,
kind bars, and desk fixtures remain intact. State totals update with local edits.

Rows expose hover plate, grip, agent/state/more actions, context menu, and
roving focus. Arrows navigate; Enter opens, Ctrl+Enter opens beside,
Ctrl/middle-click adds a background pane tab. S opens the state menu:
Up Next, On It · you, Done, Parked. Needs You and Back are disabled choices
with their agent-owned reason. Manual On It shows you without an agent sweep.
X picks; Shift selection, copy, bulk state/agent/drop, Escape release, and
confirmation with keep focused reuse the overlay interaction pattern.

Up Next reorders with pointer or Alt+Up/Down. Dragging opens a lime slot,
tilts the lifted row 1.5 degrees, and accepts On It or Finished headings.
Finished chooses Done; Shift chooses Parked. Needs You and Back reject drops.
Escape cancels drag. Reflow takes 200 ms; hover 80 ms; target 120 ms. Newly
captured briefs fold their corner for 1.2 seconds. Undo restores local fixture
changes for six seconds. Nothing is sent to an agent or backend.

Click the prompt or press N to expand capture. The approved W201 editor
provides thought/note geometry, connected rounded arms, Shift+Enter notes,
Enter drop, bold/italic keys, selection toolbar, plain-text paste, and draft
persistence. Kind is selectable; project is already brief. Drop lands atop
Up Next; undo restores the expanded draft. Its HTML escaping helper is now
pure so W302 can reuse editor functions without initializing W201 fixture UI.

State, kind, and stream lists reuse the same fixture rows. Filters,
finished contents, project options, answers, debriefs, brief interiors, and
agent chat interiors emit prototype boundary events, remaining with their
own templates. Sections fold through their headings. Source templates stay
unchanged; local browser data persists and syncs across tabs.

Browser checks: S menu and disabled agent choices; user-owned On It/counts;
Parked shortcut; pointer Up Next reorder/undo; pointer drops to On It and
Finished/undo; Alt-arrow reorder/undo; X multi-pick and confirmation Enter/drop/
undo; capture thought/note, kind, drop and expanded draft undo; kind and stream
views; F figures toggle; Ctrl-click background tab; resolved source icons;
independent scroll geometry and W201 shared-editor regression load. Browser
console, JavaScript syntax, and whitespace checks pass.


## W303 board, integrated with W302

Use the W302 view picker → board. [W303-board.html](W303-board.html) enters the
same project preview directly. Source: [W303-board.dc.html](../W303-board.dc.html).
The board shares project rows, state changes, capture additions, undo, context
menus, and bulk actions with list views. Completed/parked source examples seed
only the already-counted finished totals; they do not inflate project figures.

The compact header exposes board view, states/kinds, and project actions. Figures
close on entering board and can be reopened. Lanes are 280 px, spaced 12 px,
24 px from the pane edge, with 40 px heads, independent vertical scrolling,
horizontal scrolling and snap. Lane folds persist per project/axis at 52 px.
Empty lanes keep their head and say “nothing here”.

Drag cards between state or kind lanes. On It assigns you and starts no agent;
Needs You and Back dim and reject drops. X or Ctrl-click picks multiple cards;
dragging one carries their count and moves all together. Moved cards land first
with a temporary folded corner and 200 ms arrival. Escape cancels drag/releases
selection. Arrows navigate lanes/cards; Alt+Left/Right moves across valid lanes,
Alt+Up/Down reorders within a lane. Enter/Ctrl+Enter, S, Delete, Ctrl+C, and
Shift+F10 reuse project actions. Shift+wheel scrolls sideways. Kind lanes display
each card’s state. Source templates remain unchanged.

Browser checks: same-page list/board switching and shared finished counts;
keyboard state move to Done and top insertion/undo; kind move/undo;
two-card pointer drag to On It/undo; Ctrl-click/X selection; remembered Done and
Parked folds at 52 px; empty Back lane; rejected move into Back; kind-board state
labels; clean console. Syntax and whitespace checks pass.


## W304 folder options

[W304-folder-options.html](W304-folder-options.html) enters the existing shelf
with ping expanded. The source board marks option A (tab) as picked; that option
already powers W301. The review entry reuses its actual-mobile-app motion,
neutral loop, count, sheet geometry, and the user's removal of the close ×.
Click/Space toggles the folder. Retired variants are not added as interactive
choices. [Source](../W304-folder-options.dc.html) stays unchanged.

## W401 inbox and W402 filing

[W401-inbox.html](W401-inbox.html) owns the list; [W402-filing.html](W402-filing.html)
opens its filing popover in the same implementation. Sources:
[W401](../W401-inbox.dc.html), [W402](../W402-filing.dc.html).
The 640 px column sits 80 px below the pane strip. Needs You stays first;
To Brief sorts newest, oldest, or by kind. Head menu, S, and rail sort action
change order. Dates and row groups are labelled. Hover exposes open/more next
to the file pill. Arrows, Enter/Ctrl+Enter, Ctrl/middle-click, F, A, X, Delete,
Shift ranges, and Shift+F10 cover pointer and keyboard review. Brief/answer
interiors and new capture emit boundary events to their own prototypes.

Filing opens a right-aligned 340 px popover with its find field focused, source
chips, shelf selector, and active option. Typing narrows; arrows move; Enter
files. No match requires Enter to ask, then Enter again to create on the selected
shelf and file. Escape/typing backs out of confirmation; Escape closes safely.
Tab reaches shelf selection. Multiple picked rows share the same popover and
file together. File actions slide rows right for 200 ms; local counts update.
Six-second undo and Ctrl+Z restore rows and any project made by that filing;
pointer/focus pauses toast expiry. Wide-rail pins accept single/multiple row
drags with count and target highlight; Escape cancels. Relevant rail controls
alone are included to review sort, width, and filing targets.

Small simulation controls expose a Chrome arrival and inbox-clear state.
Arrival slides in for 240 ms, folds its corner, increments count, and offers
Open in its source toast. Clear hides the needs-you dot and shows source copy.
Sorting reflows for 200 ms; hover for 80 ms. Reduced motion follows W001 choice
or system setting. Data stays a local browser fixture and syncs across inbox tabs.

Browser checks: W304 direct entry with ping open and no close ×; W402 direct
entry with focused find and 340 px width; search “so”, arrow to sonar, Enter
file; count change and undo; no-match two-Enter project creation; confirmation
Escape backs out; two-row file popover and undo; two-row drag to Brief pin and
undo; newest/oldest/by-type ordering; arrival toast; inbox clear/restore; Delete
confirmation with keep focused, Enter/drop/undo. Source icons resolve; browser
console, JavaScript syntax, and whitespace checks pass. Source boards unchanged.

Inbox hover review correction: Open uses the source external-arrow glyph,
not the folder-open icon. Open/More use full foreground colour; ellipsis dots
are explicit filled circles so they stay clear at 15 px. Browser checked.

### W403 · answering

Integrated into W401: open “4 choices” or press A on the needs-you row. Pick multiple answers with 1–8, Tab to the note, Ctrl+Enter to send, Escape to keep a saved draft. Wave-off requires confirmation. Question and PC-offline simulations expose the source pager, free-text and queued states. W403-answering.html opens the same sheet directly.


## W501 brief top

[W501-brief-top.html](W501-brief-top.html) follows
[W501](../W501-brief-top.dc.html): a centred 640 + 40 + 300 layout from an
1180 px pane, with the aside stacked below the thread at smaller widths. The
aside stays put on wide panes; the compact header stays visible when reading
stacked sections. Thought editing uses click/E, Enter to save and Escape to
keep the old words; saved edits retain their previous wording in local history.

Any property chip or S opens one popover. Arrows navigate choices; Tab changes
groups; Enter sets a choice; O/D/P set manual state. Needs You and Back remain
agent-driven. R opens the PC/agent picker; Enter hands off a chat beside with
this brief attached. More supports its displayed keys, prompt/link copy,
archive/undo, and drop confirmation. Agent simulation exposes source strips;
manual On It keeps Send to Agent and Done without starting an agent.

Picture simulation shows source gradients for none/one/three covers. Hover
tools, arrows, dots, full view, thumbnails, save/copy, crop, first/remove and undo
work locally. P opens the image picker. Pasted pictures join the cover; file
drop handlers route pictures to the cover or a note according to the hovered
region. Crop controller is shared with W201 while preserving its original
capture behavior. W501's crop Escape keeps the current image. Motion uses
W001's explicit full/reduced choice or system preference: popover 120 ms,
gallery 220 ms, full view from cover 200 ms, action strip 200 ms, hover 80 ms.

This page uses an in-memory fixture. Thread/docs/history interiors, project
navigation, answer and chat interiors emit prototype boundary events for their
own boards; it does not run an agent or write to the application backend.

Browser checks: property keyboard groups and manual On It; edit save/history
count and cancel; More shortcuts; drop defaults to Keep; agent Enter handoff;
all five source strips and Reopen; three-image paging/full view; nested crop
cancel and actual square output; image picker; clipboard paste and undo;
1180 px layout breakpoint without horizontal overflow; stationary wide aside;
compact narrow header; zero reduced-motion transition durations; no console
errors. W201 picker/Skip still returns its image and editor focus; test image
was removed afterward. Native OS file drag was not exercised. Source boards
remain unchanged. JavaScript syntax and whitespace checks pass.


W501 icon review correction: restored the six source More-menu glyphs,
state/agent strip indicators, Chat/Send/Done glyphs, picture Crop/First/Remove
and full-view Save/Copy/Crop tools, tab kind/close controls and Dump rail entry.
The active rail action now uses New Project and the repo card uses Branch,
matching W501. Agent choices and Normal importance stay text-only as drawn.
State chips use their own source glyphs, including Needs You, Back and Parked.
Browser checked all strip states, manual On It, every picture tool, and all
SVG references; no unresolved symbols or console errors. More menu left open.


## W502 brief thread

[W502-brief-thread.html](W502-brief-thread.html) extends the W501 shell with
[W502's thread](../W502-brief-thread.dc.html). Waiting questions open the shared
W403 answer dialog over the brief through the pill, strip, or A. Sending keeps
every option, the selected ticks and note; wave-off confirms and leaves a short
grey record. Question simulation exposes the source settled and empty states.
Inbox retains its own completion behavior through the same answer controller.

Your Lines append through L/click and Enter. Escape leaves the field. Own-line
hover, focus, context menu, arrows, Ctrl+C and Delete cover pointer/keyboard use.
Remove quotes the line in a 420 px dialog with Keep focused; Enter removes and
Escape keeps it. Line Undo/Ctrl+Z remains available until this page is left,
independent of transient toasts. Picture-note picker, paste in the field and
drop routing append an image and focus its caption; Enter keeps words and Escape
leaves the image bare. New lines/notes enter in 200 ms and light for 1.2 seconds;
removal folds in 160 ms. Debrief Read scrolls for 300 ms and lights its 2 px rail
region for 1.2 seconds. Paths emit paired-PC open or copy with Ctrl-click.

Docs expose open/beside/copy/detach on hover/focus. Attach edits in place and
previews the source OAuth article title or a repository path before Enter adds
it. Other URLs retain a hostname/path title; this fixture does not fetch remote
page metadata. Detach/attach have toast undo. Link-drop handlers accept URI-list
payloads. H or History opens its minute rail and folds More in Brief away; saved
wording edits keep their old text there. Gone simulation hides content but keeps
the tab and rail, offering project/dump boundary actions. Chat interiors, remote
PC file opening and navigation remain boundary events for their own boards.

Browser checked: waiting answer draft/reopen/send and record; wave-off confirm;
settled source picks/note; L/Enter append; removal Keep/Escape and context menu;
completed removal/count change and Ctrl+Z after History interaction; line arrows;
picture picker/caption and clipboard picture/bare caption; doc detach and title
preview/reattach; Ctrl+Enter repo handoff without chat shortcut interference;
debrief Read highlight; History fold/restore; Gone with tab retained. Inbox
multi-question send advanced into focused free text and completed with its toast.
Narrow stacked layout has no horizontal overflow. Viewport overrides did not
change the active browser width this run, so wide layout relies on W501's earlier
checks. Native OS file/link drag was not exercised. Source boards unchanged;
JavaScript syntax, whitespace and 300-line module limits checked.

W502 history review correction: source event dots restored—lime for sent/debrief back, amber for the waiting question, neutral grey for other events and edits. Browser computed colors verified against source; timestamps and struck previous wording retain muted colors.

## W601 — chat thread

Centred chat stream with expandable steps, file/diff boundary actions, message
copy/quote, revision-checked edit and checkpoint dialogs, and two-Escape stop.
A small run-state selector exposes approval, question and checkpoint fixtures.
Waiting cards retain picks and notes across paging and tucking. Approval notes
change the primary action to deny; settled actions leave records in the stream.
Sending a reply preserves pending approval/question state. Motion follows W001's
stored preference or the system preference.

This prototype never executes commands or changes files on a paired computer.
The second question reuses W403's provider fixture. Composer controls owned by
W602 emit boundary events; only a local reply field supports this board's flows.

Browser checked: steps/file handoff, quote, approval note and focus preservation,
question multiselect/note/send, tuck/reopen, paging, wave-off, two-Escape stop,
edit choice/confirmation and checkpoint restore. No console errors observed.
Source board unchanged; syntax, whitespace and module line limits checked.

## W602 — composer integrated into W601

W601 now includes W602's composer; W602's URL opens that combined page.
Enter queues during a run and sends when idle. Ctrl+Enter steers immediately;
queued rows support steer, edit, drop and a small menu. Up in an empty field
edits the last queued item. Completing a turn releases the next queued message.
The run-state selector includes turn finished for this local simulation.

Dollar, at and slash open keyboard pickers. Briefs retain source state colors;
Tab switches the other-project fixture. File results include the source session
preview; other files offer a paired-PC boundary action rather than invented code.
Token explanations and hex swatches appear under the field. Access, model,
favourites and effort controls operate locally; the agent stays locked to Claude.
Text drafts and row choices persist locally for this fixture chat.

File selection, paste and drop accept up to ten attachments. Pictures sit above
message text, including after queue/steer. Voice is explicitly simulated: Ctrl+M
shows the waveform, stopping inserts the source draft, Escape discards it, and
neither action sends. No microphone recording, uploads, command execution or
paired-PC changes occur.

Browser checked: queue, Up edit, immediate steer, completion release with pasted
image, image-before-text geometry, dollar selection and other-project Tab,
file preview and insertion, slash insertion, access arrows/Enter, model search,
effort Escape, draft reload, voice stop/discard, and Ctrl+Enter from composer
while approval stays pending. No missing SVG references, horizontal overflow or
console errors in the reviewed viewport. Native OS drag was not exercised.
Syntax, whitespace and 300-line limits pass; source boards remain unchanged.

W602 queue review correction: tray now sits above the text box. Steer, edit, drop and more buttons remain visible, each with its icon. Browser checked tray geometry, icon presence, edit, drop and steer actions.
W602 queue button review: uses the design's outlined 28 px action controls (8 px corners, #1C1F23 fill, #2C3036 border), source later/reply/bin/more glyphs and bordered Ctrl+Enter keycap on hover/focus. Actions remain visible as requested. Browser verified borders, glyphs and keyboard focus.
W602 latest queue review: action borders removed; direct edit button removed. Steer, bin and more remain. Edit remains in more and the empty-field Up shortcut. Browser verified zero action border widths and no direct edit buttons.

## W701 / W702 — chats sidebar and new chat

Combined at W701-chats.html; W702-new-chat.html opens the same page. The 288 px
sidebar keeps Needs You, On It and Lately beside the new-chat panel. Scope,
search titles/messages, row keyboard navigation, context menu, stop-all dialog,
hide/show memory and an unfocusable hidden list operate locally. Shift+A opens
an answer popup without replacing the panel; Tab advances through waiting chats.
The redirect fixture opens the reviewed W601/W602 approval view in the main pane.
Other saved rows show their source title/status; their full histories remain
outside these boards. Beside/worktree/review actions emit boundary events.

The new-chat panel includes source greeting, project/folder pickers, model agent
switching, favourites/search, effort and the shared reviewed composer. Project
fills the folder. An unfamiliar folder asks first and remains amber until the
PC-confirmation simulation. First send becomes the initial turn and adds an On It
row. Offline text survives reload locally and resumes through PC-online simulation;
attachment payload persistence is outside this fixture. Model names shown for
Claude and Codex come from W702. Antigravity's list awaits paired-PC data rather
than inventing models absent from the board.

Small simulation selector covers offline/online, trusted folder, debrief arrival,
from-brief split and race comparison. Race keep/undo changes only this local
preview; no repository files, worktrees or remote chats are changed. Sidebar
rename/archive/delete and answer/stop confirmations likewise use local fixtures.
Voice retains W602's explicit simulation. No backend or agent commands run.

Browser checked: project selection/no project; folder trust dialog and draft kept
while pending; confirmation, Codex model selection and first-send row; answer
popup pick/note/settle; stop-all Keep/Escape; title/message search after inserted
rows; hide/show shortcut; redirect approval embedded in main pane; offline send,
reload and reconnect; race keep/undo; from-brief split. Existing W601 queue still
queues with no direct Edit button or action borders. Final layout has no missing
SVG references, horizontal overflow or console errors. Syntax/whitespace and
300-line module limits checked; source boards unchanged.
W701/W702 review correction: Brief mark now uses the separate sheet/corner/cursor paths and folded-corner transform from W001, in rail and greeting. Needs You rows have no resting fill. Answer uses inline flex with its keycap contained in the button. Chats shell clips the sliding list and app rail stays fixed above it. Browser verified neutral rows, inline keycap geometry, rail x=0 and collapsed main/sidebar edge x=68 with no residual list strip.

## W801 / W802 / W803 — desk, look and pairing

Combined at W801-desk.html. W802-look.html opens its screen state;
W803-pairing.html opens its unpaired state. Source typography, command tiles,
PC figures, job rows, desktop artwork, pairing boxes and control keycaps remain
from these three boards. Wide layout keeps commands/jobs beside screen/builds;
narrow layouts stack the aside. Small simulation selector exposes offline,
internet, this-PC, unpaired/expired, control consent and job outcomes.

Commands run local fixture jobs; Shift+Enter/click opens arguments with recent
values. Output, deploy receipt, rerun, clear, stop and job menus operate locally.
Ask Claude carries the selected job's output into W701's composer without sending.
PC switch/rename, folder trust and forget confirmations use local state.

Look includes watch/ask/control, keyboard palette, full-window hold-Escape exit,
chat beside screen with Ctrl+Enter, local-page width previews, build QR artwork
and phone rotation/navigation fixtures. Pairing accepts fixture K74-Q2X after
normalizing pasted separators; wrong/expired states clear with Escape. Remote
screens, consent, commands, installs and pairing are simulations; no actual PC
access, downloads, clipboard reads or agent execution occur.

Browser checked: arguments/Escape, passing/failing output, receipt, offline job
queue/reconnect, watch/control/keys, full-window hold-Escape, chat split/close,
local-page width, build/phone rotation, pairing wrong/expired/success and F2
rename cancellation. Selected passed-job handoff now shows 42 passed, 1 skipped,
5 lines without a failure draft. Final viewport has no missing icon references
or horizontal overflow. Syntax, whitespace and 300-line limits checked; source
boards unchanged.
W801 review correction: restored source single-line 50 px amber capsule and filled 38 px Open action; project pills retain colored marks and 30 px height; CPU control has its icon and four slot bars; trust action is full-width, 44 px, with dashed outline. Browser checked shapes, icon references and figures toggle.

## W901–W905 — settings together

Combined at [W901-settings.html](W901-settings.html). W902 opens display, W903
questions, W904 branches and commits, and W905 finishing. All five share one
settings list and local browser preferences. Source page and control markup,
Geist fonts, glyph paths, colors and geometry are retained. The list is 260 px;
the page is 640 px. Below 900 px, the section crumb opens the folded list.

Account, language, dump, display, notifications, keyboard, agents, questions,
replies and debriefs, finishing, branches, recipes and rules, devices, night shift
and usage are connected. Search finds individual settings, opens and highlights
them; arrows and Enter select results. Ctrl-click opens a section in another tab.
Ctrl+Enter search and Shift-click section actions emit beside boundary events.

Question level switches source simple/balanced/open previews. Project question
and branch dialogs keep their overrides separate from account preferences.
Branch pieces have live expansion, a clash warning and a keyboard picker;
commit styles rewrite the source examples. Kind order supports pointer drag,
click-to-first and Alt+Up/Down, with local order memory. The keyboard field
filters its source key list. Switches, segments, chip choices, time fields and
inline editors use keyboard focus and local state. Full/short debrief and
passing/failing finishing fixtures remain source previews.

Agent token mint/revoke, session sign-out, password entry, provider link, sample
exports, API-key checks and rule application are browser simulations. No account,
provider, paired PC, filesystem rule or git setting is changed. Password and API
key input values are not saved. Exports contain a small prototype fixture, not
account data. Setup commands and tokens are inert source text; nothing executes.
Rule Enter opens the source file-by-file diff beside the page; Ctrl+Enter applies
only a local fixture row. The list folds away for the split, matching the source.

The digest has PC/API choices, provider choices, masked key works/refused states,
replacement/testing and the exact source payload preview. Notification banners
are local artwork; the prototype never requests browser notification permission.
Small simulation choices expose blocked pings, an offline/unpaired PC, failed
checks, refused API keys and an available web update. Source rows without a drawn
picker or destination emit boundary events (including additional recipe kinds,
keys, model/PC actions and beside navigation). Complete chat and inbox interiors
remain with their reviewed prototypes.

Browser verification (2026-10-25): source geometry and glyph references; simple
question preview and reload persistence; project override isolation/save; branch
clash and plain commit preview; setting search and row highlight; key filtering;
kind Alt+Up/Down ordering; token mint; rule diff and Ctrl+Enter local apply; digest
works/refused and payload dialog; blocked notifications; no horizontal document
overflow or console errors in the review viewport. Narrow folding and native
pointer drag remain source/code checks, not physical-device verification.
JavaScript syntax, whitespace, module limits and unchanged source boards checked.

Next source sequence: W1001–W1003 search. No implementation task list yet;
search, outside capture, extension and menu boards still await prototypes.

## W1001–W1003 — search, filters and asking together

Review [W1001-search.html](W1001-search.html) for the combined search page.
[W1002-filters.html](W1002-filters.html) opens the source glitch/idea + week
preset; [W1003-more-search.html](W1003-more-search.html) opens the source answer.
All three use the same source fixtures, filter state, URL and local recents/order.
Source boards remain unchanged. The search column is 720 px, field 48 px with
14 px corners, and filter chips 32 px. Source row glyphs, project marks, matched
line rules, settled dimming, folded selection corners, menus and answer geometry
are retained. A 90 ms ring tracks keyboard focus; filter entry uses 180 ms and
popovers 120 ms. Motion respects the existing W001 review preference and reduced
motion. Narrow views keep the same field and rows with scrolling chips/key hints.

Search covers the supplied source titles, lines, chats, debriefs and attachment
excerpts. Presets include redirect/redir, callback, sol, sesion guard, redirct,
callback url and the source web-redirect question. Generic words, quoted phrases
and excluded words search the known fixture corpus. The boards show partial
result snapshots: drawn preset totals are retained rather than inventing unseen
rows. No account data, actual document indexing or OCR service is queried.

Project, kind, state, changed/made time, date bounds and content type controls
narrow together. Popover counts use the query and other filters. Arrows, Space,
Enter, Escape, chip Backspace and removal buttons work. Typed in:, kind:, is:,
changed:, made:, before:, after: and from: become the same chips; suggestions
accept Tab, and empty-field Backspace returns a filter to editable text. Typed
filter text keeps the source lime mono styling with a plain-text editable field.
The syntax help, typo correction/literal override and close-match underline are
included. URL filters restore on reload; result order persists locally.

Recent searches preserve scope and support individual forgetting/clear all.
Result keys navigate, expand/fold supplied matching lines, pick/range-pick and
open here/beside. The source three-line callback example expands fully. Additional
matches whose text is not drawn emit a boundary event. Selection offers copy,
local state/move/drop, confirmation and six-second undo. Captures and kept answers
are local fixture records. Complete agent handoff, brief editing, attachment
opening and additional project interiors stay at their own board boundaries.

Ctrl+Enter opens the source brief excerpt beside search; its compact three-chip
header, pane tabs, follow/swap/close and short key footer match the split drawing.
Enter opens the excerpt here; browser Back restores the query and result scroll.
Other results open their supplied source excerpts, without fabricated interiors.

Rather ask?/Alt+Enter switches to a local reading/streaming answer fixture. Escape
stops it. Numbered citations open the supplied source excerpts; focus/hover lights
the associated numbers. Copy, keep as a brief and follow-up handoff operate locally.
The PC-offline simulation waits until reconnect or the simulated key alternative;
its timer cannot complete the answer while it waits. No AI/provider call, API key,
agent command, installation or remote PC access occurs.

Browser verification (2026-10-25): entry points, source appearance, kind multi-pick,
Tab typed-filter completion and colors, chip removal, matching-line arrows,
range selection, confirm/drop/undo, document/picture/PDF filters, typo/literal
empty state, reading/answer, offline wait, split pane and browser Back. Layouts
were visually checked at the normal review width and in 800/420 px browser
iframes. Geometry/icon references and browser logs checked at normal width;
physical touch and native document drag were not exercised. JavaScript syntax,
no-undefined/unused-variable lint, whitespace and all new module limits pass.

Next source sequence: W1101–W1103 capture/outside/extension. Implementation task
list remains deferred until the remaining capture and menu boards are complete.


## W1101 — quick capture

Review [W1101-capture.html](W1101-capture.html). W1101 alone covers quick dump
over the supplied brief/inbox backgrounds. Source boards remain unchanged.
The modal retains the source 640 px width, 76 px top, 22 px corners, source
colors, glyphs, project marks, kind chips, attachment cards and keyboard hints.
Opening/folding uses 140 ms; the file zone uses 120 ms. Existing full/reduced/
system motion preference applies. Narrow layouts were visually checked at 420 px.

Shift+N outside a field opens quick dump. Escape saves its draft and restores
focus; plain N hands off to the existing dump prototype. Enter drops, Shift+Enter
adds notes, and Tab reaches filing. Arrow keys move through project/kind choices;
Ctrl/Shift supports project multi-pick. One brief/one each supports Alt+1/Alt+2.
Explicit kinds replace the guessed label. The source six-second toast supports
Undo and Ctrl+Z, with its timer paused while hovered or focused.

Plain text and links pasted outside fields open capture; ordinary field paste
stays ordinary. Image paste attaches locally. Link metadata uses the source
auth0 fixture or the pasted hostname/path; no remote metadata request occurs.
Picture removal and the existing crop dialog work, including focus return after
crop. The source gradient picture is generated locally for the sample; the
three-file simulation retains the source names/sizes as fixture metadata.

Drafts, attachment Blobs and capture records use local IndexedDB. Offline drops
remain waiting across reload; reconnect processes them in creation order with
stable IDs. Nothing is sent to an account, provider or paired PC. File drag
handlers expose the source zone, ghost, count and outlined project pins. Dropping
onto a pin files directly without opening the dialog and preserves its draft.
The simulated zone/pin release provides a browser-review path for these states.

Escape closes the native modal before using the small simulation selector for
online/offline, link, picture, three files or file-drag states. Source project
and inbox backgrounds switch locally. Other shelf, brief and application
interiors emit boundary events or use their existing prototypes; W1102 and
W1103 remain outside this unit.

Browser verification (2026-10-25): source geometry and icon references, keyboard
filing, Escape/Shift+N draft restoration, drop/undo, real text/link clipboard,
one-each grouping, picture crop/focus, simulated pin filing, two waiting drops
persisting across reload and reconnect, normal/420 px appearance, overflow and
console checks. Native OS file picker, physical file drag and touch were not
exercised. JavaScript syntax, undefined/unused-variable lint, whitespace and
all new module limits pass.

W1102 outside-capture UI is scrapped by user decision; skip its prototype.
Continue with W1103 extension, then W1201/W1202 menus.
Implementation task list remains deferred until all web boards are complete.


## W1103 — browser extension

Review [W1103-extension.html](W1103-extension.html). W1102 outside-capture UI is
scrapped and intentionally has no prototype. This decision is recorded in an
HTML comment in the head of both W1103 source and prototype. The source's only
change is that requested comment; its design markup and styles are untouched.

The extension popup retains its source 400 px width, 16 px corners, 14 px inset,
56 px words field, 30 px chips and 42 px drop button. Source toolbar, article,
link card, selection quote, browser-menu artwork, dropped and signed-out states
are extracted unchanged. Source geometry includes the 38 px shelf-label row.
The picture capture uses the same supplied callback-figure artwork. It is a
local fixture reference, not an actual captured image or page scrape.

Toolbar click or Alt+Shift+B opens capture with focus in the words. Enter drops;
Shift+Enter adds notes. Tab reaches filing, then kind; arrows change choices.
Project starts unpicked, while kind has its source guessed label until chosen.
Escape keeps the draft for reopening/reload. Link removal works. Right-click
the source figure for its picture menu, or article text for the selection menu.
The small simulation selector exposes these menus and signed-out/offline states.
Only the supplied selection quote and figure are captured by this prototype.

Drop records persist locally with stable IDs. Offline records wait across
reload and reconnect processes them in creation order. Dropped artwork swaps
in 160 ms; the source bar runs four seconds before closing. Hover/focus pauses
it for review. Undo/Ctrl+Z removes the local record and restores its draft.
Existing motion preferences and reduced motion apply. No browser extension,
account connection, installation, external upload or remote PC action occurs.
Sign in, open it, shelf choice and other browser-menu items emit named boundary
events; they do not fabricate destinations. Getting the extension remains the
existing settings → dump → outside the app row in W901–W905, with no installation.

Browser verification (2026-10-25): source appearance and geometry, keyboard
project filing, Escape/Alt+Shift+B draft restore, drop/Ctrl+Z, quote/picture menus,
native right-click on the fixture figure, signed-out draft across reload,
four-second auto-close and an offline drop surviving reload then landing once
on reconnect. Normal and 420 px layouts visually checked. Geometry, SVG
references, document overflow, console logs, JavaScript syntax, lint, whitespace
and the under-300-line module cap checked. Actual Chrome/Edge extension APIs,
authentication and browser-wide shortcuts remain local prototype boundaries.

Next source sequence: W1201/W1202 menus. Implementation task list remains
deferred until those remaining web boards are complete.


## W1201/W1202 — shared menus and placement together

Review [W1201-menus.html](W1201-menus.html) for the combined prototype.
[W1202-menus-in-place.html](W1202-menus-in-place.html) opens the message fixture.
The small review selector switches among all 21 source target menus and seven
in-place contexts: tab, pin, line, message, picked rows, keyboard filing and an
editable field. One menu is shown at a time; source boards remain unchanged.

Source menu HTML, target heads, action order, glyphs, shortcut badges, disabled
reasons and destructive separators are retained. Exact source CSS uses a 16 px
radius, 6 px inset, 36 px rows, 10 px row corners and 100 ms opening without a
slide. Inline source menu widths remain content widths, with source padding and
border added. Source backgrounds are excerpts, not replacement chat/project
implementations. The target keeps its 2 px lime ring while the menu is open.

Right-click, ellipsis, Shift+F10 and the menu key open the shared component.
Keyboard opening sits 6 px below its target. Arrows/Home/End, first-letter jump,
Enter, one-layer Escape and focus return work. Roots flip left/up at an edge;
side pages overlap their source row by 6 px and flip left when necessary.
Oversized menus scroll inside with their head sticky. Disabled rows remain
focusable, expose their amber reason and do not activate. Editable fields keep
the browser's context menu. The supplied typo field is a real textarea, not an
imitated spelling menu.

State and edit-from-here side pages reuse their source drawings. Kind, filing,
project/shelf and worktree choices use existing fixture names and the same
component. Choices record a local action receipt with undo; they do not mutate
production records. Source Ctrl/Shift/X picked-row controls preserve folded
corners; right-clicking an unpicked row releases the previous group. Source
multi-pick remains a local demonstration, not a production selection store.

Text/code/command clipboard actions use supplied fixture content; unavailable
logs, picture payloads, prompts and external doc destinations emit boundary
events. Inline thought/line/rename edits demonstrate local focus/commit/cancel.
Rose actions use the existing W004 confirmation with keep focused, then create
a local receipt and six-second undo. The complete brief/line/doc/picture/agent/
worktree/tab/command operations emit named boundary events for their own
surfaces. No installation, command, real file operation, Git merge, remote PC
access or production record mutation occurs. Motion uses the existing W001
preference and reduced-motion setting.

Browser verification (2026-10-25): all 21 menu variants/headings within viewport,
source glyph references and geometry, state and message side pages, left flip,
one-layer Escape/focus return, destructive keep focus/confirm/Ctrl+Z, picked
source shapes, Shift+F10 and first-letter filing focus, disabled Enter ignored,
real field right-click without a Brief menu, and filing choices. A 420×420 px
iframe verified upward placement, internal scrolling and sticky title through
End-key focus. Normal-width console/overflow checks, JavaScript syntax, lint,
whitespace and under-300-line modules pass. Physical touch, OS spelling contents
and real host/file/worktree integrations were not exercised.

All active web boards now have prototypes. W1102 is retired, not pending.
[Web implementation tasks](../IMPLEMENTATION-TASKS.md) follow the mobile
checklist structure, link every active source/prototype and preserve the
reviewed corrections and production/integration boundaries. Tasks stay unchecked.

### W1202 message target correction

Replaced the source-board coordinate overlay with the actual message bubble as
the context target. The message uses the source target width, wraps its complete
text and reserves ellipsis space. The ring follows the bubble's own corners and
height; keyboard/ellipsis placement stays 6 px below its measured bottom.
Browser checks: full text without clipping, bubble-bound ring, submenu/Escape
focus return, ellipsis reopen and clean console. Source board unchanged.
