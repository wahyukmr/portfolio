# Git Branching Strategy

## 1. Branch Model

The repository maintains two long-lived branches:

| Branch | Purpose                             | Policy                                                                                   |
| ------ | ----------------------------------- | ---------------------------------------------------------------------------------------- |
| `main` | Production-ready code               | Changes must be merged through Pull Requests from `dev`, except for production hotfixes. |
| `dev`  | Development integration and staging | Target branch for feature development, bug fixes, and maintenance work.                  |

The `main` branch must always remain stable and production-ready. All regular development work should be integrated into `dev` before being promoted to `main`.

## 2. Supporting Branches

Supporting branches are created from the appropriate long-lived branch and should be deleted after their Pull Requests are merged.

| Prefix       | Purpose                                               | Default Base Branch |
| ------------ | ----------------------------------------------------- | ------------------- |
| `feat/*`     | New features and functionality                        | `dev`               |
| `fix/*`      | Non-production bug fixes                              | `dev`               |
| `chore/*`    | Maintenance, dependencies, and configuration updates  | `dev`               |
| `refactor/*` | Code restructuring without changing intended behavior | `dev`               |
| `docs/*`     | Documentation changes                                 | `dev`               |
| `test/*`     | Adding or updating tests                              | `dev`               |
| `hotfix/*`   | Urgent production fixes                               | `main`              |

Branch names should use lowercase kebab-case and clearly describe the work being performed.

Examples:

```text
feat/project-gallery

fix/mobile-navigation

chore/modernize-dependencies

refactor/hero-section

docs/update-deployment-guide

test/project-gallery

hotfix/production-route-error
```

## 3. Standard Development Workflow

All regular development work follows this workflow:

1. Synchronize the local `dev` branch with the latest remote changes.
2. Create a supporting branch from `dev`.
3. Implement one logical change per branch.
4. Run the required quality checks using `npm run check`.
5. Commit changes using Conventional Commits.
6. Push the supporting branch to the remote repository.
7. Open a Pull Request targeting `dev`.
8. Ensure GitHub Actions CI passes and resolve all required review conversations.
9. Use **Squash and merge** to merge the supporting branch into `dev`.
10. Delete the supporting branch after the merge.

Keep Pull Requests focused and reasonably sized to make code reviews easier and reduce integration risks.

## 4. Starting a New Feature or Task

Before creating a new branch, make sure your working tree is clean:

```bash
git status
```

### Synchronize the local branch

Fetch the latest remote references and update `dev`:

```bash
git fetch origin --prune
git switch dev
git pull --ff-only origin dev
```

### Create a supporting branch

For example, to start working on a new project gallery:

```bash
git switch -c feat/project-gallery
```

### Implement and verify changes

After completing the implementation, run the required checks:

```bash
npm run check
```

Make sure all checks pass before committing.

### Commit and push changes

Stage the intended changes and verify the staged diff:

```bash
git add -A
git diff --cached --check
git diff --cached
```

Commit using the Conventional Commits format:

```bash
git commit -m "feat: add project gallery"
```

Push the branch to the remote repository:

```bash
git push -u origin feat/project-gallery
```

Open a Pull Request with `dev` as the base branch.

Before merging, ensure that the CI checks pass and all required review conversations are resolved.

## 5. Release Workflow

Releases are promoted from `dev` to `main` through a Pull Request.

The release process is as follows:

1. Ensure `dev` is stable and ready for production.
2. Open a Pull Request from `dev` to `main`.
3. Wait for all required CI checks to pass.
4. Complete the required reviews and resolve outstanding conversations.
5. Use **Create a merge commit** to merge the release Pull Request.
6. Verify that the production deployment completes successfully.

Using a merge commit preserves the integration branch's history and makes release boundaries easier to identify.

After the release, synchronize `dev` with `main` whenever `main` contains changes that are not yet present in `dev`, such as production hotfixes.

## 6. Hotfix Workflow

Hotfixes are reserved for urgent issues that directly affect the production environment.

Unlike regular development work, hotfix branches must be created from `main`.

The hotfix process is as follows:

1. Create a `hotfix/*` branch from the latest `main`.
2. Implement the necessary production fix.
3. Run `npm run check` and verify that all required quality checks pass.
4. Push the hotfix branch and open a Pull Request targeting `main`.
5. Ensure CI passes and complete the required reviews.
6. Merge the Pull Request into `main`.
7. Synchronize `main` back into `dev` through a Pull Request or a fast-forward merge, if possible.
8. Delete the hotfix branch after the merge.

**Important:** Never leave a production hotfix exclusively in `main`. The same fix must also be incorporated into `dev` to prevent it from being lost in subsequent releases.

## 7. Merge Policy

The repository follows these merge conventions:

| Source              | Target | Merge Strategy                                    |
| ------------------- | ------ | ------------------------------------------------- |
| Supporting branches | `dev`  | Squash and merge                                  |
| `dev`               | `main` | Create a merge commit                             |
| `hotfix/*`          | `main` | Merge through a Pull Request                      |
| `main`              | `dev`  | Pull Request or fast-forward merge, when possible |

Additional rules:

- Avoid force-pushing to `main` and `dev`.
- Do not delete the long-lived `main` and `dev` branches.
- Delete supporting branches after their Pull Requests are merged.
- Keep Pull Requests focused on a single logical change.
- Do not enable GitHub's **Require linear history** rule while release merges use merge commits.

## 8. Branch Protection

The following GitHub repository settings are recommended for both `main` and `dev`:

| Protection Rule                                | Expected Configuration                     |
| ---------------------------------------------- | ------------------------------------------ |
| Require a pull request before merging          | Enabled                                    |
| Require status checks to pass before merging   | Enabled                                    |
| Required status check                          | `quality`                                  |
| Require conversation resolution before merging | Enabled                                    |
| Allow force pushes                             | Disabled                                   |
| Allow branch deletion                          | Disabled                                   |
| Require approving reviews                      | Optional, depending on available reviewers |

### Review Requirements

When the repository has multiple collaborators, require at least one approving review before merging.

For a personal repository with a single contributor, do not require an approval that the repository owner cannot independently provide.

### CI Requirements

The required status check must match the actual check name reported by GitHub Actions.

For example, use `quality` if the CI workflow publishes a status check with that exact name.

### Important Notes

These protection rules must be configured separately in GitHub repository settings or through repository rulesets. Documenting them here does not automatically enforce them.

Apply branch deletion protection only to the long-lived branches (`main` and `dev`), so supporting branches can still be deleted after their Pull Requests are merged.
