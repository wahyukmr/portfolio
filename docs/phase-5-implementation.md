# Blueprint Phase 5 — 3D and Motion Hardening

**Status:** First implementation candidate prepared — 2026-12-08; owner quality gate and browser review pending \
**Decision record:** Proposed ADR-013 in `decision-log.md` \
**Predecessor:** Phase 4 closed by owner confirmation on 2026-12-08.

## 1. Blueprint scope

Phase 5 is limited to the blueprint requirements: isolate one hero scene from page content; provide WebGL/context-failure fallback; implement a consistent reduced-motion policy; remove unnecessary continuous rendering/preloading after measurement; optimize model/texture load; and verify low-power/mobile behavior. The portfolio does not become a full-screen 3D experience.

## 2. Current candidate design

A procedural **signal sculpture** sits in the secondary column of the Home hero. It uses a faceted central icosahedron, three thin orbital rings, and a few small nodes. Its role is visual texture and a restrained expression of connected systems; it does not carry information needed to understand the page. The first milestone is intentionally static: no perpetual rotation, pointer-driven motion, or GSAP timeline is added before the static WebGL lifecycle and fallback have been verified.

No external model or texture is loaded. Geometry is created in the Canvas scene module. The fallback is a small SVG composition with the same visual grammar.

## 3. Component and loading boundaries

- `HeroVisual` is a DOM-only wrapper used by `home.tsx`. It owns the inline SVG fallback, `IntersectionObserver`, media-query eligibility, dynamic import, and an error boundary.
- `HeroSceneCanvas` imports R3F and Three.js. It is reached only after the wrapper is eligible and the hero visual approaches the viewport.
- The fallback stays visible until the Canvas lifecycle guard confirms a usable WebGL context. Import/render errors and `webglcontextlost` switch back to the fallback.
- The parent wrapper has `aria-hidden=true`; this scene is decorative and must not add keyboard stops or screen-reader noise.
- The scene must never gate hero copy, navigation, primary CTA, or project content.

## 4. Performance and motion policy

| Policy         | Candidate setting                                              | Reason                                                                  |
| -------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Eligibility    | `min-width: 64rem`, fine pointer, no reduced-motion preference | Avoid Canvas on mobile, coarse pointer, and reduced-motion environments |
| Loading        | `IntersectionObserver` with `rootMargin: 160px`                | Do not download the scene chunk until it is near the viewport           |
| Renderer       | `frameloop="demand"`                                           | Static scene does not need a permanent frame loop                       |
| Pixel ratio    | `[1, 1.25]`                                                    | Bound fragment workload on high-DPR displays                            |
| GPU preference | `low-power`                                                    | Prefer lower power use for a decorative visual                          |
| Shadows        | Off                                                            | Avoid shadow-map cost not needed by the composition                     |
| Drawing buffer | `preserveDrawingBuffer: false`                                 | No scene screenshot/readback feature requires a preserved buffer        |
| Animation      | None in this milestone                                         | No `useFrame`, autoplay rotation, GSAP timeline, or scroll hijacking    |
| Preload        | None                                                           | Scene contains no external models/textures                              |

The reduced-motion media query prevents WebGL initialization and retains the static SVG. If the user changes the media query or viewport while the page is open, the wrapper unmounts Canvas and returns to the static state.

## 5. Legacy asset audit

The active source had no references to any of the 24 files under the former `public/models/` and `public/textures/` trees. Together they occupied 8.47 MiB. They were moved to `archive/legacy-3d-assets/`, with an archive README, rather than deleted. Since they are outside Vite's `public/` directory, they are no longer part of the public deployment output. The current scene does not reuse them.

Do not delete the archive or copy assets back to `public/` without inspecting licensing/provenance, visual relevance, geometry complexity, texture sizes, and the actual scene requirement.

## 6. Verification status

**Statically reviewed:** dynamic import boundary, media-query/IntersectionObserver gating, fallback persistence until ready, error boundary, context-loss listener, demand rendering, DPR cap, low-power renderer preference, no `useFrame`/preload, and archive path. React Three Fiber Canvas API exposes `fallback`, `frameloop`, `dpr`, `gl`, and `onCreated`; WebGL's `webglcontextlost` event is attached directly to the canvas because the event does not bubble.

**Not yet verified:** the candidate has not run the owner's full `npm run check`; no real desktop browser render, WebGL-disabled simulation, context-loss simulation, network waterfall, or CPU/GPU profile has been performed in this environment.

## 7. Owner verification checklist

1. Run `npm run check` on Node.js `24.22.1` / npm `11.19.1`.
2. At desktop width (at least 1024 CSS px) with reduced motion off, verify the scene appears and does not compete with the headline or working-principles text.
3. Inspect the Network panel. The lazy scene bundle should be requested only when the hero visual approaches the viewport. No archived GLB/FBX/MP4/texture should be requested.
4. At mobile width and with a coarse pointer, verify the SVG fallback remains and no Canvas chunk is requested.
5. Enable `prefers-reduced-motion: reduce`; verify the SVG remains and Canvas is not initialized.
6. Disable WebGL / use a browser or environment without WebGL; verify the fallback remains and all content/navigation work.
7. Simulate context loss using the `WEBGL_lose_context` extension and verify the Canvas unmounts while the SVG fallback returns.
8. Inspect browser console for R3F, WebGL, hydration, or accessibility warnings.
9. Observe CPU/GPU usage on a lower-powered device. No performance improvement is claimed until a comparable measurement exists.

## 8. Exit criteria

Phase 5 is not complete until the portfolio remains complete with WebGL unavailable, reduced motion enabled, or scene initialization/runtime failure; the Canvas is not permanently rendering when idle; the legacy asset payload is not loaded; and desktop/mobile behavior has been observed.
