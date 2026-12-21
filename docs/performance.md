# Performance

This document records the performance choices and observations available in the repository snapshot. It does not define a numeric performance budget, claim universal device performance, or treat recorded DevTools captures as independently reproduced benchmarks.

## Performance priorities

The Home page should expose its positioning, navigation, and project links without waiting for a 3D scene. The 3D element is deliberately optional. Project imagery should retain its aspect ratio and should not block the main text. Below-the-fold media and noncritical visual work should not be pulled into the initial experience without a clear reason.

The current architecture applies these priorities in the hero scene and through the build-time project-content pipeline. Project Markdown parsing and rendering are performed before the app bundle is built; the browser consumes prepared records. The size and runtime effect of this change still need to be measured from a fresh production build.

## Hero scene loading strategy

`app/components/three/HeroVisual.tsx` keeps a detailed inline SVG illustration of the Nexus Operator as the default visual. The Canvas is dynamically imported only when all of the following conditions are met:

- viewport width is at least `64rem`;
- the primary pointer is fine;
- `prefers-reduced-motion` is `no-preference`;
- the browser does not report very constrained device memory (`deviceMemory <= 2`), very low logical CPU count (`hardwareConcurrency <= 2`), `saveData`, or a `2g`/`slow-2g` connection;
- the visual enters the viewport, observed with a `180px` root margin.

The WebGL scene is kept mounted after first activation and uses `frameloop="demand"`. A single scheduler requests frames at 30 FPS on standard devices and 24 FPS on constrained devices. It runs only while the hero intersects the viewport and the document is visible; it pauses when the hero leaves view or the tab is backgrounded. Individual `useFrame` callbacks only mutate scene transforms and do not invalidate the renderer themselves. This avoids accidentally turning demand rendering into an uncapped render loop. Ambient motion is deliberately slow and does not depend on pointer tracking.

The constrained profile is selected when the browser reports up to 4 GB device memory, four or fewer logical cores, or a 3G connection. It reduces the DPR range to `[0.7, 0.88]`. Standard devices use `[0.8, 1.08]`. Devices that request Save-Data, report 2 GB or less memory, have two or fewer logical cores, or use 2G/slow-2G remain on the static SVG fallback. These browser properties are heuristics, not direct GPU measurements.

`HeroSceneCanvas.tsx` uses procedural geometry for a faceless synthetic operator, an interconnected ring/cage structure, and three sparse industrial tech artifacts (a data module, signal prism and relay pod). It does not download a character model or texture from a third-party host. The render configuration uses an adaptive DPR range, `powerPreference: "low-power"`, disabled antialiasing, no shadows, and no post-processing pipeline. The geometry and scene complexity are intentionally modest; actual performance still requires measurement on representative physical devices.

The SVG remains visible until Canvas reports readiness. The error boundary and WebGL lifecycle guard return to the static visual after an import/render failure or `webglcontextlost` event. The visual is marked `aria-hidden` because the character and technical scene are decorative. Page positioning, CTAs, navigation, selected projects, and all meaningful content remain ordinary DOM.

The current character is a code-built procedural visual, not a final downloaded GLB asset. A replacement asset must be checked for license, attribution obligations, mesh/triangle count, texture dimensions and memory, material count, rig/animation requirements, and actual rendered appearance before it is included. A third-party model is not assumed to be lighter simply because its triangle count is low.

The resource heuristics are conservative fallbacks rather than a comprehensive GPU capability detector. Browser APIs do not provide a reliable cross-vendor estimate of GPU performance. A physical low-powered Android test remains required before describing the experience as verified for mainstream devices.

## Recorded build and browser observations

The performance review recorded the following observations for the source snapshot reviewed in December 2026:

| Observation                     |                                                                      Recorded value | Interpretation and limit                                                                                                                             |
| ------------------------------- | ----------------------------------------------------------------------------------: | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HeroSceneCanvas` build chunk   |                                                                  919.79 kB minified | The uncompressed asset remains visible in the build report. The warning threshold was not raised to hide it.                                         |
| Build gzip estimate             |                                                                           242.95 kB | A build estimate, not a measurement of every visitor's transfer.                                                                                     |
| Netlify Deploy Preview transfer |                                                                Approximately 230 kB | Owner observed Brotli (`Content-Encoding: br`) for an approximately 920 kB resource. This was a preview observation, not a production CDN benchmark. |
| Desktop idle trace, CPU 4×      |                                    About 17 seconds; `Evaluate Script` about 9.2 ms | The recorded Main-thread track was mostly profiler overhead; no recurring application scripting loop was visible.                                    |
| Desktop idle trace, CPU 6×      | About 18 seconds; `Evaluate Script` about 9.7 ms, with another script around 6.6 ms | Same limitation: an idle trace cannot establish all interactive performance.                                                                         |
| Mobile viewport emulation       |               393 × 852 CSS pixels; coarse pointer; scene state `static`; no Canvas | Supports the source gate behavior in the captured emulation. It is not a physical low-powered Android device test.                                   |

An earlier trace contained one `Major GC` event of 80.5 ms; it did not recur in the later 4×/6× idle captures. A single event is not enough to diagnose a memory leak. These measurements belong to the prior teal sculpture implementation and must not be presented as measurements of the Nexus Operator scene.

The owner also supplied a CPU 4× page-initialization trace with a recorded `Layout` entry of 1,190.3 ms and entries associated with `getRegex`, `blockTokens`, and `list` in the projects chunk. That trace covered full page initialization, not an isolated hero measurement. It does not prove that the hero Canvas caused the layout or Markdown-processing cost.

## Build-time project-content generation

The earlier source snapshot imported every localized Markdown file through eager `import.meta.glob` calls. `app/lib/projects.ts` parsed YAML, validated metadata with Zod, and rendered the body with Marked when the project module initialized. The Home route imported project selectors, so that processing path was reachable from the browser bundle even though the page mainly needed prepared card data.

The current source moves this work to `scripts/generate-project-content.mjs`. The script validates both locales, renders each Markdown body, resolves cover assets, and writes `app/generated/projects.ts` before development, typecheck, and production build commands. The application module now reads the generated records; `marked`, `yaml`, and `zod` are development dependencies and are not imported by the client runtime.

This is a source-level improvement, not a quantified performance result. The build in the supplied project archive predates the generator change. A fresh build must be completed on the pinned Node.js/npm toolchain before recording new client chunk sizes, transfer estimates, or CPU traces. Do not claim a specific bundle reduction until that comparison exists.

## Evidence gaps

The available record does not include:

- a clean three-run median for CDN transfer and scene initialization;
- a measured time from route navigation to a ready hero scene;
- an isolated JavaScript execution profile for `HeroSceneCanvas`;
- reliable attribution of GPU/compositor activity to the hero scene;
- a physical low-powered Android device run;
- a physical device capture confirming the 24/30 FPS scheduler's real frame cadence and battery/thermal impact;
- a published LCP, INP, or CLS baseline for representative routes.

CPU throttling and mobile viewport emulation are not substitutes for testing on a physical lower-powered device. The recorded idle traces also do not prove that all interactive work is inexpensive.

## Performance review approach

Before changing the renderer or content pipeline, record the route, browser version, device class, viewport, network conditions, CPU setting, asset transfer size, and the exact interaction being measured. Use repeatable runs and report the median where timing varies. Keep build chunk size, compressed transfer, and runtime CPU/GPU behavior as separate measurements.

Do not raise `chunkSizeWarningLimit` merely to suppress a warning. Do not add perpetual animation, shadows, higher DPR, model downloads, or extra preloads without evidence that the change improves the actual experience.

## Part 6 — repeatable budgets and profiling

The production build now emits a Vite manifest and runs a size-budget verifier after the React Router build. The verifier separates the initial JavaScript/CSS graph from the dynamically imported `HeroSceneCanvas` graph, then records gzip/Brotli estimates and raster/font asset totals. The limits and implementation details are documented in `docs/implementation/part-6-performance-accessibility.md`.

Use `npm run report:performance` for an advisory report or `npm run verify:performance` for the strict build gate. The JSON artifact is written to `build/performance-budget-report.json`.

Use `npm run profile:performance` after a production build to run three fresh-context samples for desktop and mobile across the home, project listing, and a case study. It records navigation timing, observed LCP, session-window CLS, long tasks, same-origin resource transfer observations, and hero scene state in `build/performance-profile.json`.

These local reports are diagnostic. They do not represent Netlify CDN compression/cache behavior, field Core Web Vitals, GPU frame rate, or results on a physical low-powered device. Record browser version, viewport, throttling, and device class when comparing runs. Do not make performance claims until a production Deploy Preview and representative physical devices have been measured.
