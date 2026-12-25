# Apply Nexus Operator Hero Polish — 25 December 2026 (Revision 2)

This patch was generated against the exact working tree supplied in `portfolio(4).zip`:

- Branch: `chore/obsidian-precision`
- Captured HEAD: `912e7ced0a384d27388232b9abda4b7120ab7583`
- The supplied tree already contains uncommitted Part 7 and scene-refinement changes. This patch is incremental and does not replace those changes.

## Included changes

- Replace full rigid Connected Core rings with restrained broken elliptical sweeps, sparse signal tracers and a small shared precession.
- Enlarge the four existing procedural technology artifacts while keeping them behind the operator and on the shared slow orbit.
- Widen the persistent Canvas horizontally while preserving its center and height, giving the character's hands room beyond the visual card without changing the waist-up vertical framing.
- Keep a successfully created renderer in `ready` state while Home is inactive, so returning to Home does not show the outer SVG fallback again. The persistent host still hides while away from Home, and its scheduler remains paused.
- Add unit and Playwright assertions for overscan geometry and fallback persistence.
- Update the implementation notes and continuation handoff.

## Apply

From the root of the repository represented by `portfolio(4).zip`:

```bash
git status --short
git apply --check nexus-operator-hero-polish-2026-12-25-rev2.patch
git apply nexus-operator-hero-polish-2026-12-25-rev2.patch
```

Do not re-apply the earlier `nexus-operator-hero-polish-2026-12-25.patch`. Do not use `git apply --3way`, `--reject`, `git reset`, or `git clean` to force this patch.

## Verify

Use the repository-pinned toolchain (Node.js `24.22.1`, npm `11.19.1`):

```bash
npm run check
npm run profile:performance
```

The preparation environment used Node.js `22.16.0`/npm `10.9.2` and did not contain the repository dependencies or a working WebGL browser. Static syntax, isolated helper typecheck/runtime assertions and patch applicability were verified there; full Vitest, ESLint, Prettier, production build, Playwright and visual acceptance remain to be confirmed on the local repository.
