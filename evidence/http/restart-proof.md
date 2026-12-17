# restart-proof

Recorded 2026-12-16T22:51:42.509Z against the real server (fresh database).

1. Created request #7: 201

2. Server stopped. GET /api/health -> connection refused

3. Server started again (no seeding of existing data). GET /api/requests/7 -> 200, title "Leaking pipe near the stage"

PASS: the request survived the restart because it is stored in the SQLite file, not in memory.
