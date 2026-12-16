# Performance

This document records the performance choices and observations available in the repository snapshot. It does not define a numeric performance budget, claim universal device performance, or treat recorded DevTools captures as independently reproduced benchmarks.

## Performance priorities

The Home page should expose its positioning, navigation, and project links without waiting for a 3D scene. The 3D element is deliberately optional. Project imagery should retain its aspect ratio and should not block the main text. Below-the-fold media and noncritical visual work should not be pulled into the initial experience without a clear reason.

The current architecture applies these priorities in the hero scene and through the build-time project-content pipeline. Project Markdown parsing and rendering are performed before the app bundle is built; the browser consumes prepared records. The size and runtime effect of this change still need to be measured from a fresh production build.

## Hero scene loading strategy

`app/components/three/HeroVisual.tsx` keeps an inline SVG visible as the default. It dynamically imports `HeroSceneCanvas` only when the viewport and user preference meet the following conditions:

- viewport width is at least `64rem`;
- the primary pointer is fine;
- `prefers-reduced-motion` is `no-preference`;
- the scene container intersects the viewport, using a `160px` IntersectionObserver root margin.

The Canvas remains separate from page content and navigation. It draws a procedural sculpture, so the current scene does not download an external model or texture. It uses `frameloop="demand"` rather than a continuous render loop, DPR `[1, 1.25]`, `powerPreference: "low-power"`, and `preserveDrawingBuffer: false`. No shadows, `useFrame`, or GSAP timeline are configured in the current scene.

The SVG remains visible until Canvas reports readiness. The scene error boundary and WebGL lifecycle guard return to the static visual after a render/import failure or `webglcontextlost` event. The containing visual is marked `aria-hidden` because the scene is decorative.

This strategy means smaller/coarse-pointer layouts and reduced-motion users do not mount the WebGL Canvas. It is not a claim that every device or browser has been tested.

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

An earlier trace contained one `Major GC` event of 80.5 ms; it did not recur in the later 4×/6× idle captures. A single event is not enough to diagnose a memory leak.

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
- a published LCP, INP, or CLS baseline for representative routes.

CPU throttling and mobile viewport emulation are not substitutes for testing on a physical lower-powered device. The recorded idle traces also do not prove that all interactive work is inexpensive.

## Performance review approach

Before changing the renderer or content pipeline, record the route, browser version, device class, viewport, network conditions, CPU setting, asset transfer size, and the exact interaction being measured. Use repeatable runs and report the median where timing varies. Keep build chunk size, compressed transfer, and runtime CPU/GPU behavior as separate measurements.

Do not raise `chunkSizeWarningLimit` merely to suppress a warning. Do not add perpetual animation, shadows, higher DPR, model downloads, or extra preloads without evidence that the change improves the actual experience.
