# Phase 5 — Hero Scene Performance Review

**Status:** Closed — owner-confirmed qualitative performance review completed 2026-12-10. No renderer refactor is justified by the available evidence. \\
**Blueprint phase:** 5 — 3D and Motion Hardening. \\
**Evidence type:** Owner-provided DevTools screenshots and console output; source inspection performed against the 2026-12-08 Phase 5 owner-verified archive.

## 1. Production bundle and network transfer

The owner-reported production build contains:

| Output             | Minified size | Gzip estimate from build | Loading behavior                                                        |
| ------------------ | ------------: | -----------------------: | ----------------------------------------------------------------------- |
| `entry.client`     |     219.07 kB |                 68.44 kB | Initial client entry                                                    |
| `home` route chunk |      11.89 kB |                  3.79 kB | Home route                                                              |
| `HeroSceneCanvas`  | **919.79 kB** |            **242.95 kB** | Dynamic scene chunk, requested only when eligible and near the viewport |

The owner first measured local `netlify-cli serve` at `localhost:8888`: `Content-Length: 919792`, no `Content-Encoding`, approximately 920 kB transferred/resource size, and a request duration of 1.09 s. This is a local-serving observation, not a Netlify CDN result.

The owner then measured the Netlify Deploy Preview response:

| Header/metric      | Owner-observed value                          |
| ------------------ | --------------------------------------------- |
| `Content-Encoding` | `br`                                          |
| Transferred size   | approximately 230 kB                          |
| Resource size      | approximately 920 kB                          |
| Request duration   | Not recorded for this compressed CDN response |

**Conclusion:** Netlify Deploy Preview serves the JavaScript chunk with Brotli compression. The transfer is approximately one quarter of the uncompressed resource size. No hosting compression change is indicated by the available evidence. The uncompressed build-size warning remains visible and should not be hidden by raising `chunkSizeWarningLimit`.

## 2. Runtime observations

### 2.1 Idle traces

The owner supplied idle traces after the scene was ready:

| Scenario        | Capture duration | Bottom-up observations                                                                  | Interpretation                                                                 |
| --------------- | ---------------: | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Desktop, CPU 4× |            ~17 s | Profiling overhead 587.8 ms (98.5%); `Evaluate Script` 9.2 ms                           | Main track nearly idle; no recurring application scripting pattern was visible |
| Desktop, CPU 6× |            ~18 s | Profiling overhead 393.5 ms (96.0%); `Evaluate Script` 9.7 ms and another script 6.6 ms | Main track nearly idle; no recurring application scripting pattern was visible |

An earlier trace contained one `Major GC` event of 80.5 ms. It did not recur in the subsequent 4×/6× idle screenshots. This single event is not evidence of a memory leak or a repeatable scene problem.

The GPU track showed periodic activity. Similar activity was visible in a trace with the SVG-only path, so the GPU markers cannot be attributed to the hero Canvas from these screenshots alone. Browser compositor/GPU work is not isolated by the available evidence.

**Conclusion:** the available idle traces do not show a continuous JavaScript render loop attributable to the scene. This is consistent with the source configuration `frameloop="demand"` and the absence of `useFrame` or a GSAP timeline. No renderer change is warranted from these traces.

### 2.2 CPU-throttled initialization trace

The owner supplied one page-initialization recording at CPU 4×. Its Bottom-up panel included:

| Activity                          | Recorded time |
| --------------------------------- | ------------: |
| Layout                            |    1,190.3 ms |
| `getRegex` in `projects` chunk    |      134.8 ms |
| Image decode                      |       88.5 ms |
| `blockTokens` in `projects` chunk |       47.4 ms |
| `list` in `projects` chunk        |       45.6 ms |

This recording is a full page-initialization trace, not an isolated measurement of `HeroSceneCanvas`. The visible call sites reference `projects-*.js`; they do not establish that the 1,190.3 ms layout cost or Markdown tokenization is caused by Three.js.

Source inspection found a likely explanation for the `getRegex`, `blockTokens`, and `list` entries:

- `app/lib/projects.ts` uses `import.meta.glob(..., { eager: true })` for all localized Markdown files.
- The module-level `allProjects` initializer parses every file through `parseProjectMarkdown()` and renders every body through `renderProjectMarkdown()`.
- `app/lib/project-content.ts` imports `yaml`, `zod`, and `marked`.
- `home.tsx` imports `getSelectedProjects()` from this module, so the content-processing dependency can be included in the client-side path even though Home only needs project-card metadata.

This is a **Phase 6 general page-performance/content-pipeline follow-up**, not a Phase 5 3D defect. Consider generating validated project data and rendered HTML at build time so the browser does not need YAML parsing, Zod validation, or Marked tokenization. Treat this as a separate scoped change with bundle and runtime evidence before implementation.

### 2.3 Mobile/coarse-pointer fallback

The owner supplied this console result at a 393 × 852 CSS-pixel viewport:

```js
{
  width: 393,
  height: 852,
  minWidthEligible: false,
  finePointer: false,
  coarsePointer: true,
  reducedMotion: false,
  state: "static",
  canvas: false
}
```

**Conclusion:** the mobile/coarse-pointer path remains on the static SVG and does not mount a WebGL Canvas. The dynamic import in `HeroVisual.tsx` is only rendered after eligibility and IntersectionObserver conditions are met. A separate mobile Network screenshot proving the scene chunk is absent was not supplied; keep this distinction in the evidence record.

The owner had previously confirmed that reduced-motion and WebGL-unavailable/context-loss fallbacks behaved as expected.

## 3. Evidence limits

The following measurements remain unknown:

- Exact scene-ready time after navigation.
- A clean three-run median for the CDN request and scene initialization.
- An isolated JavaScript execution duration attributable only to `HeroSceneCanvas`.
- A physical low-powered Android device measurement; CPU 4×/6× throttling and mobile viewport emulation are not equivalent to physical-device testing.
- Precise GPU workload attribution for the hero scene.

These gaps do not currently justify a source refactor. They remain release-readiness observations and can be revisited if a real device shows stutter, excessive thermal/power impact, or materially slow scene appearance.

## 4. Final Phase 5 decision

**Decision: retain the current implementation without further 3D optimization in this phase.**

Keep:

- the dynamic import boundary and viewport/media eligibility gate;
- the inline SVG fallback and error/context-loss handling;
- `frameloop="demand"`, DPR `[1, 1.25]`, `powerPreference="low-power"`;
- no perpetual `useFrame`, GSAP timeline, model preload, external model, or texture request;
- Netlify Brotli delivery as observed on Deploy Preview.

Do not:

- raise `chunkSizeWarningLimit` just to remove the warning;
- add animation, shadows, a higher DPR, or external models;
- change renderer libraries or split chunks without before/after evidence.

**Phase 5 is accepted as complete for the blueprint scope.** The remaining measurement gaps are carried into Phase 6 release-readiness review. This closure is not a claim of a numeric performance budget or universal physical-device performance.

## 5. References

- [React Three Fiber Canvas API](https://r3f.docs.pmnd.rs/api/canvas)
- [Vite Build Options](https://vite.dev/config/build-options.html)
- [Chrome DevTools Performance](https://developer.chrome.com/docs/devtools/performance)
- [Chrome DevTools Network](https://developer.chrome.com/docs/devtools/network/reference)
