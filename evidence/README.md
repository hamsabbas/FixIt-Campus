# Evidence index

All evidence was captured by running this project (`npm start` / `npm test` / `npm run evidence:http`) on a fresh database.

| Folder | What it shows |
|---|---|
| `http/` | J1, J2, J3, cancel, security and restart checks against the live server, each with the database before/after (`SUMMARY.txt`: 38/38 pass). Re-run with `npm run evidence:http`. |
| `ui/` | Final screenshots: sign-in, J1 list/filter/empty state, J2 duplicate 409 and created request, script text shown as text, J3 staff update and resolved history, mobile 390 px, keyboard focus. |
| `ui-before-fixes/` | The same screenshots taken before the accessibility and sign-in fixes. |
| `quality/` | `QUALITY-SUMMARY.md`, test output (original 8/8, final 9/9), axe before/after, Lighthouse reports before/after, keyboard log. |
| `diagnosis/` | Case 1 (malformed JSON returned 500) before/after/diff; sign-in email kept after an error (before/after); Case 2 (request disappeared) evidence; open defects. |
