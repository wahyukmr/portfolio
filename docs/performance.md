# Performance

This document records implementation constraints and observed measurements. A local browser profile is diagnostic evidence, not a field Core Web Vitals report or a physical-device benchmark.

## Performance priorities

The Home page must expose its positioning, navigation, and project links without waiting for WebGL. The hero scene is decorative progressive enhancement. The SVG fallback remains useful on its own, and all meaningful copy/actions stay in ordinary DOM. Project content is generated before build so the browser consumes prepared records rather than parsing localized Markdown at runtime.

## Hero scene loading strategy

`HeroVisual.tsx` provides the stable Home anchor and SVG fallback. `PersistentHeroSceneHost.tsx`, mounted in `LangLayout` outside the route `Outlet`, lazy-loads the Canvas when the anchor approaches the viewport. The primary pointer is not an eligibility gate; a fine pointer only enables subtle cursor response.

The adaptive policy is:

- Desktop, tablet, and phone can use 3D when their capabilities allow it.
- Viewports up to 1024 CSS pixels use the constrained quality profile. Portrait orientation moves the camera back to preserve the operator's framing.
- `prefers-reduced-motion`, Save-Data, a 2G/slow-2G connection, `deviceMemory <= 2`, or `hardwareConcurrency <= 2` keeps the static SVG.
- Missing WebGL, Canvas initialization failure, renderer failure, or context loss uses the explicit `fallback` state.
- `navigator.onLine` is not used as a gate: scene code and the GLB are same-origin local assets.
- IntersectionObserver and ResizeObserver are progressive enhancements. When the required intersection observer is missing or fails, the static illustration remains visible.

The host follows the Home visual anchor and keeps a healthy Canvas mounted across Home/Projects navigation. Away from Home, the Canvas is hidden and the demand-render scheduler pauses; returning to Home reuses the same renderer/context while it remains healthy. The cached WebGL capability probe releases its temporary context with `WEBGL_lose_context` when available.

The scene uses `frameloop="demand"` and a shared scheduler: 24 FPS for constrained scenes, 30 FPS for compact standard scenes, and 36 FPS for wider standard scenes. It pauses when Home is inactive, the visual leaves view, or the document is hidden. Individual `useFrame` callbacks only update transforms; they do not create independent timers or invalidate the renderer.

DPR caps are `[1, 1.35]` for constrained scenes and `[1.15, 1.75]` for standard scenes. The renderer uses no shadow maps or post-processing. Lighting is deliberately restrained so it does not wash out the character's authored PBR material. Rose Signal (`#ff4da6`) is the primary structural accent; Cyber Cyan (`#38bdf8`) is reserved for selected rim and node highlights, with muted violet as a supporting tone.

## Operator model

The active local model is **Sci-Fi Cyborg Character by HypJo**:

- Source: <https://sketchfab.com/3d-models/sci-fi-cyborg-character-91f2c3da0a0648b7b371b4d9ff584e9f>
- License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Runtime path: `public/models/nexus-operator.glb`

The checked-in optimized GLB is 527,316 bytes with 10,328 triangles, one mesh, one material, two embedded 1024 × 1024 WebP images, and no external resource requests. Its runtime extensions are `EXT_meshopt_compression`, `EXT_texture_webp`, and `KHR_mesh_quantization`. `OperatorModel.tsx` configures `MeshoptDecoder`; the current Three.js GLTFLoader supports the other two extensions.

The Sketchfab listing describes a rigged model, but the optimized GLB contains no `skins` or `animations`. The current runtime asset is a static mesh with restrained object-level transform motion; it does not perform skeletal animation. The runtime loader centers and scales the mesh and applies a very slight Rose Signal tint while retaining authored roughness, metalness, and emissive settings. Full asset details and change notes are in `public/models/ATTRIBUTION.md`.

The procedural operator remains the loading/error fallback if the local GLB is absent or cannot be loaded. The scene does not use a remote Sketchfab viewer or third-party runtime asset URL.

## Connected Core and technology artifacts

The visual structure behind the operator combines the CSS stage grid with a low-opacity Three.js grid, two restrained structural rings, a sparse wireframe cage, four connectors, and four signal nodes. It restores the earlier Connected Core concept without returning to its denser ornament set.

Four small procedural artifacts sit around the operator: React atom, TypeScript monolith, Vite prism, and Node/System core. They are geometric forms rather than square logo slabs or 512 × 512 CanvasTexture labels. Their movement shares the scene clock, uses low-amplitude harmonic offsets and damped transforms, and does not spin a full orbit around the character. No additional GLB or texture download is needed for them.

## GLB audit and budgets

`scripts/lib/glb-budget.mjs` uses an explicit extension allowlist rather than a denylist. The current supported list is `EXT_meshopt_compression`, `EXT_texture_webp`, and `KHR_mesh_quantization`. Unknown extensions fail strict verification until they are reviewed and tested against the actual GLTFLoader runtime. The audit also requires embedded title, author, source, and license metadata; missing numeric measurements or metadata are not treated as a pass.

| Metric                          |                                       Budget |
| ------------------------------- | -------------------------------------------: |
| GLB file size                   |                                        5 MiB |
| Triangles                       |                                       12,000 |
| Meshes                          |                                           16 |
| Materials                       |                                           12 |
| External buffer/image resources |                                         None |
| Runtime extensions              |                      Explicit allowlist only |
| Attribution                     | Title, creator, source URL, license required |

Run `npm run report:hero-model` for a report and `npm run verify:hero-model` for the strict gate. A passing static audit does not prove that the model is framed correctly or visually compatible with the scene; the rendered result must still be checked in a browser.

## Performance profile interpretation

The profiler runs three fresh-context samples for desktop and mobile across Home, Projects, and a project detail route. It records navigation timings, observed LCP, CLS, long tasks, same-origin transfer observations, Canvas state, and the local model request. `modelRequestDurationMs` is the Resource Timing request duration only; it does not measure GLB parsing, decoder work, GPU upload, or the first frame in which the model is rendered.

Local transfer bytes are not CDN-compressed production transfer. LCP is observed within a fixed post-load settle window and is sensitive to browser scheduling and the local environment. Compare repeated medians, and do not attribute an LCP change to the GLB unless the route actually requested the model and the measurements support that explanation.

A production Deploy Preview and physical desktop/tablet/Android runs are still required before describing the scene as production-verified. In particular, verify actual frame cadence, battery/thermal impact, GPU use, context-loss recovery, orientation changes, and model visibility on lower-powered hardware.

## Historical observations

The following values belong to earlier source snapshots and are retained only as historical context. They are not a current performance baseline for the HypJo GLB or the adaptive scene:

| Observation                             |                                   Recorded value | Limitation                                                                          |
| --------------------------------------- | -----------------------------------------------: | ----------------------------------------------------------------------------------- |
| Earlier `HeroSceneCanvas` build chunk   |                               919.79 kB minified | Previous scene implementation.                                                      |
| Earlier build gzip estimate             |                                        242.95 kB | Build estimate, not visitor transfer.                                               |
| Earlier Netlify Deploy Preview transfer |                      Approximately 230 kB Brotli | Owner-observed preview transfer, not production CDN benchmark.                      |
| Earlier desktop idle trace, CPU 4×      | About 17 seconds; `Evaluate Script` about 9.2 ms | Profiler trace, not an isolated hero measurement.                                   |
| Earlier desktop idle trace, CPU 6×      | About 18 seconds; `Evaluate Script` about 9.7 ms | Profiler trace, not an isolated hero measurement.                                   |
| Earlier mobile emulation                | 393 × 852 CSS pixels, coarse pointer, static SVG | Describes the previous fine-pointer viewport gate, not the current adaptive policy. |

## Build-time project-content generation

`scripts/commands/generate-project-content.mjs` validates both locales, renders Markdown bodies, resolves cover assets, and writes two generated artifacts before development, typecheck, and production build commands. `app/generated/projects.ts` contains lightweight summary records; `app/generated/project-bodies.ts` contains long-form rendered HTML and is imported only through the Projects detail entry point. The browser consumes generated records; `marked`, `yaml`, and `zod` are development dependencies and are not imported by the client runtime. The split is a source-level dependency improvement, not a quantified bundle-size result by itself. A fresh production build and route-chunk comparison are required before claiming a measured performance gain.

## Review approach and evidence gaps

Before changing the renderer or content pipeline, record route, browser version, device class, viewport/orientation, network conditions, CPU setting, asset transfer size, and interaction. Use repeatable runs and report medians. Keep build chunk size, compressed transfer, main-thread CPU, GPU frame cost, and model request/decode/render milestones as separate measurements.

Do not raise `chunkSizeWarningLimit` merely to suppress a warning. Do not add perpetual animation, shadows, high DPR, extra preloads, or asset complexity without evidence that the change improves the actual experience. CPU throttling and mobile viewport emulation are not substitutes for physical low-powered device tests.

## Part 6 — repeatable budgets and profiling

The production build emits a Vite manifest and runs a size-budget verifier after the React Router build. The verifier separates the initial JavaScript/CSS graph from the dynamically imported `HeroSceneCanvas` graph, then records gzip/Brotli estimates and raster/font asset totals. The current gate is invoked through `npm run verify:performance`; its configured limits live in the repository tooling and are enforced by the production build.

Use `npm run report:performance` for an advisory report or `npm run verify:performance` for the strict build gate. The JSON artifact is written to `build/performance-budget-report.json`.

Use `npm run profile:performance` after a production build. It records the six route/device scenarios and writes `build/performance-profile.json`.

## Part 7 — external model and persistent scene lifecycle

Part 7 integrates the local HypJo model, a route-persistent Canvas, an adaptive desktop/tablet/phone policy, and a static SVG fallback. The strict model audit enforces the file/complexity limits, self-contained resources, explicit runtime extension allowlist, and embedded attribution metadata. The current subsystem structure is documented in [Architecture](./architecture.md); the remaining lifecycle and physical-device acceptance work is tracked in [Project roadmap and engineering checkpoints](./project-roadmap.md).

Part 7 is not complete until the user confirms visual acceptance on desktop, tablet, and portrait phone; checks browser console/network and context-loss recovery; and runs the full `npm run check` with the repository-pinned Node.js/npm toolchain. Part 8 remains blocked until that gate is satisfied.
