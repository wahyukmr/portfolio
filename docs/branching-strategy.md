# Git Branching and Release Strategy

This document defines how changes move from development to production and how
releases and urgent fixes are handled.

## 1. Branch Model

The repository maintains two long-lived branches:

| Branch | Purpose                             | Policy                                                                                            |
| ------ | ----------------------------------- | ------------------------------------------------------------------------------------------------- |
| `main` | Production-ready code               | Changes are merged through Pull Requests from `dev`, except for urgent production hotfixes.       |
| `dev`  | Development integration and staging | The target branch for feature development, bug fixes, documentation, tests, and maintenance work. |

`main` must represent the code currently approved for production. `dev` must remain
the integration branch for the next release.

Supporting branches must be deleted after their Pull Request is merged. Never
delete `main` or `dev`, and avoid force-pushing either branch.

## 2. Supporting Branches

Create supporting branches from the latest appropriate long-lived branch.

| Prefix       | Purpose                                               | Base branch |
| ------------ | ----------------------------------------------------- | ----------- |
| `feat/*`     | New features                                          | `dev`       |
| `fix/*`      | Non-production bug fixes                              | `dev`       |
| `chore/*`    | Tooling, dependencies, configuration, and maintenance | `dev`       |
| `refactor/*` | Code restructuring without changing intended behavior | `dev`       |
| `docs/*`     | Documentation changes                                 | `dev`       |
| `test/*`     | Test additions or improvements                        | `dev`       |
| `hotfix/*`   | Urgent fixes for production                           | `main`      |

Use lowercase kebab-case and describe the change clearly:

```text
feat/project-gallery
fix/mobile-navigation
chore/modernize-dependencies
refactor/hero-section
docs/update-deployment-guide
test/project-gallery
hotfix/production-route-error
```

Keep one Pull Request focused on one logical change. Split unrelated work into
separate branches and Pull Requests.

## 3. Start a New Feature or Task

Before creating a branch, confirm that the working tree is clean:

```bash
git status
```

Synchronize `dev` and create a supporting branch:

```bash
git fetch origin --prune
git switch dev
git pull --ff-only origin dev
git switch -c feat/project-gallery
```

Implement the change, run the repository quality gate, and only commit the
intended files:

```bash
npm run check
git add -A
git diff --cached --check
git diff --cached
git commit -m "feat: add project gallery"
git push -u origin feat/project-gallery
```

Commit messages must use the repository's Conventional Commits format. A commit
hook may run formatting or lint-staged checks, but CI remains the required
verification gate.

## 4. Pull Request to `dev`

Open a Pull Request with:

- **Base:** `dev`
- **Compare:** the supporting branch
- **Merge method:** Squash and merge

Before merge, confirm that:

1. The Pull Request is small and focused.
2. Its title and description summarize the complete change.
3. `npm run check` passes locally.
4. GitHub Actions reports the `quality` check as successful.
5. Required review conversations are resolved.
6. The branch is not out of date when GitHub requires an update.
7. No generated artifacts or unrelated files are included unless intentionally
   part of the change.

The Pull Request description should include:

- A summary of the change.
- The affected areas.
- Verification performed.
- Known limitations or follow-up work.
- Deployment or migration steps, if needed.

### If the branch is out of date

GitHub may report that the branch is out of date with `dev`. This means `dev`
has new commits that are not present in the supporting branch. Synchronize the
supporting branch before continuing:

```bash
git fetch origin --prune
git switch feat/project-gallery
git merge origin/dev
```

Resolve any conflicts, verify the result, commit the merge if Git created one,
and push:

```bash
npm run check
git push origin feat/project-gallery
```

Alternatively, use GitHub's **Update branch** button when it is enabled. Do not
use force-push to rewrite a branch that is part of an open review unless the
reviewing team explicitly agrees.

After merging with **Squash and merge**, delete the supporting branch. GitHub
may delete it automatically if repository settings allow it.

## 5. Release Workflow: `dev` to `main`

Regular releases promote the current state of `dev` to `main`. Supporting
branches must not be merged directly into `main`.

Before opening the release Pull Request:

1. Confirm `dev` is stable and ready for production.
2. Fetch the latest remote branches.
3. Confirm no unrelated work is included.
4. Review the commits since the previous release.
5. Run `npm run check` on `dev`.
6. If needed, verify a Deploy Preview with the deployment verifier.

```bash
git fetch origin --prune
git switch dev
git pull --ff-only origin dev
npm run check
```

Open a Pull Request with:

- **Base:** `main`
- **Compare:** `dev`
- **Merge method:** Create a merge commit

Wait for:

- The `quality` GitHub Actions check to pass.
- Required reviewers to approve.
- Review conversations to be resolved.
- GitHub to show that `dev` is mergeable and conflict-free.

Do not use squash merge for the normal `dev` to `main` release. A merge commit
preserves the release boundary and is consistent with this repository's merge
policy.

### If `main` is out of date

GitHub may require `dev` to be updated when `main` contains commits that are not
in `dev`, such as a hotfix. Synchronize them before the release by following the
release synchronization or hotfix workflow below.

## 6. After the `dev` to `main` Pull Request Succeeds

A successful merge is not the final release step. Complete all of the following
checks.

### 6.1 Confirm CI and deployment

1. Open the merged commit and confirm the `quality` workflow passes.
2. Open the Netlify deployment associated with `main`.
3. Confirm that the production build and deployment finish successfully.
4. Record the deployment URL or deployment ID in the release notes.
5. Check the Netlify build logs for unexpected warnings or failed commands.

GitHub Actions and Netlify use the pinned toolchain defined in `.nvmrc`,
`.node-version`, and `package.json`.

### 6.2 Smoke test production

Verify the production origin:

```bash
npm run verify:deployment -- --url https://wahyukmr.netlify.app
```

Review [Deployment](./deployment.md) for the full deployment contract. In
addition to automated verification, manually confirm:

- The production origin is reachable.
- EN and ID home pages load correctly.
- About and Projects pages load correctly.
- Project detail routes load.
- Navigation and browser back/forward behavior work.
- Theme and language preferences remain correct.
- The 3D hero loads or falls back appropriately.
- Mobile, desktop, and reduced-motion behavior remain usable.
- The static 404 page and unknown URLs behave correctly.
- No deployment-only console or asset errors appear.

A passing verifier and a passing build do not establish complete browser,
physical-device, accessibility, indexing, or real-user verification.

### 6.3 Synchronize local branches

Fetch and synchronize the local production and development branches:

```bash
git fetch origin --prune
git switch main
git pull --ff-only origin main
git switch dev
git pull --ff-only origin dev
```

Normally, `dev` and `main` are already aligned after a normal release merge. If
`dev` is missing commits that are only on `main`, fast-forward it when possible:

```bash
git switch dev
git merge --ff-only main
git push origin dev
```

Use a merge commit or Pull Request if `dev` has independent commits that cannot
be fast-forwarded.

### 6.4 Prepare release notes

Record the release changes for future maintainers. If a changelog or release
notes file is introduced, update it through a reviewed `docs/*` or `chore/*`
branch based on `dev`.

At minimum, summarize:

- Added features.
- Changed behavior.
- Bug fixes.
- Documentation changes.
- Breaking changes.
- Deployment or migration actions.
- Known limitations.

Use Semantic Versioning:

```text
MAJOR.MINOR.PATCH
```

- `PATCH`: backward-compatible bug fixes.
- `MINOR`: backward-compatible features.
- `MAJOR`: breaking changes.

### 6.5 Create a distributable source archive

After the release commit has been merged and the working tree is clean, generate the source archive from that
committed tree:

```bash
npm run verify:source-archive
npm run archive:source
```

The command writes the ZIP and its `.sha256` sidecar outside the repository. It uses
Git export rules to omit `.git` metadata, `.netlify` state, dependencies, generated
build output, coverage, browser-test reports/results, local environment files, logs,
caches, and diagnostic artifacts. Do not attach a manually zipped working directory
as the official source archive. See [Source Archives and Releases](./source-archive.md)
for checksum verification and the full inclusion policy.

### 6.6 Create a release tag

Create an annotated tag only when the project is intentionally publishing a
versioned release:

```bash
git switch main
git pull --ff-only origin main
git tag -a vX.Y.Z -m "Release vX.Y.Z"
git push origin vX.Y.Z
```

Replace `vX.Y.Z` with the version selected according to Semantic Versioning.
Never move or rewrite an existing release tag. If a release contains known
issues after deployment, prefer a follow-up patch release or revert rather than
rewriting history.

### 6.7 Monitor and close the release

After publishing:

1. Monitor Netlify and GitHub Actions for deployment or build failures.
2. Monitor issues and user reports related to the release.
3. Record significant post-release observations.
4. Prepare the next milestone or backlog item.
5. Delete merged supporting branches if they were not removed automatically.
6. Never delete `main` or `dev`.

A branch marked as deleted remotely should also be pruned locally:

```bash
git fetch origin --prune
git branch --merged dev
git branch --merged main
git branch -d old-supporting-branch
```

Only delete a local branch after confirming that its work is merged and that it
is safe to remove.

## 7. Hotfix Workflow

Hotfixes are reserved for urgent problems that directly affect production.
Unlike regular development work, hotfix branches start from `main`.

Create and verify the hotfix:

```bash
git fetch origin --prune
git switch main
git pull --ff-only origin main
git switch -c hotfix/production-route-error
npm run check
git add -A
git diff --cached --check
git commit -m "fix: correct production route error"
git push -u origin hotfix/production-route-error
```

Open a Pull Request with:

- **Base:** `main`
- **Compare:** `hotfix/production-route-error`
- **Merge method:** Merge or squash merge, subject to repository policy
- **Priority:** expedite review and CI verification

After CI passes and the production fix is deployed:

1. Merge the hotfix into `main`.
2. Verify the production deployment.
3. Synchronize the fix into `dev`.
4. Delete the hotfix branch.

Synchronize `dev` with the hotfix through a merge, Pull Request, or fast-forward
merge when possible:

```bash
git fetch origin --prune
git switch dev
git pull --ff-only origin dev
git merge --ff-only main
git push origin dev
```

If `dev` cannot be fast-forwarded, open a Pull Request from `main` or a dedicated
synchronization branch targeting `dev`.

Never leave a production hotfix exclusively in `main`. The same fix must be
present in `dev` so it is not lost in subsequent work.

## 8. Merge Policy

| Source                         | Target | Merge strategy                                    |
| ------------------------------ | ------ | ------------------------------------------------- |
| Supporting branches            | `dev`  | Squash and merge                                  |
| `dev`                          | `main` | Create a merge commit                             |
| `hotfix/*`                     | `main` | Merge through a Pull Request                      |
| `main`                         | `dev`  | Pull Request or fast-forward merge, when possible |
| Release synchronization branch | `dev`  | Merge through a Pull Request                      |

Additional rules:

- Do not enable GitHub's **Require linear history** rule while `dev` to `main`
  releases use merge commits.
- Do not force-push `main` or `dev`.
- Do not rewrite an existing merge commit or release tag.
- Do not delete supporting branches before their changes are present in the
  intended long-lived branch.
- Do not merge unrelated commits from a personal branch directly into `main`.

## 9. Branch Protection

Configure equivalent protection for `main` and `dev`:

| Protection rule                       | Expected configuration                      |
| ------------------------------------- | ------------------------------------------- |
| Require a pull request before merging | Enabled                                     |
| Require status checks to pass         | Enabled                                     |
| Required status check                 | `quality`                                   |
| Require conversation resolution       | Enabled                                     |
| Allow force pushes                    | Disabled                                    |
| Allow branch deletion                 | Disabled                                    |
| Require approving reviews             | Optional or required according to team size |

The required status check must match the actual check name reported by GitHub
Actions. Protect `main` and `dev` separately. Supporting branches may be deleted
after merge.

For a personal repository, an approval requirement may be omitted or a
self-review workflow may be used. It must not weaken CI, conversation, or
branch protection rules for `main` and `dev`.

Branch protection settings are separate from this document. Documentation
changes do not automatically configure GitHub.

## 10. Conflict and Rollback Guidance

If a merge introduces conflicts:

1. Stop and inspect the conflicting files.
2. Preserve the intended behavior from both branches.
3. Remove conflict markers.
4. Run `npm run check`.
5. Commit the resolution and push or continue the merge.
6. Re-run preview or deployment verification when UI or routing behavior changed.

If a deployed release causes a production issue:

1. Stop release promotion and prevent further merges.
2. Create a `hotfix/*` branch for a small fix, or prepare a revert Pull Request.
3. Verify and deploy the fix or revert.
4. Synchronize `main` back to `dev`.
5. Document the incident and follow-up work.

Use a revert or follow-up commit for production history. Do not reset or force-
push shared branches to hide an existing merge.

## 11. Release Completion Checklist

Use this checklist before closing a release:

- [ ] `dev` was stable and passed `npm run check`.
- [ ] The `dev` to `main` Pull Request used a merge commit.
- [ ] CI and required review checks passed.
- [ ] Netlify production deployment completed successfully.
- [ ] Production smoke tests passed.
- [ ] Automated production verification passed.
- [ ] Local `main` and `dev` branches were synchronized.
- [ ] Release notes or changelog updates were prepared.
- [ ] A release tag was created if versioning is used.
- [ ] Supporting branches were cleaned up.
- [ ] Monitoring and follow-up work were assigned.
