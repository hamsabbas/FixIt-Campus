# J1-browse

Recorded 2026-12-18T14:17:29.740Z against the real server (fresh database).

### PASS - Signed-out list is refused

**Request:** `GET /api/requests`

**Response:** 401 (expected 401)

```
{
  "error": "Sign in is required."
}
```

### PASS - Student signs in

**Request:** `POST /api/auth/login`

```
{
  "email": "nouran.ahmed13@msa.edu.eg",
  "password": "(hidden)"
}
```

**Response:** 200 (expected 200)

```
{
  "user": {
    "id": 1,
    "name": "Nouran Ahmed",
    "email": "nouran.ahmed13@msa.edu.eg",
    "role": "student"
  }
}
```

Set-Cookie: `fixit.sid=s%3AUYAAfy_xwnczXQQPg2FNwY0COi7AoPow.mLei%2BwOI28Reeof8d3aET4EePg1uBVzpsDWT5kllw1I; Path=/; Expires=Fri, 18 Dec 2026 18:17:28 GMT; HttpOnly; SameSite=Lax`

### PASS - List all requests

**Request:** `GET /api/requests`

**Response:** 200 (expected 200)

```
{
  "requests": [
    {
      "id": 2,
      "title": "Air conditioning is not cooling",
      "description": "The AC is running but the room remains warm during lectures.",
      "category": "ac",
      "priority": "Medium",
      "status": "In progress",
      "created_at": "2026-12-18 14:17:28",
      "updated_at": "2026-12-18 14:17:28",
      "building_code": "B",
      "building_name": "Main Academic Building",
      "room_code": "202",
      "reporter_name": "Hams Abbas"
    },
    {
      "id": 1,
      "title": "Projector is not turning on",
      "description": "The projector in this classroom does not respond when the power button is pressed.",
      "category": "projector",
      "priority": "High",
      "status": "New",
      "created_at": "2026-12-18 14:17:28",
      "updated_at": "2026-12-18 14:17:28",
      "building_code": "A",
      "building_name": "Engineering Building",
      "room_code": "101",
      "reporter_name": "Nouran Ahmed"
    }
  ]
}
```

Database check: API returned 2 rows; SELECT COUNT(*) FROM requests = 2

### PASS - Filter: Building B, Air conditioning, Open

**Request:** `GET /api/requests?building=B&category=ac&status=open`

**Response:** 200 (expected 200)

```
{
  "requests": [
    {
      "id": 2,
      "title": "Air conditioning is not cooling",
      "description": "The AC is running but the room remains warm during lectures.",
      "category": "ac",
      "priority": "Medium",
      "status": "In progress",
      "created_at": "2026-12-18 14:17:28",
      "updated_at": "2026-12-18 14:17:28",
      "building_code": "B",
      "building_name": "Main Academic Building",
      "room_code": "202",
      "reporter_name": "Hams Abbas"
    }
  ]
}
```

Database check: API ids [2] = SQL ids [2]

### PASS - Search with no match returns an empty list

**Request:** `GET /api/requests?q=zzzz-no-match`

**Response:** 200 (expected 200)

```
{
  "requests": []
}
```

Database check: 0 rows returned

### PASS - Invalid status filter

**Request:** `GET /api/requests?status=done`

**Response:** 400 (expected 400)

```
{
  "error": "Invalid status filter."
}
```

### PASS - Invalid building filter

**Request:** `GET /api/requests?building=Z`

**Response:** 400 (expected 400)

```
{
  "error": "Invalid building filter."
}
```

### PASS - Request details with history

**Request:** `GET /api/requests/2`

**Response:** 200 (expected 200)

```
{
  "request": {
    "id": 2,
    "building_id": 2,
    "room_id": 6,
    "category": "ac",
    "priority": "Medium",
    "title": "Air conditioning is not cooling",
    "description": "The AC is running but the room remains warm during lectures.",
    "status": "In progress",
    "reporter_id": 2,
    "created_at": "2026-12-18 14:17:28",
    "updated_at": "2026-12-18 14:17:28",
    "building_code": "B",
    "building_name": "Main Academic Building",
    "room_code": "202",
    "reporter_name": "Hams Abbas",
    "history": [
      {
        "id": 2,
        "from_status": null,
        "to_status": "New",
        "note": "Request submitted",
        "created_at": "2026-12-18 14:17:28",
        "actor_name": "Hams Abbas",
        "actor_role": "student"
      },
      {
        "id": 3,
        "from_status": "New",
        "to_status": "Assigned",
        "note": "Assigned to maintenance team",
        "created_at": "2026-12-18 14:17:28",
        "actor_name": "Ahmed Ayoub",
        "actor_role": "staff"
      },
      {
        "id": 4,
        "from_status": "Assigned",
        "to_status": "In progress",
        "note": "Inspection started",
        "created_at": "2026-12-18 14:17:28",
        "actor_name": "Ahmed Ayoub",
        "actor_role": "staff"
      }
    ]
  }
}
```

Database check: 3 history rows, same as the database

### PASS - Unknown request id

**Request:** `GET /api/requests/999`

**Response:** 404 (expected 404)

```
{
  "error": "Request not found."
}
```
