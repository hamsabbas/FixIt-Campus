# security

Recorded 2026-12-18T14:42:12.260Z against the real server (fresh database).

### PASS - SQL injection text in search

**Request:** `GET /api/requests?q=' OR 1=1 --`

**Response:** 200 (expected 200)

```
{
  "requests": []
}
```

Database check: 0 rows returned (the text is a parameter, not SQL); all 4 rows still stored

### PASS - Script text is stored as plain text

**Request:** `POST /api/requests`

```
{
  "building": "C",
  "room": "Lab 2",
  "category": "lighting",
  "priority": "Low",
  "title": "<img src=x onerror=alert(1)>",
  "description": "<script>alert('xss')</script> lights are off"
}
```

**Response:** 201 (expected 201)

```
{
  "message": "Request #6 submitted.",
  "request": {
    "id": 6,
    "building_id": 3,
    "room_id": 10,
    "category": "lighting",
    "priority": "Low",
    "title": "<img src=x onerror=alert(1)>",
    "description": "<script>alert('xss')</script> lights are off",
    "status": "New",
    "reporter_id": 1,
    "created_at": "2026-12-18 14:42:11",
    "updated_at": "2026-12-18 14:42:11",
    "building_code": "C",
    "building_name": "Library Building",
    "room_code": "Lab 2",
    "reporter_name": "Nouran Ahmed",
    "history": [
      {
        "id": 11,
        "from_status": null,
        "to_status": "New",
        "note": "Request submitted",
        "created_at": "2026-12-18 14:42:11",
        "actor_name": "Nouran Ahmed",
        "actor_role": "student"
      }
    ]
  }
}
```

Database check: stored exactly as typed; the browser escapes it (see ui/xss-shown-as-text.png). XSS request id = 6

### PASS - Passwords are stored as bcrypt hashes

```
[
  {
    "email": "nouran.ahmed13@msa.edu.eg",
    "start": "$2a$10$",
    "len": 60
  },
  {
    "email": "hams.abbas@msa.edu.eg",
    "start": "$2a$10$",
    "len": 60
  },
  {
    "email": "ahmed.ayoub@msa.edu.eg",
    "start": "$2a$10$",
    "len": 60
  }
]
```

### Response headers on GET /api/auth/me

```
x-frame-options: SAMEORIGIN
x-content-type-options: nosniff
referrer-policy: no-referrer
strict-transport-security: max-age=31536000; includeSubDomains
content-security-policy: (not set)
x-powered-by: (not set)
```

Content-Security-Policy is not set because helmet is configured with contentSecurityPolicy: false (see open defects).

### Session cookie

```
fixit.sid=s%3ASNh_l30L8d6SLx-X3tZriV-t5iJ9oqYI.jWWN7pc%2FkFFqxw6Pug8CL8su7rlENOCQDKTaefqp9kU; Path=/; Expires=Fri, 18 Dec 2026 18:42:11 GMT; HttpOnly; SameSite=Lax
```

HttpOnly and SameSite=Lax are set; Secure is added when NODE_ENV=production.

### OPEN DEFECT - No limit on failed sign-in attempts

10 wrong passwords in a row:

```
401 401 401 401 401 401 401 401 401 401
```

All ten return 401; none is blocked (no 429).

### PASS - Malformed JSON (after the fix)

**Request:** `POST /api/auth/login`

```
{bad json
```

**Response:** 400 (expected 400)

```
{
  "error": "The request body is not valid JSON."
}
```

### PASS - Body over 30 KB (after the fix)

**Request:** `POST /api/auth/login`

```
(40 KB body)
```

**Response:** 413 (expected 413)

```
{
  "error": "The request body is too large."
}
```
