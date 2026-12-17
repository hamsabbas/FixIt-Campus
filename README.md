# FixIt Campus — A Campus Maintenance Service Desk

A responsive web application for reporting and managing maintenance problems in university buildings.

## Technology

- Front end: semantic HTML5, CSS, plain JavaScript ES modules
- Server/API: Node.js, Express, express-session
- Database: SQLite via better-sqlite3
- Password hashing: bcryptjs
- Security middleware: Helmet
- API tests: Node's built-in test runner + Supertest

## Requirements

- Node.js 20 or newer
- npm

## Run locally

1. Extract the project ZIP and open the `FixIt-Campus` folder in a terminal.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env`. Change `SESSION_SECRET` to a long random value.
4. Create the database and sample records:

   ```bash
   npm run db:seed
   ```

   The server also initializes the schema and seeds an empty database automatically.
5. Start the application:

   ```bash
   npm start
   ```

6. Open `http://localhost:3000`.

The SQLite database is stored at `data/fixit-campus.sqlite`. It is persistent and is not deleted when the server restarts.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Student | `nouran.ahmed13@msa.edu.eg` | `Student123!` |
| Student | `hams.abbas@msa.edu.eg` | `Student123!` |
| Staff | `ahmed.ayoub@msa.edu.eg` | `Staff123!` |

These are development/demo accounts only. Change them before any real deployment. The application is not connected to MSA's real login system.

## Three required user journeys

### J1 — Browse or discover

1. Sign in as either demo user.
2. Open **Requests**.
3. Search by keyword or filter by building, category, status and priority.
4. Open a request to inspect its description and status history.
5. Try an invalid API filter, for example `GET /api/requests?status=done`; the server returns `400`.

### J2 — Create or submit

1. Sign in as the student.
2. Choose **New request** and complete the labeled form.
3. The server validates required fields, title/description lengths, building/room relationship, category, priority and duplicates.
4. A successful submission returns `201 Created`, saves the reporter from the authenticated session, creates the first history record and displays the new request.
5. Try submitting another open request for the same room and category; the server returns `409 Conflict`.

### J3 — Review or update

1. Sign in as staff and open a request.
2. Move it through **New → Assigned → In progress → Resolved**, adding a note at every step.
3. A resolution note is mandatory.
4. A student attempting the staff status endpoint receives `403`; an unauthenticated request receives `401`.
5. A student can cancel only their own request while it is still **New**.

## API overview

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/login` | Public | Sign in |
| POST | `/api/auth/logout` | Signed in | Sign out |
| GET | `/api/auth/me` | Public | Current session user |
| GET | `/api/meta` | Signed in | Buildings, rooms and allowed values |
| GET | `/api/requests` | Signed in | Search/filter requests |
| GET | `/api/requests/:id` | Signed in | Request and status history |
| POST | `/api/requests` | Student | Create a request |
| PATCH | `/api/requests/:id/status` | Staff | Progress a request |
| DELETE | `/api/requests/:id` | Owner/student | Cancel own New request |

### Request validation rules

- Title: 5–80 characters.
- Description: 10–1000 characters.
- Building and room must exist, and the room must belong to the selected building.
- Category and priority must be allowed values.
- An open request for the same room and category is a duplicate (`409`).
- Status transitions must follow the defined order.
- A resolution note is required to mark a request Resolved.
- User-supplied text is rendered as text, not injected as HTML.

## Tests

Run:

```bash
npm test
```

The 9 API tests cover successful and invalid requests, duplicate detection, role restrictions, invalid transitions, resolution-note requirements and the malformed-JSON regression. Tests use an in-memory SQLite database so they do not alter the normal demo database.

To record HTTP and database evidence against the real server (fresh temporary database):

```bash
npm run evidence:http
```

Results are written to `evidence/http/` (38 checks).

## Evidence folder

See `evidence/README.md` for the index of captured evidence.

## Project structure

```text
FixIt-Campus/
├── public/
│   ├── index.html
│   ├── css/styles.css
│   └── js/
│       ├── app.js
│       ├── api.js
│       └── ui.js
├── server/
│   ├── app.js
│   ├── db.js
│   ├── seed.js
│   └── server.js
├── scripts/
│   └── evidence-http.js
├── tests/
│   └── api.test.js
├── data/
├── evidence/
├── .env.example
├── .gitignore
└── package.json
```

## Scope limitations

This version follows the approved proposal: no photo/file uploads, email/SMS notifications, real-time chat, MSA SSO, production hosting, spare-parts inventory, staff scheduling, analytics dashboard, mobile app or AI features.

## Before submission

- Run the app and tests on the computer you will use for the demo.
- Capture real UI, HTTP, validation, persistence, accessibility and security evidence.
- Confirm the final Git commit/tag and push meaningful commits to the team's repository.
- Every team member should be able to explain one complete browser → HTTP → server → database → response → UI journey.
