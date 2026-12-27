# Styles architecture

`app.css` is the single stylesheet entrypoint. It imports Tailwind, shared theme tokens, base rules, and page/component modules in cascade order.

## Modules

- `tailwind-setup.css`: Tailwind plugin and the class-based dark-mode variant.
- `tokens.css`: font faces, Tailwind theme tokens, and semantic application variables.
- `base.css`: document-wide defaults and View Transition root behavior.
- `hero-scene.css`: static illustration and persistent WebGL host.
- `navigation.css`: desktop floating navigation and mobile tab bar.
- `motion.css`: shared reveal transitions and entrance-motion primitives.
- `home.css`: Nexus Operator hero and Home selected-project grid.
- `reflow.css`: intrinsic sizing and large-text wrapping safeguards.
- `project-index.css`: project listing and reusable project cards.
- `case-study.css`: long-form case-study page.
- `about.css`: About page.
- `site-chrome.css`: contact call-to-action and footer.
- `responsive.css`: cross-page breakpoints, safe areas, and narrow-screen layout changes.
- `accessibility.css`: reduced-motion and forced-colors behavior.

## Conventions

1. Put design values and shared dimensions in `tokens.css`; avoid introducing one-off global tokens for a single declaration.
2. Put element defaults in `@layer base` and page/component selectors in `@layer components`.
3. Tailwind utilities are intentionally later in the cascade and can override component styles. Do not duplicate component-owned spacing, color, or sizing utilities in JSX unless an explicit utility override is intended.
4. Keep page-specific selectors in their page module. Use `responsive.css` for cross-page breakpoint overrides; keep local component breakpoints beside that component when they are intrinsic to its layout. `motion.css` contains reusable motion behavior, while `accessibility.css` owns user preference overrides.
5. Use `minmax(0, 1fr)` for shrinkable grid tracks and `min-width: 0` for grid/flex children. Fix the overflowing layout at its source; do not mask it with `overflow-x: hidden` on the document.
6. Every multi-column page grid needs a narrow-screen single-column rule. Keep the Home and Projects grids covered by the same mobile breakpoint.
7. Respect `prefers-reduced-motion` and `forced-colors`. Do not rely on animation alone to reveal important content.
