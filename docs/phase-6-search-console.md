# Phase 6 — Google Search Console setup

**Status:** Owner-provided HTML verification tag is implemented in source; deployment and Search Console verification remain owner actions.
**Updated:** 2026-12-12
**Authority:** `PORTFOLIO_IMPLEMENTATION_BLUEPRINT_UPDATED.md`; this is an execution guide, not a product roadmap.

## 1. Property to create

Create a **URL-prefix property** with this exact value (the owner-selected production origin):

`https://wahyukmr.netlify.app/`

Use URL-prefix rather than a Domain property because `netlify.app` is a hosting domain; the portfolio owner does not control the DNS zone for the `netlify.app` parent domain. A URL-prefix property includes the specified protocol and URL prefix.

## 2. Ownership verification

Google supports HTML-file upload and HTML-tag verification for URL-prefix properties. Choose one method in the Search Console wizard:

- **HTML file:** download the exact verification file Google provides and place it in the site's `public/` root, preserving its exact filename and contents. After deployment, it must be reachable at the exact URL shown by Google. Do not rename or edit it.
- **HTML tag:** copy the exact `google-site-verification` meta tag and add it to the homepage document head. The tag must be present in the live HTML head.

The owner supplied the exact HTML tag on 2026-12-12. It is now rendered by the shared root layout inside the document `<head>`, so it is included in the prerendered `/` HTML and the localized pages. The static-output and deployment verifiers assert that the root `<head>` contains this tag exactly once. Keep the tag in the site after ownership is confirmed; Google may periodically recheck the method.

## 3. Submit the sitemap

After property ownership is verified, open the Sitemaps report and submit:

`https://wahyukmr.netlify.app/sitemap.xml`

The deployed `robots.txt` already references the production sitemap. The Deploy Preview verifier confirmed the preview serves a robots file with that canonical production sitemap origin and a sitemap containing all 12 canonical EN/ID content routes and language alternates.

Submitting a sitemap is a discovery hint, not a guarantee of crawling, indexing, or ranking.

## 4. URL inspection and monitoring

After the production build is published:

1. Inspect `https://wahyukmr.netlify.app/en` and `https://wahyukmr.netlify.app/id`.
2. Inspect the primary About, Projects, Contact, and project-detail routes.
3. Confirm Google can fetch the canonical URL and that Google-selected canonical is not unexpectedly different.
4. Request indexing for a small set of important pages when appropriate; repeated requests do not make crawling faster.
5. Review the Sitemaps report, Page indexing report, Manual actions, and Security issues reports over time.

Crawling and indexing may take days or weeks, and a request does not guarantee inclusion in search results. Do not treat a successful sitemap submission as proof that pages are indexed.

## 5. Current status and references

- Production origin is owner-confirmed as `https://wahyukmr.netlify.app`.
- Deploy Preview verification passed 303 checks on 2026-12-12.
- The owner-provided HTML verification tag is present in source and covered by static/deployment assertions; it still needs to be present on the deployed production root and accepted by Search Console.
- Property creation/ownership confirmation and production indexing have not yet been verified.

Official Google references:

- [Verify your site ownership](https://support.google.com/webmasters/answer/9008080)
- [URL-prefix property](https://support.google.com/webmasters/answer/10432366)
- [Build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- [Ask Google to recrawl your URLs](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl)
