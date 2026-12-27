---
title: "CookNify — Restaurant Catalog Web Application"
summary: "An educational restaurant catalog application with independent visual design and frontend improvements, including progressive loading and browser-side offline support."
featured: false
status: study-case
role: "Individual contributor within an educational project"
contribution: "Contributed independent visual design, application structure, progressive loading, client-side rendering, and automated testing beyond the initial learning assignment."
cover: "./cover.webp"
coverAlt: "Illustrative restaurant catalog interface with search, restaurant cards, and an offline-ready indicator; this is an explanatory diagram, not a product screenshot."
coverKind: diagram
tags: ["JavaScript", "Web Components", "IndexedDB", "Service Worker", "Playwright"]
demoUrl: "https://cooknify.netlify.app/"
repoUrl: "https://github.com/wahyukmr/CookNify__Catalog-Restaurant"
---

## Context and Project Scope

CookNify is a restaurant catalog web application developed in the context of the Dicoding learning program. It explores a browsing experience that remains useful when network access is limited. Offline-first behavior is a technical direction of the project, not a claim based on measured user outcomes.

The application includes hash-based page navigation, restaurant listings and details, favorites, lazy loading for pages and images, skeleton loading, and offline support through a Service Worker and IndexedDB.

## My contribution

Within this educational project, I independently worked on the visual design and application structure, and added improvements beyond the initial assignment:

- Established a design system to make the interface more consistent across components.
- Implemented client-side rendering for the application experience.
- Added progressive loading so content could appear in stages.
- Worked on automated testing for the application.

These points describe my contribution. The feature list above describes the broader project scope and should not be read as a claim that every part of the application was implemented by me alone.

## Browser-side approach

The application uses JavaScript ES modules, Web Components and Shadow DOM, SCSS, and a Webpack 5 build. Browser capabilities include IndexedDB for local favorites, a Service Worker for offline caching, and Intersection Observer for loading behavior.

The repository documents integration tests with Jest and end-to-end tests with Playwright. The offline path depends on browser storage and service-worker behavior; it is not a server-side synchronization feature.

![Explanatory flow showing restaurant discovery, locally stored favorites, and the Service Worker offline path.](/project-visuals/cooknify-offline-flow.webp)

## Scope and limitations

This is an educational project, not client work. A published version is available through the demo link, but I do not claim production usage, business impact, measured performance, or validated user outcomes. Local favorites are browser-side data and are not represented as synchronized across devices.
