---
title: "E-commerce Analytics Dashboard"
summary: "A frontend analytics prototype that turns synthetic commerce events into product-performance, revenue, funnel, and retention views."
featured: true
status: study-case
role: "Independent project · Frontend implementation"
contribution: "Designed and implemented the frontend prototype, including its synthetic-data pipeline, worker coordination, indexed event store, analytical projections, and dashboard interface."
cover: "./cover.webp"
coverAlt: "A 3D desktop monitor displaying an e-commerce analytics dashboard with charts and summary metrics."
coverKind: illustration
tags: ["React", "TypeScript", "Web Workers", "IndexedDB", "Vitest", "Playwright"]
repoUrl: "https://github.com/wahyukmr/ecommerce-analytics-dashboard"
---

## Context and Problem Hypothesis

Commerce activity produces many events—product views, cart actions, checkouts, and purchases. This study case explores how those events could become a set of views that helps an operator move from headline metrics to product performance, funnel behavior, and repeat purchases. The workflow is an engineering and product hypothesis; it has not been validated with merchants or real store data.

## Product Scope

The prototype uses synthetic event data and provides:

- Dataset presets and filters for date range, subscription plan, and product category.
- Headline metrics, revenue trends, engagement, a milestone-based commerce funnel, product performance, and repeat-purchase retention cohorts.
- A progressive dashboard that remains visible while event generation and analytics preparation continue.

The interface follows an analytical reading sequence: overview, trends, customer journey, catalog, and retention. It uses restrained visual emphasis, explicit loading/empty/error states, and responsive data layouts instead of speculative KPI changes or decorative chart colors.

## Engineering Decisions

Event generation is streamed in chunks and runs in a Web Worker so the main UI thread is not responsible for the generation workload. The analytics engine normalizes incoming events, appends them to the repository, updates indexes, and feeds incremental projections.

The React interface consumes a stable read model through `useSyncExternalStore`. While data is being prepared, the progressive path reads maintained aggregates rather than repeatedly querying the growing raw-event history. After preparation, the filtered path uses indexed queries for date, plan, and category filters. This separates cumulative analytical state from read-side filtering.

Retention uses first-purchase cohorts and repeat-purchase windows for Day 1, Day 7, and Day 30. A window that has not matured is shown as unavailable rather than reported as zero.

IndexedDB stores normalized events and checkpoints. Recovery restores the analytical state, rebuilds indexes, and replays events after the checkpoint. When browser storage is unavailable or a persistence operation fails, the application switches to a session-only mode and explains that the data will not survive a reload.

## Trade-offs and Limitations

The incremental pipeline, indexes, projections, and recovery path introduce more moving parts than a dashboard that calculates everything directly in components. They make the data flow explicit for this study case, but require repeatable correctness and performance testing.

This is a frontend-only prototype. It has no backend integration, real merchant data, authentication, or multi-tenant service. The dataset is synthetic, and the dashboard has not been validated with real users. Performance figures are not claimed; representative benchmark runs are still required before making scale or production-readiness claims.
