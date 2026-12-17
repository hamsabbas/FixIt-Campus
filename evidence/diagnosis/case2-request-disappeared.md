# Case 2 evidence: "My request #3 disappeared"

Reproduced on the real site: the student created request #3 ("Broken chair in study room"),
then pressed "Cancel this request" and confirmed. Screenshots: case2-1-request-created.png, case2-2-list-without-request.png.

## 1. GET /api/requests (no filters) -> 200
```
ids returned: [2, 1]
```
## 2. GET /api/requests/3 -> 404
```
{"error": "Request not found."}
```
## 3. Database
```
SELECT * FROM requests WHERE id=3;                    -> []  (no row)
SELECT * FROM request_history WHERE request_id=3;     -> []  (no history)
SELECT id,title,status FROM requests;                     -> [(1, 'Projector is not turning on', 'New'), (2, 'Air conditioning is not cooling', 'In progress')]
sqlite_sequence for requests                              -> [(3,)]
```
## 4. Server log (everything the server printed)
```
FixIt Campus running at http://localhost:3458
```
