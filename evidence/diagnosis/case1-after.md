# Case 1 AFTER the fix (error handler in server/app.js)

$ curl -i -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{bad json"
```
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8
{"error":"The request body is not valid JSON."}

```

$ POST /api/auth/login with a 40 KB body (limit is 30 KB)
```
HTTP/1.1 413 Payload Too Large
{"error":"The request body is too large."}

```

$ a valid sign-in still works
```
HTTP/1.1 200 OK
```

Server log (client errors are no longer logged as server errors):
```
FixIt Campus running at http://localhost:3112
```

Regression test added: tests/api.test.js "Regression: malformed JSON returns 400 and an oversized body returns 413 (not 500)".
It fails on the original code (8 pass, 1 fail) and passes after the fix (9/9).
