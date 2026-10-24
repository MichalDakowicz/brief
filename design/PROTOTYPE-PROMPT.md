# Design template prototype prompt

Create compact, interactive HTML prototypes for brief from the design templates
in `design/<type>/`, where `<type>` is the app surface being worked on, such as
`mobile`, `web`, or `desktop`. Save each prototype in
`design/<type>/prototype/`, using the original template name without the `.dc`
suffix. For example, `design/mobile/R01-nav-islands.dc.html` becomes
`design/mobile/prototype/R01-nav-islands.html`. Start with one template unless
I ask for more, so I can review the approach before it is applied to the rest.

- Keep each prototype focused on the component or region that its source
  template owns. Include only the relevant elements, visual states, and
  interactions shown or specified in that template.
- Preserve the original colors, typography, icons, spacing, and geometry.
  Follow the source surface's layout and input behavior: touch on mobile,
  pointer and keyboard on web or desktop. Do not turn every preview into a
  phone layout or borrow components from another surface unless specified.
  Reduce the space needed to review the design by switching between states in
  one preview instead of repeating static examples across a large board.
- Do not add invented screen content, decorative device frames, dashboards,
  explanations, duplicate navigation controls, reset buttons, or other UI
  that is unnecessary to review the component.
- Leave content and flows owned by other templates to their own prototypes.
  For example, a navigation prototype should not build a chat interior just
  because the source board illustrates where navigation disappears.
- Make states directly changeable through the component whenever possible:
  navigation clicks or taps change selection, toggles switch modes, and sort actions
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
- Once all designs in the selected `design/<type>/` folder have completed
  prototypes, create an implementation task list in that folder. Base it on
  the finished prototypes and review decisions, linking each task to the
  relevant designs and prototypes and covering the required states,
  interactions, and integration work.

Treat the source as the visual reference and these instructions as the scope
for the prototype. Prefer the smallest faithful implementation.
