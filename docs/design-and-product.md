# Design and Product Direction

## Product purpose

The portfolio is a small publishing surface for selected work. Its job is to help a recruiter, prospective collaborator, or developer answer three questions without having to decode the implementation first:

1. What kind of work does the owner focus on?
2. Which projects provide evidence of that work?
3. What was the owner's contribution, and what is the actual status of each project?

The site is content-driven rather than component-copy-driven. Project narratives and their editorial metadata live outside the page components so that an update to a case study does not require a bespoke page implementation.

The visual direction is **Rose Signal × Neon-Industrial Cyberpunk**: expressive rose/magenta lighting and a cybernetic visual identity are balanced by editorial typography, deliberate information hierarchy, and restrained industrial detail. Immersive visuals support the owner's identity; they must not obstruct access to the work.

## Product goals

- Make professional direction clear before asking visitors to explore a visual effect.
- Make selected projects easy to find and compare.
- Explain the problem or hypothesis, the owner's role, implementation choices, trade-offs, limitations, and available evidence.
- Publish equivalent English and Indonesian routes.
- Keep project additions primarily content-and-asset changes.
- Remain usable with a keyboard, at narrow viewport widths, with reduced motion enabled, and without WebGL.
- Avoid claims about clients, production adoption, performance, or user validation unless the case study contains evidence for them.

## Explicit non-goals

The portfolio is not intended to become a CMS or project administration dashboard, an authenticated product, a database-backed service, a blog, a chatbot, a backend for the two study cases, or a full-screen 3D experience. These boundaries keep the application focused on publishing work rather than introducing operational systems that the current content model does not need.

## Audience and primary tasks

| Visitor                         | Primary task                                                           | What the site should make clear                                            |
| ------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Recruiter or hiring manager     | Understand the owner's direction and inspect selected work.            | Positioning, relevant capabilities, project status, and contribution.      |
| Developer or technical reviewer | Understand how a project was structured and what trade-offs were made. | Case-study detail, technical approach, source-code links, and limitations. |
| Prospective collaborator        | Decide whether the work and approach are relevant.                     | Work samples, and collaboration context.                                   |

The Home page should not require a visitor to understand the 3D hero before they can reach Projects.

## Information architecture

Public content routes use explicit locale prefixes. The root route is a language-selection entry point rather than a canonical content page.

| Page           | English route        | Indonesian route     | Purpose                                                                        |
| -------------- | -------------------- | -------------------- | ------------------------------------------------------------------------------ |
| Home           | `/en`                | `/id`                | Professional positioning, selected work, capabilities, and working principles. |
| About          | `/en/about`          | `/id/about`          | Background, approach to problem solving, and current professional direction.   |
| Projects       | `/en/projects`       | `/id/projects`       | Browse the published case studies.                                             |
| Project detail | `/en/projects/:slug` | `/id/projects/:slug` | Read one project through the shared case-study structure.                      |
| Language entry | `/`                  | —                    | Resolve a preferred language, with English as the fallback.                    |

Do not add project filters, tags, or search until the number and variety of published projects justify the added interface. The initial set is small enough for a clear editorial listing.

## Page content hierarchy

### Home

The current Home page is organized around five sections:

1. **Hero:** frontend-engineering positioning, a concise supporting statement, links to Projects and About, and the Nexus Operator scene. The scene combines a faceless synthetic character, a connected structural core, and a small number of technical artifacts.
2. **Selected work:** a featured project and a supporting project, with role, contribution, status, and project metadata presented by the shared card component.
3. **Capabilities:** a small set of capability statements, each linked to a case study that provides context for the claim.
4. **Working principles:** a concise explanation of how the owner approaches product and engineering work, linked to About.

The hero text and navigation are the primary content. The visual is secondary and may remain a static illustration.

### About

About should explain professional direction and problem-solving approach without inflating seniority, employment history, client experience, or specialization. Learning interests can be included when they explain the work; a list of aspirational tools should not be presented as evidence of capability.

### Projects

A project card should let a visitor identify the project, understand its general purpose, and see its status and the owner's role before opening the detail page. Cover provenance matters: an illustration or diagram must not be presented as a product screenshot.

### Project detail

Use a shared case-study structure, with optional sections rather than filler. A useful sequence is overview and status; context or problem hypothesis; scope, goals, and constraints; owner's role and contribution; product and UX decisions; technical approach; selected implementation details; challenges and trade-offs; available evidence; and limitations/current status.

Omit a section when the project has no meaningful evidence. Do not add generic paragraphs merely to make two case studies appear equally comprehensive.

## Visual direction

### Editorial foundation

- Establish a clear typographic hierarchy between headings, supporting copy, metadata, and long-form case-study text.
- Keep line lengths and content widths comfortable for reading.
- Use a consistent grid and spacing system across routes.
- Use asymmetry only when it improves the reading rhythm or makes the work easier to understand.
- Preserve image proportions and provide enough room to inspect project media.
- Use color and emphasis to clarify hierarchy rather than decorate every section.

### Immersive element

The Home hero uses a faceless synthetic operator as its focal point, supported by a connected structural core and a small set of technical artifacts. The scene is a decorative identity element, not a navigation mechanism; it does not contain information that is unavailable elsewhere. Additional 3D should be added only when it explains or strengthens a project story.

Avoid scroll hijacking, aggressive character animation, continuous movement without a user purpose, full-screen scenes that delay access to content, and model downloads that do not improve the visitor's understanding.

## Interaction and accessibility principles

- Primary navigation must remain available without the 3D scene.
- Desktop navigation uses a compact floating glass pill. It reduces its height and visual footprint after scrolling while keeping the active route and utility controls visible.
- Mobile navigation uses a three-item bottom tab bar for Home, About, and Projects. Language and theme controls stay in the top utility row so the primary tab bar remains focused and within the thumb zone.
- The mobile tab bar respects device safe-area insets, leaves content clearance at the bottom of the page, and uses text labels in addition to icons.
- The skip link must lead to a focusable main-content target and remain visibly focused for keyboard users.
- Focus indicators, semantic landmarks, heading order, link purpose, and image alternatives are part of the interface rather than post-release decoration.
- Respect `prefers-reduced-motion`. The hero gate does not load Canvas when reduced motion is requested; the static operator illustration remains visible.
- The static visual fallback must remain available when WebGL or the Canvas context fails.
- The site should remain readable at increased zoom and on narrow screens without hiding essential content.

The repository does not declare a formal browser support matrix. Avoid promising universal browser support until target browsers are explicitly selected and tested.

## Localization and editorial accuracy

English is the default language and Indonesian is the alternative. Every published project must have both locale files before the build can succeed. Translate the meaning and tone naturally; do not silently combine two languages on one route.

Keep the same project slug across locales so the language switcher can preserve page identity. Localized titles, summaries, metadata, and case-study prose should be edited together.

Use project status as editorial context, not as a quality score:

- `study-case` identifies learning or independent study work.
- `in-progress` identifies work that is still being developed.
- `completed` means the stated project scope is complete; it does not imply commercial adoption or user validation.

The current CookNify and E-commerce Analytics Dashboard entries are `study-case` projects. Their published narratives distinguish project-wide features from the owner's individual contribution.

## Project presentation and conversion update

The current project index uses an asymmetrical editorial layout: the featured case study receives a wider media-and-copy composition, while supporting work remains visually secondary. Cards expose role, status, contribution, technology tags, and a direct case-study route.

Project detail pages use a persistent project-context column on wide screens and a stacked context panel on narrow screens. The reading column carries the cover, long-form narrative, and explanatory diagrams. The context panel keeps contribution, technology, and outbound links available without interrupting the case-study reading flow.

Project visuals must declare their provenance. `screenshot` is reserved for a real capture of the running product; `illustration` is conceptual artwork; `diagram` explains an interface, system, or data flow. The current E-commerce Analytics Dashboard and CookNify covers are authored diagrams, not screenshots. Inline diagrams live under `public/project-visuals/` and must be described as explanatory visuals in their alt text and surrounding prose. Do not add invented business metrics, user ratings, merchant names, or performance claims to make an illustration appear more realistic.

A shared contact CTA appears after the page content. It uses the confirmed GitHub profile and a Projects route as its actions. Do not add a guessed email address, social account, phone number, or form endpoint. A direct contact channel can be added when the owner supplies and verifies it.
