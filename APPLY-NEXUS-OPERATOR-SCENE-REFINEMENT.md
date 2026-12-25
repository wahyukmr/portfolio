# Apply Nexus Operator Scene Refinement

This incremental patch is based on the last known passing Part 7 refinement state, including the three regression fixes previously confirmed by the user:

- GLB runtime-extension assertion locates `runtimeExtensions` by key.
- The localized route `ViewTransition` has no `key={location.pathname}`.
- `SceneActivity` stops on `pagehide` and resynchronizes on `pageshow`.

## Before applying

From the repository root, inspect the working tree and keep a backup/commit of any unrelated local changes:

```bash
git status --short
git diff -- app/components/three tests
```

Check the patch first:

```bash
git apply --check nexus-operator-scene-refinement.patch
```

If the check reports a conflict, stop and inspect it. Do not force-apply, reset, clean or overwrite local files.

Apply only after the check succeeds:

```bash
git apply nexus-operator-scene-refinement.patch
```

## Verify on the project toolchain

Use Node.js `24.22.1` and npm `11.19.1`:

```bash
node --version
npm --version
npm run check
npm run report:hero-model
npm run verify:hero-model
npm run profile:performance
```

Then inspect the built hero in desktop, tablet, phone portrait and phone landscape. Confirm that the GLB and procedural fallback align to a waist-up frame, the four objects orbit behind the operator without covering the visor/chest, and the Connected Core remains subdued.

This patch does not close Part 7. The full local checks and visual/device acceptance are still required before Part 8.
