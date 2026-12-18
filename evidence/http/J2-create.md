# J2-create

Recorded 2026-12-18T14:17:29.741Z against the real server (fresh database).

### PASS - Valid request is created

**Request:** `POST /api/requests`

```
{
  "building": "A",
  "room": "102",
  "category": "wifi",
  "priority": "High",
  "title": "Wi-Fi keeps disconnecting",
  "description": "The connection drops repeatedly during lectures in this room."
}
```

**Response:** 201 (expected 201)

```
{
  "message": "Request #3 submitted.",
  "request": {
    "id": 3,
    "building_id": 1,
    "room_id": 2,
    "category": "wifi",
    "priority": "High",
    "title": "Wi-Fi keeps disconnecting",
    "description": "The connection drops repeatedly during lectures in this room.",
    "status": "New",
    "reporter_id": 1,
    "created_at": "2026-12-18 14:17:28",
    "updated_at": "2026-12-18 14:17:28",
    "building_code": "A",
    "building_name": "Engineering Building",
    "room_code": "102",
    "reporter_name": "Nouran Ahmed",
    "history": [
      {
        "id": 5,
        "from_status": null,
        "to_status": "New",
        "note": "Request submitted",
        "created_at": "2026-12-18 14:17:28",
        "actor_name": "Nouran Ahmed",
        "actor_role": "student"
      }
    ]
  }
}
```

Database check: count 2 -> 3; stored row {"id":3,"status":"New","reporter_id":1,"title":"Wi-Fi keeps disconnecting"}; history [{"to_status":"New","note":"Request submitted"}]

### PASS - Missing fields

**Request:** `POST /api/requests`

```
{
  "building": "A",
  "title": "Broken door"
}
```

**Response:** 400 (expected 400)

```
{
  "error": "All fields are required."
}
```

Database check: count unchanged (3)

### PASS - Title too short

**Request:** `POST /api/requests`

```
{
  "building": "A",
  "room": "201",
  "category": "wifi",
  "priority": "High",
  "title": "Bad",
  "description": "The connection drops repeatedly during lectures in this room."
}
```

**Response:** 400 (expected 400)

```
{
  "error": "Title must be 5–80 characters."
}
```

Database check: count unchanged (3)

### PASS - Description too short

**Request:** `POST /api/requests`

```
{
  "building": "A",
  "room": "201",
  "category": "wifi",
  "priority": "High",
  "title": "Wi-Fi keeps disconnecting",
  "description": "short"
}
```

**Response:** 400 (expected 400)

```
{
  "error": "Description must be 10–1000 characters."
}
```

Database check: count unchanged (3)

### PASS - Category not allowed

**Request:** `POST /api/requests`

```
{
  "building": "A",
  "room": "201",
  "category": "elevator",
  "priority": "High",
  "title": "Wi-Fi keeps disconnecting",
  "description": "The connection drops repeatedly during lectures in this room."
}
```

**Response:** 400 (expected 400)

```
{
  "error": "Choose a valid maintenance category."
}
```

Database check: count unchanged (3)

### PASS - Priority not allowed

**Request:** `POST /api/requests`

```
{
  "building": "A",
  "room": "201",
  "category": "wifi",
  "priority": "Urgent",
  "title": "Wi-Fi keeps disconnecting",
  "description": "The connection drops repeatedly during lectures in this room."
}
```

**Response:** 400 (expected 400)

```
{
  "error": "Choose a valid priority."
}
```

Database check: count unchanged (3)

### PASS - Room does not belong to the building

**Request:** `POST /api/requests`

```
{
  "building": "A",
  "room": "Auditorium",
  "category": "wifi",
  "priority": "High",
  "title": "Wi-Fi keeps disconnecting",
  "description": "The connection drops repeatedly during lectures in this room."
}
```

**Response:** 400 (expected 400)

```
{
  "error": "The selected room does not belong to this building."
}
```

Database check: count unchanged (3)

### PASS - Building does not exist

**Request:** `POST /api/requests`

```
{
  "building": "Z",
  "room": "101",
  "category": "wifi",
  "priority": "High",
  "title": "Wi-Fi keeps disconnecting",
  "description": "The connection drops repeatedly during lectures in this room."
}
```

**Response:** 400 (expected 400)

```
{
  "error": "The selected building does not exist."
}
```

Database check: count unchanged (3)

### PASS - Duplicate open request (same room and category)

**Request:** `POST /api/requests`

```
{
  "building": "A",
  "room": "101",
  "category": "projector",
  "priority": "Low",
  "title": "Projector still broken",
  "description": "The projector in room 101 still does not turn on."
}
```

**Response:** 409 (expected 409)

```
{
  "error": "An open request already exists for this room and category.",
  "existingRequest": {
    "id": 1,
    "title": "Projector is not turning on",
    "status": "New"
  }
}
```

Database check: count unchanged (3); existing request #1

### PASS - Staff cannot create a request

**Request:** `POST /api/requests`

```
{
  "building": "A",
  "room": "201",
  "category": "wifi",
  "priority": "High",
  "title": "Wi-Fi keeps disconnecting",
  "description": "The connection drops repeatedly during lectures in this room."
}
```

**Response:** 403 (expected 403)

```
{
  "error": "You do not have permission to perform this action."
}
```

Database check: count unchanged

### PASS - A reporter_id in the body is ignored

**Request:** `POST /api/requests`

```
{
  "building": "A",
  "room": "Lab 1",
  "category": "lighting",
  "priority": "High",
  "title": "Lights flickering",
  "description": "The connection drops repeatedly during lectures in this room.",
  "reporter_id": 2
}
```

**Response:** 201 (expected 201)

```
{
  "message": "Request #4 submitted.",
  "request": {
    "id": 4,
    "building_id": 1,
    "room_id": 4,
    "category": "lighting",
    "priority": "High",
    "title": "Lights flickering",
    "description": "The connection drops repeatedly during lectures in this room.",
    "status": "New",
    "reporter_id": 1,
    "created_at": "2026-12-18 14:17:28",
    "updated_at": "2026-12-18 14:17:28",
    "building_code": "A",
    "building_name": "Engineering Building",
    "room_code": "Lab 1",
    "reporter_name": "Nouran Ahmed",
    "history": [
      {
        "id": 6,
        "from_status": null,
        "to_status": "New",
        "note": "Request submitted",
        "created_at": "2026-12-18 14:17:28",
        "actor_name": "Nouran Ahmed",
        "actor_role": "student"
      }
    ]
  }
}
```

Database check: stored reporter_id = 1 (the signed-in student), not 2
