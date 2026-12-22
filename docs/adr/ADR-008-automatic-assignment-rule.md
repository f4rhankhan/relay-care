# ADR-008: Automatic assignment rule

## Context

FR-12 says a new consultation goes to the doctor with the lightest load, ASR-05 says it happens in one statement, and ASR-04 says the insert and the assignment must not come apart.

## Decision

One SQL statement picks the agent with the fewest open tickets, ties broken by the oldest agent, executed inside the same transaction as the ticket insert. A doctor can still override it afterwards with claim, and the override writes an event row.

## Alternatives considered

A round-robin counter in its own table: rejected, it adds a second row to write on every ticket, goes stale if a deploy fails mid-flight, and still needs a transaction to stay honest. A load score recomputed by a background job: rejected, our stack has no scheduler, and a job that does not exist cannot meet the one statement rule. Assign to whoever is online: rejected, we track no presence, so the rule would be fiction.

## Consequences

Fairness is by open count only, so a hard case and a quick one count the same. When several doctors sit at zero open cases the oldest account wins every time, which is predictable but not necessarily wise. Manual claim can undo the rule, so the event log is the only place that shows who really moved a case.

## Status

Accepted in week 6, unchanged since.

---

Source: Software Design & Architecture semester report, section 6.5 (Task 6).
