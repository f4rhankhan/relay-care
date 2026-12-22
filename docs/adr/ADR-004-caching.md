# ADR-004: Caching

## Context

NFR-01 wants a 1.5 s p95 for the consultation list, while a patient reading a status that changed a second ago is a safety problem.

## Decision

No HTTP cache on authenticated pages: they are dynamic and revalidate on each request. Freshness comes from revalidatePath() after every mutation plus router.refresh() when the stream delivers an event. The only cached artefact in the project is the marketing page on GitHub Pages.

## Alternatives considered

A Redis response cache: rejected, another service to run and invalidation bugs would show doctors stale consultations. Incremental static revalidation with a short window: rejected, even 60 seconds of staleness is too much for a status field. Caching reads in module-level variables: rejected, the file system is read-only and a recycled instance would serve yesterday's rows.

## Consequences

Every navigation hits SQLite, so the eight indexes are what stand between us and NFR-01. There is no cache to poison and no cached authorisation decision to leak, which helps NFR-05. The price is load: at fifty concurrent streams (ASR-10) each refresh re-reads the thread, and SP-02 means a missed revalidatePath() shows an old row until the user reloads.

## Status

Accepted in week 4. Revisit if k6 shows the list missing its p95.

---

Source: Software Design & Architecture semester report, section 6.5 (Task 6).
