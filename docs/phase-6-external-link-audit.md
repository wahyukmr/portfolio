# Phase 6 — External project link audit

**Status:** Repository visibility and initial destination checks completed; owner functional review and Upwork-linked-site review remain.
**Updated:** 2026-12-12
**Authority:** `PORTFOLIO_IMPLEMENTATION_BLUEPRINT_UPDATED.md`.

## 1. Outbound links declared by published project content

| Project                        | Destination                                                 | Current evidence                                                                    | Decision / remaining work                                                                                                                                                  |
| ------------------------------ | ----------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E-commerce Analytics Dashboard | `https://github.com/wahyukmr/ecommerce-analytics-dashboard` | GitHub connector reports repository is public, not archived, default branch `main`. | Keep as the source-code destination. No public demo URL is declared in the portfolio content; do not invent one. Functional repository review remains a manual owner step. |
| CookNify                       | `https://cooknify.netlify.app/`                             | The site opened and returned the page title `CookNify                               | Discover Restaurants`.                                                                                                                                                     | Keep as the demo destination. This only proves the landing URL responds; owner should test navigation, restaurant detail, favorites, and offline behavior in the published build. |
| CookNify                       | `https://github.com/wahyukmr/CookNify__Catalog-Restaurant`  | GitHub connector reports repository is public, not archived, default branch `main`. | Keep as the source-code destination. Review README content before sharing through Upwork.                                                                                  |

The same destinations are used in EN and ID frontmatter; there are no locale-specific URL differences. The project detail component opens external destinations in a new tab with `rel="noopener noreferrer"`.

## 2. Upwork-linked-site contact review

Upwork's current guidance distinguishes the work-sample link from contact information:

- Sharing a website link with a potential client is allowed, but the client should be told to contact the freelancer only through Upwork until a contract starts.
- Portfolio items and linked sites must not contain contact details such as email addresses, phone numbers, or other contact information. The contact-safety policy includes communication-tool IDs and social-media handles.
- Discussions before a contract starts must remain in Upwork Messages/video calls.

The portfolio's Home and Contact pages passed the automated Deploy Preview checks: they direct pre-contract discussions to Upwork Messages and do not expose a direct personal contact route.

**Review item:** the CookNify README includes an author attribution link to `https://github.com/wahyukmr`. This is a public developer profile link, not an email/phone number. Upwork's guidance does not explicitly name GitHub profile URLs in the examples, so do not label it a confirmed violation. However, because the profile is an external identity/contact surface on a site linked from the portfolio, the conservative choice is to remove the direct profile hyperlink from the README (retaining the plain-text author attribution) before using the repository as an Upwork sample, or avoid linking that repository from the Upwork item until reviewed. The portfolio repository itself is not changed by this audit.

## 3. Netlify `.app` hostname caveat

Upwork's current freelancer-portfolio guidance says some hosting domains may not be supported for portfolio web links, including certain `.app` domains. This is **not a blanket prohibition** against every `.app` hostname. The exact URL `https://wahyukmr.netlify.app` must be tested in the portfolio editor. If Upwork rejects it, use an eligible custom domain such as `.com`/`.net` if available, or attach the work as images/documents instead.

## 4. Evidence and limitations

- Both GitHub repositories: public and not archived, checked through the connected GitHub repository metadata.
- CookNify demo: the public URL responds with the expected HTML page title; this does not prove every interactive feature works.
- Portfolio deployment: owner-run verifier passed 303 checks, including absence of direct contact routes on Home and Contact.
- No external README files were modified in this audit.
- No real project screenshots or social preview images were created in this milestone.

Official Upwork references:

- [How to keep your contact information safe](https://support.upwork.com/hc/en-us/articles/360051749534-How-to-keep-your-contact-information-safe-on-Upwork)
- [How to enhance your freelancer profile](https://support.upwork.com/hc/en-us/articles/360016144974-How-to-enhance-your-freelancer-profile)
- [Get to know each other before a contract](https://support.upwork.com/hc/en-us/articles/360052511833-Get-to-know-each-other-before-a-contract)
