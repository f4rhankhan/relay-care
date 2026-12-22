// QA-01 / NFR-01: how long does the consultation list take under load?
//
//   k6 run --vus 10 --duration 30s tests/inbox.js
//
// The session cookie is obtained once by signing in through the demo button
// in a browser and copying relay_session from the dev tools. It is passed in
// so the script never stores a password.

import http from "k6/http";
import { check, sleep } from "k6";

const BASE = __ENV.RELAY_BASE || "https://relay-care-zeta.vercel.app";
const SESSION = __ENV.RELAY_SESSION || "";

export const options = {
  vus: 10,
  duration: "30s",
  thresholds: {
    http_req_duration: ["p(95)<1500"], // NFR-01
    http_req_failed: ["rate<0.01"],
  },
};

const headers = SESSION
  ? { Cookie: `relay_session=${SESSION}` }
  : {};

export default function () {
  const res = http.get(`${BASE}/inbox`, { headers, tags: { name: "inbox" } });

  check(res, {
    "200 from /inbox": (r) => r.status === 200,
    "did not bounce to /login": (r) => !String(r.headers.Location || "").includes("/login"),
  });

  sleep(0.2);
}
