# Design and Product Direction

## Product purpose

The portfolio is a small publishing surface for selected work. Its job is to help a recruiter, prospective collaborator, or developer answer three questions without having to decode the implementation first:

1. What kind of work does the owner focus on?
2. Which projects provide evidence of that work?
3. What was the owner's contribution, and what is the actual status of each project?

The site is content-driven rather than component-copy-driven. Project narratives and their editorial metadata live outside the page components so that an update to a case study does not require a bespoke page implementation.

The visual direction is **Editorial × Immersive**: editorial structure carries the information; a restrained immersive element supports the identity but does not compete with the work itself.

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
| Prospective collaborator        | Decide whether the work and approach are relevant.                     | Work samples, collaboration context, and the available contact path.       |

The Home page should not require a visitor to understand the 3D hero before they can reach Projects or Contact.

## Information architecture

Public content routes use explicit locale prefixes. The root route is a language-selection entry point rather than a canonical content page.

| Page           | English route        | Indonesian route     | Purpose                                                                                           |
| -------------- | -------------------- | -------------------- | ------------------------------------------------------------------------------------------------- |
| Home           | `/en`                | `/id`                | Professional positioning, selected work, capabilities, working principles, and a path to Contact. |
| About          | `/en/about`          | `/id/about`          | Background, approach to problem solving, and current professional direction.                      |
| Projects       | `/en/projects`       | `/id/projects`       | Browse the published case studies.                                                                |
| Project detail | `/en/projects/:slug` | `/id/projects/:slug` | Read one project through the shared case-study structure.                                         |
| Contact        | `/en/contact`        | `/id/contact`        | Explain the appropriate professional communication path.                                          |
| Language entry | `/`                  | —                    | Resolve a preferred language, with English as the fallback.                                       |

Do not add project filters, tags, or search until the number and variety of published projects justify the added interface. The initial set is small enough for a clear editorial listing.

## Page content hierarchy

### Home

The current Home page is organized around five sections:

1. **Hero:** the owner's name and positioning, a short supporting statement, links to Projects and Contact, and the decorative hero visual.
2. **Selected work:** a featured project and a supporting project, with role, contribution, status, and project metadata presented by the shared card component.
3. **Capabilities:** a small set of capability statements, each linked to a case study that provides context for the claim.
4. **Working principles:** a concise explanation of how the owner approaches product and engineering work, linked to About.
5. **Contact path:** a final invitation to continue through the Contact page.

The hero text and navigation are the primary content. The visual is secondary and may remain a static illustration.

### About

About should explain professional direction and problem-solving approach without inflating seniority, employment history, client experience, or specialization. Learning interests can be included when they explain the work; a list of aspirational tools should not be presented as evidence of capability.

### Projects

A project card should let a visitor identify the project, understand its general purpose, and see its status and the owner's role before opening the detail page. Cover provenance matters: an illustration or diagram must not be presented as a product screenshot.

### Project detail

Use a shared case-study structure, with optional sections rather than filler. A useful sequence is overview and status; context or problem hypothesis; scope, goals, and constraints; owner's role and contribution; product and UX decisions; technical approach; selected implementation details; challenges and trade-offs; available evidence; and limitations/current status.

Omit a section when the project has no meaningful evidence. Do not add generic paragraphs merely to make two case studies appear equally comprehensive.

### Contact

The current Contact experience is intentionally informational rather than a form. The owner uses the portfolio as a work sample in Upwork proposals and has chosen not to publish direct personal contact details here. Visitors who found the portfolio through Upwork are directed to keep pre-contract questions and discussions in Upwork Messages.

Do not add an email address, phone number, physical address, social handle, or another direct messaging identifier to the site without revisiting that decision. Project demo and repository links are evidence of work, not contact calls to action.

## Visual direction

### Editorial foundation

- Establish a clear typographic hierarchy between headings, supporting copy, metadata, and long-form case-study text.
- Keep line lengths and content widths comfortable for reading.
- Use a consistent grid and spacing system across routes.
- Use asymmetry only when it improves the reading rhythm or makes the work easier to understand.
- Preserve image proportions and provide enough room to inspect project media.
- Use color and emphasis to clarify hierarchy rather than decorate every section.

### Immersive element

The current implementation uses one abstract procedural sculpture in the Home hero. It is not a navigation mechanism and does not contain information that is unavailable elsewhere. Additional 3D should be added only when it explains or strengthens a project story.

Avoid scroll hijacking, continuous movement without a user purpose, full-screen scenes that delay access to content, and model downloads that do not improve the visitor's understanding.

## Interaction and accessibility principles

- Primary navigation must remain available without the 3D scene.
- The mobile menu exposes its expanded state and can be closed with Escape; focus returns to the menu button when Escape closes it.
- The skip link must lead to a focusable main-content target and remain visibly focused for keyboard users.
- Focus indicators, semantic landmarks, heading order, link purpose, and image alternatives are part of the interface rather than post-release decoration.
- Respect `prefers-reduced-motion`. The current hero gate does not load Canvas when reduced motion is requested.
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
