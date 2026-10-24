# W001 web rail prototype

Review [W001-rail.html](W001-rail.html), based on
[W001-rail.dc.html](../W001-rail.dc.html) and
[the prototype prompt](../../PROTOTYPE-PROMPT.md).

This is the first web prototype, held for review before applying the approach to
other templates. Source templates remain unchanged. No implementation task list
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
