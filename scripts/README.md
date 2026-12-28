# Repository scripts

This directory contains Node-side tooling for the repository. It is separate from `app/` because these modules operate on files, build artifacts, HTTP responses, and development-server lifecycle rather than browser UI.

## Single source of truth

`commands/` is the only location for executable repository CLI entry points. The commands exposed to developers and CI are defined in the root `package.json` and invoke files under `scripts/commands/`. Do not add root-level executable files, legacy copies, or compatibility wrappers under `scripts/`.

Place reusable, side-effect-limited logic in `lib/` and content infrastructure in `content/`. Content infrastructure is split by responsibility:

- collection registry and discovery describe where localized entries live and how their route parameters expand;
- feature-owned compilers validate domain frontmatter, render content, and generate application data;
- development watchers orchestrate the same feature compiler while Vite is running.

Do not move feature schemas into a generic registry or create one universal content schema for unrelated domains. Tests for shared logic belong in `tests/`.

## Layout

- `commands/` contains executable CLI entry points. Keep these thin: parse process inputs, call reusable modules, report results, and set a non-zero exit status on failure.
- `content/` contains build-time collection configuration, collection-neutral filesystem discovery, feature-specific content compilers, and Vite content watchers.
- `lib/` contains reusable Node helpers shared by CLI commands and tests. Prefer deterministic functions with explicit inputs and outputs; isolate filesystem or network side effects at the command boundary when practical. Deployment URL parsing and structured-data parsing belong here.

Tests belong in `tests/`, not beside command files. Use Vitest to test shared logic. Keep finite production-artifact assertions in a command when they are naturally expressed as a single release gate rather than splitting them into artificial unit tests.

Do not add a new abstraction or package for a one-use wrapper. Add a CLI file only when a task needs real orchestration, argument handling, or a reusable documented command. Simple dependency calls belong directly in `package.json` scripts.
