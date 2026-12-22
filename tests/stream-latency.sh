#!/usr/bin/env bash
# QA-02 / NFR-02: a reply must reach the other open window within one second.
#
# Usage:  SESSION=<relay_session cookie> ./tests/stream-latency.sh [ticket id]
#
# Open the same consultation in two windows, run this in a terminal, post a
# reply from the other window, and read the arrival time of each line.

set -euo pipefail

BASE="${RELAY_BASE:-https://relay-care-zeta.vercel.app}"
TICKET="${1:-3}"
SESSION="${SESSION:?set SESSION to the relay_session cookie value}"

echo "listening on ${BASE}/api/stream?channel=ticket:${TICKET}"
curl -N -s -H "Cookie: relay_session=${SESSION}" \
  "${BASE}/api/stream?channel=ticket:${TICKET}" |
  while IFS= read -r line; do
    printf '%s %s\n' "$(date +%s%3N)" "$line"
  done
