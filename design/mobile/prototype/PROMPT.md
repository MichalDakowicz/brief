# Design template prototype prompt

Create compact, interactive HTML prototypes from the design templates in
`<source-folder>`. Save them in `<source-folder>/prototype/`, using the original
template names without the `.dc` suffix. Start with one template unless I ask
for more, so I can review the approach before it is applied to the rest.

- Keep each prototype focused on the component or region that its source
  template owns. Include only the relevant elements, visual states, and
  interactions shown or specified in that template.
- Preserve the original colors, typography, icons, spacing, and geometry.
  Reduce the space needed to review the design by switching between states in
  one preview instead of repeating static examples across a large board.
- Do not add invented screen content, decorative device frames, dashboards,
  explanations, duplicate navigation controls, reset buttons, or other UI
  that is unnecessary to review the component.
- Leave content and flows owned by other templates to their own prototypes.
  For example, a navigation prototype should not build a chat interior just
  because the source board illustrates where navigation disappears.
- Make states directly changeable through the component whenever possible:
  navigation taps change selection, toggles switch modes, and sort actions
  cycle their defined options. Do not duplicate these actions in a side panel.
- Add only small, clearly labeled side controls for states the reviewer cannot
  easily trigger through the component itself, such as simulated live activity.
  Keep these controls to the minimum needed for the component's scope.
- Preserve relevant focus, pressed, hold-label, and reduced-motion behavior.
  Do not expand the prototype into unrelated screens or backend functionality.
- Keep the implementation easy to read and edit: formatted HTML, CSS, and
  JavaScript; meaningful names; small functions; explicit state; and minimal
  dependencies. Do not minify or compress code just to reduce file size.
- Leave the source templates unchanged. Check the prototype's appearance and
  interactions in the Codex browser, keep the preview visible while working,
  refresh it after changes, and leave it open for review.

Treat the source as the visual reference and these instructions as the scope
for the prototype. Prefer the smallest faithful implementation.
