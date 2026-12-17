# J3-update

Recorded 2026-12-16T22:51:42.508Z against the real server (fresh database).

### PASS - Student cannot change status

**Request:** `PATCH /api/requests/3/status`

```
{
  "status": "Assigned",
  "note": "Please assign"
}
```

**Response:** 403 (expected 403)

```
{
  "error": "You do not have permission to perform this action."
}
```

Database check: status still New, history still 1 rows

### PASS - Signed-out user cannot change status

**Request:** `PATCH /api/requests/3/status`

```
{
  "status": "Assigned",
  "note": "x"
}
```

**Response:** 401 (expected 401)

```
{
  "error": "Sign in is required."
}
```

Database check: status still New

### PASS - Skipping a step (New -> Resolved)

**Request:** `PATCH /api/requests/3/status`

```
{
  "status": "Resolved",
  "note": "Fixed it"
}
```

**Response:** 409 (expected 409)

```
{
  "error": "Invalid transition. The next status after New is Assigned."
}
```

Database check: status still New

### PASS - A note is required

**Request:** `PATCH /api/requests/3/status`

```
{
  "status": "Assigned",
  "note": ""
}
```

**Response:** 400 (expected 400)

```
{
  "error": "A valid status and a note are required."
}
```

Database check: status still New

### PASS - Staff moves request to Assigned

**Request:** `PATCH /api/requests/3/status`

```
{
  "status": "Assigned",
  "note": "Assigned to the network technician."
}
```

**Response:** 200 (expected 200)

```
{
  "message": "Request status updated.",
  "request": {
    "id": 3,
    "building_id": 1,
    "room_id": 2,
    "category": "wifi",
    "priority": "High",
    "title": "Wi-Fi keeps disconnecting",
    "description": "The connection drops repeatedly during lectures in this room.",
    "status": "Assigned",
    "reporter_id": 1,
    "created_at": "2026-12-16 22:51:41",
    "updated_at": "2026-12-16 22:51:41",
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
        "created_at": "2026-12-16 22:51:41",
        "actor_name": "Nouran Ahmed",
        "actor_role": "student"
      },
      {
        "id": 7,
        "from_status": "New",
        "to_status": "Assigned",
        "note": "Assigned to the network technician.",
        "created_at": "2026-12-16 22:51:41",
        "actor_name": "Ahmed Ayoub",
        "actor_role": "staff"
      }
    ]
  }
}
```

Database check: stored status Assigned; newest history row {"to_status":"Assigned","note":"Assigned to the network technician.","role":"staff"}

### PASS - Staff moves request to In progress

**Request:** `PATCH /api/requests/3/status`

```
{
  "status": "In progress",
  "note": "Access point is being checked."
}
```

**Response:** 200 (expected 200)

```
{
  "message": "Request status updated.",
  "request": {
    "id": 3,
    "building_id": 1,
    "room_id": 2,
    "category": "wifi",
    "priority": "High",
    "title": "Wi-Fi keeps disconnecting",
    "description": "The connection drops repeatedly during lectures in this room.",
    "status": "In progress",
    "reporter_id": 1,
    "created_at": "2026-12-16 22:51:41",
    "updated_at": "2026-12-16 22:51:41",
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
        "created_at": "2026-12-16 22:51:41",
        "actor_name": "Nouran Ahmed",
        "actor_role": "student"
      },
      {
        "id": 7,
        "from_status": "New",
        "to_status": "Assigned",
        "note": "Assigned to the network technician.",
        "created_at": "2026-12-16 22:51:41",
        "actor_name": "Ahmed Ayoub",
        "actor_role": "staff"
      },
      {
        "id": 8,
        "from_status": "Assigned",
        "to_status": "In progress",
        "note": "Access point is being checked.",
        "created_at": "2026-12-16 22:51:41",
        "actor_name": "Ahmed Ayoub",
        "actor_role": "staff"
      }
    ]
  }
}
```

Database check: stored status In progress; newest history row {"to_status":"In progress","note":"Access point is being checked.","role":"staff"}

### PASS - Resolution note too short

**Request:** `PATCH /api/requests/3/status`

```
{
  "status": "Resolved",
  "note": "ok"
}
```

**Response:** 400 (expected 400)

```
{
  "error": "Please provide a meaningful resolution note (at least 5 characters)."
}
```

Database check: status still In progress

### PASS - Staff resolves with a note

**Request:** `PATCH /api/requests/3/status`

```
{
  "status": "Resolved",
  "note": "Replaced the faulty access point."
}
```

**Response:** 200 (expected 200)

```
{
  "message": "Request status updated.",
  "request": {
    "id": 3,
    "building_id": 1,
    "room_id": 2,
    "category": "wifi",
    "priority": "High",
    "title": "Wi-Fi keeps disconnecting",
    "description": "The connection drops repeatedly during lectures in this room.",
    "status": "Resolved",
    "reporter_id": 1,
    "created_at": "2026-12-16 22:51:41",
    "updated_at": "2026-12-16 22:51:41",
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
        "created_at": "2026-12-16 22:51:41",
        "actor_name": "Nouran Ahmed",
        "actor_role": "student"
      },
      {
        "id": 7,
        "from_status": "New",
        "to_status": "Assigned",
        "note": "Assigned to the network technician.",
        "created_at": "2026-12-16 22:51:41",
        "actor_name": "Ahmed Ayoub",
        "actor_role": "staff"
      },
      {
        "id": 8,
        "from_status": "Assigned",
        "to_status": "In progress",
        "note": "Access point is being checked.",
        "created_at": "2026-12-16 22:51:41",
        "actor_name": "Ahmed Ayoub",
        "actor_role": "staff"
      },
      {
        "id": 9,
        "from_status": "In progress",
        "to_status": "Resolved",
        "note": "Replaced the faulty access point.",
        "creat
... (truncated)
```

Database check: stored status Resolved; 4 history rows: [{"from_status":null,"to_status":"New"},{"from_status":"New","to_status":"Assigned"},{"from_status":"Assigned","to_status":"In progress"},{"from_status":"In progress","to_status":"Resolved"}]

### PASS - No step after Resolved

**Request:** `PATCH /api/requests/3/status`

```
{
  "status": "Resolved",
  "note": "Again please"
}
```

**Response:** 409 (expected 409)

```
{
  "error": "Invalid transition. The next status after Resolved is none."
}
```
