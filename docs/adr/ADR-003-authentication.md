# ADR-003: Authentication

## Context

Passwords must be bcrypt hashes, the cookie must be httpOnly, secure and live 7 days (NFR-04), nothing may be readable from JavaScript (ASR-06), and every read and write must be authorised on the server (NFR-05).

## Decision

Sessions stored as rows in the sessions table, served as the relay_session cookie (httpOnly, sameSite lax, secure in production), bcrypt cost 10, requireUser() and requireAgent() guards in src/lib/auth.ts, expired sessions deleted at sign-in.

## Alternatives considered

A JSON Web Token in localStorage: rejected, any script could read it and a 7-day token cannot be revoked early. A third-party auth library with its own user store: rejected, it configures more than it saves for exactly two roles and we still own the user table. OAuth against a clinic identity provider: rejected, there is none, and the demo must run offline from a fresh clone.

## Consequences

Every request pays a cookie read and a SELECT, which is cheap against a local file but is one more row on the hot path. Revoking a session is one DELETE, yet the 7-day window is long for a clinic system. The demo accounts share the password demo1234 and the sign-in page has one-click buttons; we record that as a security finding, not as a design success.

## Status

Accepted in week 3, unchanged since.

---

Source: Software Design & Architecture semester report, section 6.5 (Task 6).
