# Case 1 BEFORE the fix (original code)

$ curl -i -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{bad json"
```
HTTP/1.1 500 Internal Server Error
Content-Type: application/json; charset=utf-8
{"error":"An unexpected server error occurred."}

```

$ POST /api/auth/login with a 40 KB body (limit is 30 KB)
```
HTTP/1.1 500 Internal Server Error
{"error":"An unexpected server error occurred."}

```

Server log:
```
FixIt Campus running at http://localhost:3112
Request error: Expected property name or '}' in JSON at position 1 (line 1 column 2)
Request error: request entity too large
```
