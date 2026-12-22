# ADR-005: API design

## Context

Twelve mutation entry points and one live channel, all used only by our own interface, with every one of them authorised on the server (NFR-05).

## Decision

Mutations are server actions in src/app/actions.ts: one function per verb, FormData in, an error object or a redirect out, revalidatePath() at the end. Reads are server-rendered pages. Exactly one HTTP endpoint exists, GET /api/stream?channel=..., and there is no REST resource API.

## Alternatives considered

A REST API under /api/tickets with JSON bodies: rejected, it would be a second surface to authorise and a second client to write, and our forms would need a fetch layer to reach it. GraphQL: rejected, our views are known at build time and a query engine is more moving parts than four students should own. A hand-rolled RPC over fetch with a shared types package: rejected, server actions already give us typed calls from React components.

## Consequences

The actions are callable only from our own pages, which shrinks the attack surface, but it also means no third-party integration today. Validation failures return an error object in 18 places instead of an HTTP status, so a future mobile client would need a real API. Server actions blur the line between page and endpoint in network tracing, which costs us some clarity when debugging.

## Status

Accepted in week 3, unchanged since.

---

Source: Software Design & Architecture semester report, section 6.5 (Task 6).
