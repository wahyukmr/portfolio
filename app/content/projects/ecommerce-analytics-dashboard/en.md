---
title: "E-commerce Analytics Dashboard"
summary: "A frontend analytics prototype that turns synthetic commerce events into product-performance, revenue, funnel, and retention views."
featured: true
status: study-case
role: "Independent project · Frontend implementation"
contribution: "Designed and implemented the frontend prototype, including its synthetic-data pipeline, worker coordination, indexed event store, analytical projections, and dashboard interface."
cover: "./cover.webp"
coverAlt: "Illustrative dark project diagram showing synthetic event input, worker processing, IndexedDB persistence, and analytical projections; not a screenshot of the running dashboard."
coverKind: diagram
tags: ["React", "TypeScript", "Web Workers", "IndexedDB", "Vitest", "Playwright"]
repoUrl: "https://github.com/wahyukmr/ecommerce-analytics-dashboard"
---

## The question behind the prototype

Commerce activity creates a stream of events: product views, cart actions, checkouts, purchases, and repeat orders. This study case explores one engineering question: how can a browser-based interface turn that stream into a useful sequence of analytical views without making the interface wait for the entire dataset?

The project is a product and engineering hypothesis. It has not been validated with merchants, connected to a real store, or measured against production workloads.

## Product Scope

The prototype uses synthetic event data and provides:

- Dataset presets and filters for date range, subscription plan, and product category.
- Headline metrics, revenue trends, engagement, a milestone-based commerce funnel, product performance, and repeat-purchase retention cohorts.
- A progressive dashboard that remains visible while event generation and analytics preparation continue.

The interface follows a deliberate reading sequence: overview, trends, customer journey, catalog, and retention. Loading, empty, unavailable, and error states are explicit so that incomplete data is not presented as a completed result.

## How the data moves

Event generation is streamed in chunks and runs in a Web Worker. The worker keeps generation work away from the main UI thread. The analytics engine normalizes incoming events, appends them to the repository, updates indexes, and feeds incremental projections.

The React interface consumes a stable read model through `useSyncExternalStore`. During preparation, the progressive path reads maintained aggregates instead of repeatedly querying the growing raw-event history. Once preparation is complete, the filtered path uses indexed queries for date, plan, and category filters.

![Architecture flow from synthetic event generation through a worker and IndexedDB to analytical projections.](/project-visuals/ecommerce-analytics-flow.webp)

## Decisions that matter

### Keep cumulative state separate from filtered reads

The project separates maintained analytical state from read-side filtering. This makes the progressive experience possible without recalculating the full raw event history on every interface update.

### Do not turn missing data into zero

Retention uses first-purchase cohorts and repeat-purchase windows for Day 1, Day 7, and Day 30. A window that has not matured is shown as unavailable rather than reported as zero. This distinction matters because an incomplete observation window is not evidence of zero retention.

### Recover browser-side state deliberately

IndexedDB stores normalized events and checkpoints. Recovery restores the analytical state, rebuilds indexes, and replays events after the checkpoint. When browser storage is unavailable or a persistence operation fails, the prototype switches to session-only mode and explains that the data will not survive a reload.

## Trade-offs and limits

The incremental pipeline, indexes, projections, and recovery path introduce more moving parts than a dashboard that calculates everything directly in components. They make the data flow explicit for this study case, but require repeatable correctness and performance testing.

This is a frontend-only prototype. It has no backend integration, real merchant data, authentication, or multi-tenant service. The dataset is synthetic, and the dashboard has not been validated with real users. No performance or scale figures are claimed; representative benchmark runs are still required before making those claims.
