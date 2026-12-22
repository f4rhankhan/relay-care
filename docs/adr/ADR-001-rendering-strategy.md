# ADR-001: Rendering strategy

## Context

Pages must show rows that are at most a few seconds old (NFR-01 asks for a 1.5 s p95 on 4G) while a patient on a slow connection files a first consultation in under two minutes (NFR-09).

## Decision

Server-side rendering with the Next.js App Router. Pages read SQLite on request, mutations go through server actions followed by revalidatePath(), and only small islands are client components: the live subscriber, the message composer, the controls and the chart.

## Alternatives considered

A client-only single-page app with a REST API: rejected, it ships more JavaScript to a 4G user and every read would need its own endpoint. Static generation with incremental revalidation: rejected, a status can change every few seconds and a stale consultation is a safety problem, not a performance one. Rendering everything on the client with no server render: rejected on NFR-01 and NFR-09 together.

## Consequences

Every page render costs at least one database read, so the indexes carry NFR-01. The breadth of revalidatePath() is a sensitivity point (SP-02): miss a path and the view stays stale until the next reload. Navigation is a full server round trip, so it feels slower than a client-side router on a fast link.

## Status

Accepted in week 3, unchanged since.

---

Source: Software Design & Architecture semester report, section 6.5 (Task 6).
