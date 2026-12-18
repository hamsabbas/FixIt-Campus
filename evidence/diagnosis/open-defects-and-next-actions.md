# Open defects and next actions

| ID | Defect | Evidence | Next action |
|---|---|---|---|
| D-1 | Cancelling deletes the request and its history (ON DELETE CASCADE), so nothing records that it was cancelled | case2-request-disappeared.md | Add a "Cancelled" status and a history row instead of DELETE |
| D-2 | The server keeps no request log (only the start-up line is printed) | case2 server log | Log method, route, user id, status and time for every change |
| D-3 | No limit on failed sign-in attempts | ../http/security.md (10 x 401, no 429) | Add a rate limit, e.g. 5 failures per 10 minutes, returning 429 |
| D-4 | Content-Security-Policy is switched off (helmet contentSecurityPolicy: false) | ../http/security.md headers | Enable a CSP that allows only self and Google Fonts |
| D-5 | FIXED in v1.1: demo passwords were hard-coded in server/db.js and shown on the sign-in page | tests/api.test.js and scripts/evidence-http.js now use random passwords; ui/01-login-desktop.png no longer shows passwords | Seed passwords are read from .env (SEED_STUDENT_PASSWORD, SEED_STAFF_PASSWORD); the server refuses to create the accounts without them |
| D-6 | Firefox and Safari not tested (Chrome and Edge tested) | ../quality/edge-test.png | Repeat J1-J3 in Firefox and Safari |
