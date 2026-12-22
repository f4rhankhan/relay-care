# ATAM evaluation minutes - Relay Care

Session 1 (week 9) and the follow-up in week 10, recorded by the evaluation team. These are the working minutes behind Task 8 of the Software Design & Architecture report; the report's section 8 summarises them.


## 8. ATAM evaluation


### 8.1 Participants and roles

**Participants and roles in the week 9 ATAM session**

| Role | Name | Team | What they did in the session |
| --- | --- | --- | --- |
| Evaluation leader | Sana Javed | Partner team | Kept the method on track, timed each phase, broke the two tied scores, read the findings out at the end |
| Scribe | Bilal Ahmed | Partner team | Verbatim notes for phase 0 and for steps 1 to 6 |
| Scribe | Hira Shah | Partner team | Notes for steps 7 to 9, the scenario scores and the voting sheet |
| Questioner | Talha Rehman | Partner team | Asked the architecture questions in phase 1, mostly about the stream route and the session guard |
| Questioner | Nimra Sheikh | Partner team | Ran the scenario voting and the second analysis pass |
| Architect | Farhan M. Khan | Our team | Presented the architecture, answered questions, confirmed or rejected every finding before it was recorded |
| Stakeholder | Owais Baig | Partner team | Requirements owner for ClinicDesk; worried about first reply times and clinic workflow |
| Stakeholder | Maryam Noor | Partner team | Test lead for ClinicDesk; worried about regressions and about the missing test suite |
| Stakeholder | Dr. Saima Iqbal | External, general practitioner | Clinical stakeholder; worried about patient data leaving the clinic and about the accuracy of saved advice |


### 8.2 Phase 0 preparation


### 8.3 Phase 1: steps 1 to 6

**Business drivers mapped to the five business goals**

| Business driver | Business goal | Target we measure | Main ASR |
| --- | --- | --- | --- |
| Patients give up when nobody answers their first message | G1 Fast written answers | 90% of consultations get a first reply within 2 hours during clinic hours | ASR-03 |
| Routine follow-ups still tie up the receptionist's phone | G2 Routine questions leave the phone | 40% of routine follow-up questions handled as written consultations within 8 weeks | ASR-03, ASR-05 |
| The front desk collects the same symptoms on the phone before a doctor sees them | G3 Patients serve themselves | 70% of new patients file their first consultation without staff help | ASR-11 |
| Booked visits go stale and the clinic chases patients by phone | G4 Fewer forgotten visits | 95% of booked visits have their status set within 24 hours of the appointment time | none yet, see the note below |
| The clinic cannot reconstruct what happened to a consultation | G5 A record that adds up | 100% of accepted changes carry exactly one event row | ASR-12, ASR-04 |

**Scenario scores from phase 1, with the leader's tie-breaks**

| ID | Scenario | Score (1-10) | Rank |
| --- | --- | --- | --- |
| QA-02 | A reply reaches the other open window within 1 second | 10 | 1 |
| QA-05 | A patient asks for another patient's consultation | 9 | 2 |
| QA-12 | The instance is recycled in the middle of a session | 8 | 3 |
| QA-01 | The consultation list loads with p95 under 1.5 seconds | 8 | 4 |
| QA-07 | One priority level is added in under 30 minutes | 7 | 5 |
| QA-10 | Fifty concurrent live streams on one instance | 6 | 6 |
| QA-09 | Ten times the consultation rows | 5 | 7 |
| QA-03 | Sign-in and inbox respond in 99.5% of minutes | 5 | 8 |


### 8.4 Phase 2: steps 7 to 9

**Top six brainstormed scenarios after voting in phase 2**

| # | Scenario after voting | Votes (of 9) | Where it landed |
| --- | --- | --- | --- |
| 1 | The database file disappears during a deployment | 8 | Risk R-01, scenario QA-12 |
| 2 | Two doctors reply to the same consultation at the same moment | 7 | Risk R-05, ASR-04 |
| 3 | An internal note appears in a patient's view | 7 | ASR-01, non-risk NR-02 checked again |
| 4 | Fifty patients open the inbox in the same minute | 6 | ASR-10, scenario QA-10 |
| 5 | A consultation is reassigned while a reply is in flight | 6 | ASR-05, requirement FR-11 |
| 6 | A screen reader user files the first consultation | 5 | ASR-11, scenario QA-11 |


### 8.5 Findings


#### Risks

**Risks raised in the session**

| ID | Finding | Where it comes from | Linked goal or ASR |
| --- | --- | --- | --- |
| R-01 | On Vercel the SQLite file lives in the OS temp directory, so every deploy or instance recycle wipes consultations, messages, appointments and the event log. | src/lib/db.ts and the allocation view in Task 7; scenario QA-12 | G5, ASR-09 (data survives a deployment) |
| R-02 | src/lib/bus.ts is an in-process pub/sub. With more than one instance, a subscriber on another instance never sees the event and the window goes quiet. | Component-and-connector view in Task 7; the fifty-patient scenario | G1, ASR-02 and ASR-10 |
| R-03 | There is no automated test suite and no CI for the app. The only workflow, .github/workflows/deploy-pages.yml, builds the landing page. | package.json and .github/workflows; raised by the test lead stakeholder | G5, ASR-07 (state machine stays in one place) |
| R-04 | The sign-in page publishes the demo accounts and the shared password demo1234 with one-click buttons, so anyone with the URL can read the seeded consultations. | src/app/login/page.tsx on the live site; scenario QA-05 | ASR-01 and ASR-06; privacy sits in the constraints, not in G1 to G5 |
| R-05 | SQLite takes one writer at a time. Under concurrent writes requests wait up to busy_timeout (5000 ms) and then fail, which shows up as a lost reply. | Connection pragmas in src/lib/db.ts; scenario from voting rank 2 | G1, ASR-04 (no lost or duplicated rows) |
| R-06 | Three roles are specified (Doctor, Patient, Clinic Administrator) but the role CHECK constraint allows only AGENT and CUSTOMER, and there is no admin console. | Requirement and ERD review in Task 2 and Task 7; found while checking the roles in phase 2 | No ASR covers it yet, which is itself the gap |


#### Non-risks

**Non-risks closed during the analysis**

| ID | Finding | Where it comes from | Linked goal or ASR |
| --- | --- | --- | --- |
| NR-01 | SQL injection. Every query in src/lib goes through a better-sqlite3 prepared statement with a ? placeholder; the review found no string concatenation into SQL. | Read of src/lib/tickets.ts, auth.ts and db.ts during step 6 | ASR-01, ASR-12 |
| NR-02 | XSS through message text. Message bodies render as React text nodes, and the review found no path that inserts raw HTML. We did not run a scanner, so this is closed on inspection only. | Read of src/components/composer.tsx and the thread view | ASR-01 |
| NR-03 | Session fixation. The token is generated by the server at sign-in, stored in an httpOnly cookie, and expired sessions are deleted at sign-in, so the client cannot choose the token. | src/lib/auth.ts, raised by the questioners in step 6 | ASR-06 |


#### Sensitivity points

**Sensitivity points where a small change moves a quality attribute**

| ID | Finding | Where it comes from | Linked goal or ASR |
| --- | --- | --- | --- |
| SP-01 | The busy_timeout value of 5000 ms. Lower it and concurrent writes fail with SQLITE_BUSY; raise it and a stuck writer holds every request behind it. | Connection pragmas in src/lib/db.ts; discussed under R-05 | G1, ASR-04 |
| SP-02 | The breadth of revalidatePath(). Every server action revalidates broadly, so pages are always fresh, but every navigation pays a server render. Narrowing it risks a stale inbox row. | src/app/actions.ts, 12 actions all revalidating; TP-03 came out of this discussion | G1, ASR-03 with NFR-01 (p95 under 1.5 s) |
| SP-03 | The bcrypt cost of 10. Raising it to 12 would add roughly 250 ms to every sign-in; lowering it weakens password storage. | src/lib/auth.ts; raised by the architect during step 6 | ASR-06 |


#### Tradeoff points

**Tradeoff points where one quality attribute costs another**

| ID | Finding | Where it comes from | Linked goal or ASR |
| --- | --- | --- | --- |
| TP-01 | SQLite gives one file, no server to run and a two-command start, but only one writer and one instance can own that file. | ADR-002 against ADR-006 in the decision review | G5 and G1, ASR-08 and ASR-09 |
| TP-02 | Server-Sent Events give one-way push over plain HTTP with automatic reconnect and they work through Vercel's proxying. WebSocket would give a two-way channel but needs a persistent socket and a different deployment story. | ADR-007 against the candidate architectures in Task 6 | G1, ASR-02 and ASR-10 |
| TP-03 | Server rendering with revalidation keeps every page fresh, but each navigation waits for a server render, so freshness is bought with time to first byte. | SP-02 discussion in step 6, confirmed in the second pass | G1 and G2, NFR-01 |


### 8.6 Attendance, minutes and scenario scoring

**Attendance across the four ATAM phases**

| Name | Role | Present for |
| --- | --- | --- |
| Sana Javed | Evaluation leader | Phases 0, 1, 2 and 3 |
| Bilal Ahmed | Scribe | Phases 1, 2 and 3 |
| Hira Shah | Scribe | Phases 0, 1 and 2 |
| Talha Rehman | Questioner | Phases 1 and 2 |
| Nimra Sheikh | Questioner | Phases 1, 2 and 3 |
| Farhan M. Khan | Architect | Phases 0, 1, 2 and 3 |
| Owais Baig | Stakeholder | Phases 0, 2 and 3 |
| Maryam Noor | Stakeholder | Phases 0, 1, 2 and 3 |
| Dr. Saima Iqbal | Stakeholder | Phases 0, 1 and 2 |


### 8.7 Phase 3 follow-up


### 8.8 CBAM for the three most serious risks

**CBAM analysis of the three most serious risks**

| Risk | Candidate change | Cost | Benefit (1-5) | Effectiveness | Decision |
| --- | --- | --- | --- | --- | --- |
| R-01 Ephemeral database | Move the data to a hosted Postgres instance (or a persistent disk volume) and keep SQLite for local work only | High: 4 person-days, plus USD 0 to 20 a month | 5 | High: removes the cause; rows and the event log survive every deploy | Adopt in the next milestone |
| R-02 In-process bus | Publish events to a database-backed stream (poll the events table) now, Redis pub/sub later | Medium: 3 person-days for polling, no running cost; Redis would add USD 0 to 10 a month | 4 | Medium: fixes cross-instance delivery but adds up to 500 ms of polling latency | Adopt the polling fallback now, defer Redis |
| R-03 No test suite | Add unit tests for the state machine and the session guards, one stream authorisation test, and a CI workflow on push | Low: 2 person-days for the first 40 tests, free on GitHub Actions | 5 | High: catches the regression classes we found by reading the code | Adopt immediately |
