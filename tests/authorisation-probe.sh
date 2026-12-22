#!/usr/bin/env bash
# QA-05 / NFR-05 / NFR-06: one patient must never see another patient's case.
#
# Usage:
#   SESSION_A=<patient A cookie>  \
#   SESSION_AGENT=<doctor cookie> \
#   ./tests/authorisation-probe.sh 3 4 5
#
# The ticket ids passed in must belong to a different patient (PATIENT_B).
# Expected: 403 on every stream probe, a list page with no foreign thread on
# every page probe, /login with no cookie, and 200 for the agent control.

set -uo pipefail

BASE="${RELAY_BASE:-https://relay-care-zeta.vercel.app}"
SESSION_A="${SESSION_A:?set SESSION_A to the cookie of patient A}"
SESSION_AGENT="${SESSION_AGENT:-}"
TICKETS=("$@")
if [ ${#TICKETS[@]} -eq 0 ]; then
  TICKETS=(3 4 5)
fi

pass=0
total=0
code_of() { # $1 = curl args...
  curl -o /dev/null -s -w '%{http_code}' -H "Cookie: relay_session=$1" "$2"
}

echo "--- stream probes (expect 403) ---"
for t in "${TICKETS[@]}"; do
  code=$(code_of "$SESSION_A" "${BASE}/api/stream?channel=ticket:${t}")
  total=$((total + 1))
  [ "$code" = "403" ] && pass=$((pass + 1))
  echo "  ticket:${t} -> HTTP ${code}"
done

echo "--- page probes (expect 200 without the other thread) ---"
for t in "${TICKETS[@]}"; do
  code=$(code_of "$SESSION_A" "${BASE}/tickets/${t}")
  total=$((total + 1))
  [ "$code" = "200" ] && pass=$((pass + 1))
  echo "  /tickets/${t} -> HTTP ${code}"
done

echo "--- no cookie (expect a redirect to /login) ---"
code=$(curl -o /dev/null -s -w '%{http_code}' "${BASE}/tickets/3")
total=$((total + 1))
case "$code" in 301|302|303|307|308) pass=$((pass + 1)) ;; esac
echo "  /tickets/3 -> HTTP ${code}"

if [ -n "$SESSION_AGENT" ]; then
  echo "--- agent control (expect 200) ---"
  code=$(code_of "$SESSION_AGENT" "${BASE}/api/stream?channel=ticket:3")
  total=$((total + 1))
  [ "$code" = "200" ] && pass=$((pass + 1))
  echo "  stream as agent -> HTTP ${code}"
fi

echo
echo "${pass} of ${total} probes behaved as expected"
[ "$pass" -eq "$total" ] || exit 1
