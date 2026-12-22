# ADR-007: Real-time transport (SSE)

## Context

A reply must reach the other open window within one second for 95% of events (NFR-02, ASR-02), fifty streams must hold on one instance (ASR-10), and events only ever flow from server to client.

## Decision

Server-Sent Events on GET /api/stream. One channel for the inbox and one per consultation as ticket:<id>. The route forces dynamic and nodejs runtime, checks the session, sends retry: 3000 and an initial ready event, then a keep-alive comment every 20 seconds, and cleans up on abort. src/lib/bus.ts is the publisher.

## Alternatives considered

WebSockets: rejected, the upgrade handshake and a persistent connection fit a request/response platform badly, and we do not need the client-to-server half (TP-02). Polling every five seconds: rejected, worst case five seconds fails NFR-02 outright. A hosted realtime service: rejected, it is a paid second vendor and patient events would leave our process.

## Consequences

One direction only, so anything the client must send goes through a server action, which is what we do anyway. The bus is in-process, so a second instance would never deliver events to the first (R-02). EventSource cannot set request headers, so authorisation rides on the sameSite=lax cookie; that works but means the stream inherits every weakness of cookie auth.

## Status

Accepted in week 5. Revisit together with R-02 before any scale-out.

---

Source: Software Design & Architecture semester report, section 6.5 (Task 6).
