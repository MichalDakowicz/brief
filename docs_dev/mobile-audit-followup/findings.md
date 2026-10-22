# Findings

- At the original checkpoint, the starting branch was codex/r32-project with uncommitted capture and project work; those exclusions remain historical context.
- R01 specifies repeat-tap scroll, focus ring (2 px lime with a gap), slot labels and desk status on hold, 140 ms action transition, 1.4 s flip label.
- Navigation currently recreates the route on every root tap, accidentally coupling scroll reset to route identity. Page has no explicit repeat-tap signal.
- Held slot labels do not expire; desk hold opens a PC menu instead of showing status. Focus ring and action transition are missing.
- Full audit still includes external setup, physical acceptance and deferred host/MCP dependencies. A passing build cannot close those rows.

- Navigation now distinguishes repeat taps from route changes. Four reducer regressions cover every root, detail-to-root, pairing exit and back behavior.
- Added timed labels, focus rings and a 140 ms action crossfade. Reduced-motion preference remains conservative until loaded.
- Reference review found Desk action should open new chat with a paired PC; corrected alongside Chats waiting-count badge.
- Initial TypeScript discriminant used a combined union variant; split it into distinct variants for proper narrowing. Initial icon animation violated hooks lint; switched to render-time prop adjustment plus layout-effect animation.
- Android device disconnected after interruption. Native interaction acceptance is pending; no current APK/device claim.

## Continuation findings

- DataContext is already exported: a dedicated fixture entry can supply in-memory data without scratch source copies or resolver interception.
- Web pointer focus needs :focus-visible filtering. Translated-offscreen controls need explicit aria-hidden and disabled state to leave keyboard tab order.
- A held durable outbox batch can support capture/file/archive undo as well as destructive drops. Undoing a new capture must also remove later queued edits to its new child rows.
- Native modal sheets cover sibling toasts; countdown must pause while covered.
- The drawn grabber used a negative child margin outside its parent hit bounds. Moving the margin to the responder and capturing the drag made native swipe dismissal work.
- Current native crash record belongs to an older R8 mapping; preserve that distinction from current-process error checks.
