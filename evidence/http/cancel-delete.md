# cancel-delete

Recorded 2026-12-18T14:17:29.751Z against the real server (fresh database).

### PASS - Student cannot cancel a request that is not New

**Request:** `DELETE /api/requests/2`

**Response:** 403 (expected 403)

```
{
  "error": "You can cancel only your own request while it is New."
}
```

Database check: request #2 still stored

### PASS - Staff cannot cancel

**Request:** `DELETE /api/requests/1`

**Response:** 403 (expected 403)

```
{
  "error": "You do not have permission to perform this action."
}
```

### PASS - Owner cancels own New request #5

**Request:** `DELETE /api/requests/5`

**Response:** 200 (expected 200)

```
{
  "message": "Your request was cancelled."
}
```

Database check: row deleted and its history deleted too (ON DELETE CASCADE): no record of the cancellation is kept
