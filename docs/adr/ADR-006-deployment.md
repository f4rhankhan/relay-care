# ADR-006: Deployment

## Context

NFR-10 wants a two-command clone and a push-to-main deploy, ASR-08 says the file system is read-only, and we have four students with no operations budget.

## Decision

The app deploys to Vercel on the Node runtime, built on every push to main. The marketing page under pages-site/ deploys to GitHub Pages through .github/workflows/deploy-pages.yml. There is no CI for the app itself: Vercel is the build.

## Alternatives considered

One Docker container on a virtual private server: rejected, we would own TLS, patching and uptime, and a student laptop is not a server. A second platform such as Netlify: rejected, same shape, and App Router support plus the free tier settled it. Running the app build in GitHub Actions as well: rejected, two pipelines for one artefact means two places for a build to break.

## Consequences

Deploys cost nothing and take under a minute, but main is production with no staging environment. The read-only file system forces the database into /tmp, so every redeploy can wipe it (R-01). The only automated check in the repository builds the landing page; there is no test script for the app yet (R-03).

## Status

Accepted in week 1, unchanged since.

---

Source: Software Design & Architecture semester report, section 6.5 (Task 6).
