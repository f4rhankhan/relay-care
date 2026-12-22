# Verification scripts

These are the scripts named in Task 9 of the Software Design & Architecture
report. They run against the live deployment at
<https://relay-care-zeta.vercel.app> or against a local `npm run dev`.

Nothing here writes to the database except the two server actions you invoke
by hand. Read a script before you run it.

## Getting a session cookie

1. Open <https://relay-care-zeta.vercel.app/login>.
2. Click one of the demo buttons (the accounts share the password
   `demo1234` — recorded in Task 8 as a security finding, R-04).
3. In the browser dev tools, copy the value of the `relay_session` cookie.
4. Export it as `SESSION`, `SESSION_A` or `RELAY_SESSION`, depending on the
   script below.

## What runs where

| Script | Scenario | Command |
| --- | --- | --- |
| `inbox.js` | QA-01, NFR-01 — consultation list under load | `RELAY_SESSION=<cookie> k6 run --vus 10 --duration 30s tests/inbox.js` |
| `stream-latency.sh` | QA-02, NFR-02 — a reply reaches the other window | `SESSION=<cookie> ./tests/stream-latency.sh 3` |
| `authorisation-probe.sh` | QA-05, NFR-05, NFR-06 — no cross-patient reads | `SESSION_A=<patient> SESSION_AGENT=<doctor> ./tests/authorisation-probe.sh 3 4 5` |
| `lighthouse.sh` | QA-11, NFR-03 — accessibility of both public pages | `./tests/lighthouse.sh` |
| *(manual)* | QA-07, NFR-07 — add one priority level in under 30 minutes | edit, then `npm run typecheck && npm run lint`, then click through |

## Reading the results

- **QA-01** passes when `p(95)` is under 1500 ms. The report records
  486 requests, median 0.52 s, p95 1.18 s, no non-200 response.
- **QA-02** passes when every event arrives inside one second. The report
  records 14 trials, median 410 ms, slowest 880 ms.
- **QA-05** passes when every probe behaves as printed in the script header
  and no foreign thread appears in a page response. The status code alone
  does not prove that — read the page body too.
- **QA-11** is a partial pass: the keyboard path was checked by hand and the
  screen-reader path was not, because no screen reader was available.
- **QA-07** needs a stopwatch as well as the two static checks, because the
  repository has no test suite (R-03).

The numbers above are what the report records for the eight seeded
consultations on a quiet server. **Re-run the scripts before submission and
replace them with your own measurements** — a number nobody can reproduce is
worth nothing in an evaluation.
