# Web prototypes

Review [W001-rail.html](W001-rail.html), based on
[W001-rail.dc.html](../W001-rail.dc.html) and
[the prototype prompt](../../PROTOTYPE-PROMPT.md).

W001 rail and W002 palette are ready for review. Continue one template at a time. Source templates remain unchanged. No implementation task list
is due until all web prototypes are complete.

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
