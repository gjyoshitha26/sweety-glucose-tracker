# Sweety – Blood Glucose Tracker

MERN-style app (Node.js + Express + PostgreSQL + React) to record up to 4 daily blood glucose readings and view daily / monthly reports.

> Work in progress. Sections below are filled in as features are built.

## Project structure

```
server/   Express API + PostgreSQL
client/   React frontend
```

## Install

Requires Node.js 18+ and PostgreSQL.

```bash
git clone https://github.com/gjyoshitha26/sweety-glucose-tracker.git
cd sweety-glucose-tracker
cp .env.example .env   # then edit the values
cd server && npm install
cd ../client && npm install
```

## Database setup

1. Start PostgreSQL with Docker (creates a `sweety` database):
   ```bash
   docker compose up -d
   ```
   Or install PostgreSQL yourself and run `createdb sweety`.
2. Set `DATABASE_URL` in `.env` (see `.env.example`).
3. Create the tables:
   ```bash
   cd server
   npm run db:migrate
   ```

Schema: [server/db/schema.sql](server/db/schema.sql). Rules like value 40–600, the 4 allowed slots and one reading per slot per day are enforced by database constraints as well as by API validation.

## API

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | /auth/register | no | name, email, password (min 8 chars) -> user + token |
| POST | /auth/login | no | email, password -> user + token |
| GET | /auth/me | Bearer token | current user |
| GET | /readings | Bearer token | your readings, newest first. Optional `?date=YYYY-MM-DD` |
| POST | /readings | Bearer token | `{ date, slot, value }` -> created reading |
| PUT | /readings/:id | Bearer token | replace date, slot and value of your reading |
| DELETE | /readings/:id | Bearer token | delete your reading |
| GET | /reports | Bearer token | `?date=YYYY-MM-DD` (default today, not in the future) -> daily, month-to-date and previous-month reports |

Reports return `{ count, highest, lowest, average }` per range (average rounded to 1 decimal). With no readings, `count` is 0 and the other values are `null`. The daily report also lists each reading with its slot.

Slots: `morning`, `after_breakfast`, `after_lunch`, `after_dinner`. Validation failures return `{ "error": "<message>" }` with 400 (bad input) or 409 (duplicate slot / day already has 4 readings). A reading that belongs to someone else returns 404.

Passwords are hashed with bcrypt (bcryptjs). Send the token as `Authorization: Bearer <token>`.

## Run

### Server

```bash
cd server
npm run dev    # auto-reload (nodemon)
npm start      # plain node
```

Check it works: http://localhost:5000/health returns `{"status":"ok"}`.

### Client

```bash
cd client
npm run dev      # http://localhost:5173
npm run build    # production build
```

The client reads `VITE_API_URL` (default `http://localhost:5000`) from the root `.env`. Start the server first. The token is kept in `localStorage`.

## Tests

```bash
cd server
npm test
```

Uses Node's built-in test runner (no extra packages).

| File | What it covers | Needs database |
|---|---|---|
| `test/validation.test.js` | reading rules: required value, 40–600 whole numbers, future dates, slots | no |
| `test/reports.test.js` | report date ranges (month/year boundaries, leap years) and stats rounding | no |
| `test/seed.test.js` | seed data never breaks the API rules | no |
| `test/http.test.js` | auth required on every protected route, input errors, no-body requests | no |
| `test/integration.test.js` | register/login, duplicate slot, max 4 per day, edit/delete, users cannot touch each other's readings, report numbers | yes |

The integration tests use `DATABASE_URL` (start Postgres and run `npm run db:migrate` first). They are skipped automatically if the database is not reachable. They create their own users with unique emails and delete them afterwards, so they do not touch your demo data.

## Seed demo data

```bash
cd server
npm run db:seed
```

Creates a demo user with about two months of sample readings (some days have fewer than 4, so every report has data). Log in with:

- Email: `demo@example.com`
- Password: `demo1234`

Running it again resets the demo user's data. It refuses to run when `NODE_ENV=production`.

## Notes

### Assumptions
_TODO_

### What I'd improve with more time
_TODO_
