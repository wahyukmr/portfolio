# Documentation

These documents describe the portfolio, its architecture, implementation decisions, delivery process, and maintenance practices. The project roadmap is the central execution and checkpoint record.

| Document                                                            | Use it for                                                                                                                                                  |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Project roadmap and engineering checkpoints](./project-roadmap.md) | The audit-aligned Phase 0–7 plan, current baseline, milestone status, acceptance criteria, and checkpoint history. Update it at every completed checkpoint. |
| [Design and product direction](./design-and-product.md)             | Audience, product goals, page hierarchy, visual direction, and content standards.                                                                           |
| [Architecture](./architecture.md)                                   | Runtime boundaries, feature ownership, content collections, routing, static generation, localization, theming, and hosting behavior.                        |
| [Architecture decisions](./architecture-decisions.md)               | The reasons for the main framework, rendering, content, theme, hero-scene, and release-process choices.                                                     |
| [Branching strategy](./branching-strategy.md)                       | Branch, commit, and change-isolation conventions.                                                                                                           |
| [Content authoring](./content-authoring.md)                         | Adding or updating localized project case studies safely.                                                                                                   |
| [Performance](./performance.md)                                     | Loading behavior, available measurements, performance budgets, and known device constraints.                                                                |
| [Testing and quality](./testing-and-quality.md)                     | The automated quality gate, unit/browser test boundaries, runtime diagnostics, and manual QA limitations.                                                   |
| [Deployment](./deployment.md)                                       | Netlify build settings, URL requirements, generated files, HTTP behavior, and deployment verification.                                                      |
| [Source archives and releases](./source-archive.md)                 | Clean source ZIP generation, excluded local artifacts, SHA-256 verification, and release archive handling.                                                  |
| [Security](./security.md)                                           | Content Security Policy, security headers, supply-chain controls, content trust boundaries, and browser checks.                                             |

## Documentation maintenance

Update the relevant technical document whenever a change alters an implemented route, content schema, architecture boundary, build requirement, deployment rule, or runtime behavior. Record material architectural decisions in `architecture-decisions.md`.

Update [Project roadmap and engineering checkpoints](./project-roadmap.md) at every completed implementation checkpoint and every owner-validated milestone. Keep its current snapshot, finding status, phase status, evidence, limitations, and next checkpoint synchronized with the source repository. Do not mark a prepared patch as validated.

Keep measured results tied to their environment and date. Distinguish source inspection, isolated checks, full local quality-gate results, browser testing, physical-device observations, and deployment verification.
