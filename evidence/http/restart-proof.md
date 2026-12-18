# restart-proof

Recorded 2026-12-18T14:17:29.752Z against the real server (fresh database).

1. Created request #7: 201

2. Server stopped. GET /api/health -> connection refused

3. Server started again (no seeding of existing data). GET /api/requests/7 -> 200, title "Leaking pipe near the stage"

PASS: the request survived the restart because it is stored in the SQLite file, not in memory.
