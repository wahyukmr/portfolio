# Documentation

These documents describe the portfolio, its implementation, and the practices needed to maintain it.

| Document                                                                   | Use it for                                                                                                                           |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [Design and product direction](./design-and-product.md)                    | Audience, product goals, page hierarchy, visual direction, and content standards.                                                    |
| [Architecture](./architecture.md)                                          | Runtime boundaries, feature ownership, content collections, routing, static generation, localization, theming, and hosting behavior. |
| [Architecture decisions](./architecture-decisions.md)                      | The reasons for the main framework, rendering, content, theme, and hero-scene choices.                                               |
| [Content authoring](./content-authoring.md)                                | Adding or updating localized project case studies safely.                                                                            |
| [Performance](./performance.md)                                            | Loading behavior, the hero-scene measurements available in this snapshot, and known performance constraints.                         |
| [Nexus Operator implementation](./implementation/nexus-operator.md)        | Hero-scene architecture, rendering safeguards, asset replacement requirements, and QA acceptance criteria.                           |
| [Nexus Operator Part 3](./implementation/nexus-operator-part-3.md)         | Procedural tech artifacts, centralized frame scheduling, and the current external-asset decision.                                    |
| [Part 4 — Release hardening](./implementation/part-4-release-hardening.md) | Progressive reveal fallback, social preview metadata, local share cards, structured data, and static-output checks.                  |
| [Testing and quality](./testing-and-quality.md)                            | The automated quality gate, runtime diagnostics, current test coverage, and the limits of recorded manual QA.                        |
| [Deployment](./deployment.md)                                              | Netlify build settings, URL requirements, generated files, HTTP behavior, and deployment verification.                               |
| [Source archives and releases](./source-archive.md)                        | Clean source ZIP generation, excluded local artifacts, SHA-256 verification, and release archive handling.                           |
| [Security](./security.md)                                                  | Content Security Policy generation, security headers, trusted resource boundaries, and the associated browser checks.                |

## Keeping the documentation accurate

Update the relevant document when a change alters an implemented route, content field, architecture boundary, build requirement, deployment rule, or performance behavior. Record the reason for a significant architectural change in `architecture-decisions.md`.

Keep measured results tied to their environment and date. Distinguish source-derived behavior, automated test results, manually observed behavior, and independently reproduced measurements. Include the method and limitations whenever a result could otherwise be mistaken for a repeatable benchmark.
