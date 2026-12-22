#!/usr/bin/env bash
# QA-11 / NFR-03: accessibility and best practices of the two public pages.
#
#   ./tests/lighthouse.sh
#
# Writes lh-landing.json and lh-login.json into the current directory.
# Needs Node (npx pulls lighthouse on first run) and Chrome.

set -euo pipefail

BASE="${RELAY_BASE:-https://relay-care-zeta.vercel.app}"

npx lighthouse "${BASE}/" \
  --only-categories=accessibility,best-practices --preset=desktop \
  --output=json --output-path=lh-landing.json

npx lighthouse "${BASE}/login" \
  --only-categories=accessibility,best-practices --preset=desktop \
  --output=json --output-path=lh-login.json

node -e '
  for (const f of ["lh-landing.json", "lh-login.json"]) {
    const r = JSON.parse(require("fs").readFileSync(f, "utf8"));
    const a = Math.round(r.categories.accessibility.score * 100);
    const b = Math.round(r.categories["best-practices"].score * 100);
    console.log(`${f}: accessibility ${a}, best practices ${b}`);
  }
'
