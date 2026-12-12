# Sweety – Blood Glucose Tracker

MERN-style app (Node.js + Express + PostgreSQL + React) to record up to 4 daily blood glucose readings and view daily / monthly reports.

## Features

- Sign up and log in (bcrypt-hashed passwords, JWT). Each user only sees their own readings.
- Add, view, edit and delete glucose readings in 4 daily slots, with clear validation messages.
- Daily, month-to-date and previous-month reports: highest, lowest, average and count, with an empty state.
- Seed script with a demo user, Docker Compose for PostgreSQL, and automated tests.

## Screenshots

Log in as the demo user (`demo@example.com` / `demo1234`) after running the seed script.

| | |
|---|---|
| **Sign up / log in** | ![Sign up and log in](screenshots/01-login.png) |
| **Daily readings and add form** | ![Daily readings](screenshots/02-daily-readings.png) |
| **Validation error** | ![Validation error](screenshots/03-validation-error.png) |
| **Reports** (daily, month to date, monthly) | ![Reports](screenshots/04-reports.png) |
| **Empty state** (a day with no readings) | ![Empty state](screenshots/05-empty-state.png) |

## Project structure

```
server/   Express API + PostgreSQL
client/   React frontend
```

## Install

Requires Node.js 22 or newer (developed and tested on Node 24) and PostgreSQL 16.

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

**Readings**
- A value must be a whole number from 40 to 600 mg/dl. Decimals and text get the same "between 40 and 600" message.
- "Date cannot be in the future" is checked against the server's local date, and in the browser against the user's local date. A user in a very different timezone could see a one-day difference around midnight. There is no per-user timezone.
- The 4 slots are stored as keys (`morning`, `after_breakfast`, `after_lunch`, `after_dinner`) and shown with friendly labels.
- Because there are exactly 4 slots and only one reading per slot per day is allowed, the "max 4 per day" rule can only ever trigger when a day is already full. In that case the user sees the "4 readings" message, not the "duplicate slot" one.
- Editing a reading replaces its date, slot and value (`PUT`). The same rules apply, and a reading does not count against itself.
- Asking for another user's reading returns 404, not 403, so the API does not reveal which ids exist.

**Reports**
- The "Monthly" report is the whole previous month. That means the month before the month of the *selected* date, not before today. For 15 Oct 2026 it is 1–30 Sep 2026.
- The selected report date cannot be in the future, the same as for readings.
- The average is rounded to 1 decimal, with .5 rounding up. A range with no readings returns `count: 0` and `null` values, and the UI shows an empty state.
- The 3 reports come from one `GET /reports?date=` call, and the cards refresh after any add, edit or delete.

**Accounts and security**
- Passwords must be at least 8 characters and are hashed with bcrypt (`bcryptjs`, so it installs without a native build on Windows). Emails are unique regardless of letter case.
- Login uses the same error for an unknown email and a wrong password, so nobody can check which emails exist.
- Login returns a JWT that lasts 1 day (`JWT_EXPIRES_IN`) and is kept in `localStorage`. This is simple, but a script injected into the page could read it.
- Rules are enforced in three places: the browser (instant feedback), the API (the messages users see) and database constraints (value range, allowed slots, one reading per slot per day, unique email). The database is the last line of defence, for example when two requests arrive at the same moment.

**Other**
- The demo user and sample data are generated from a fixed seed, so they are the same every run. Re-running `npm run db:seed` resets only the demo user.
- The integration tests create their own users with unique emails and delete them when done. They use the database in `DATABASE_URL`, so run them against a development database.
- There is no migration framework. `db/schema.sql` is written to be safe to run more than once.

### What I'd improve with more time

- **Sessions:** use short-lived access tokens with an httpOnly cookie and a refresh token, instead of `localStorage`. Add a log out that invalidates the token.
- **API hardening:** rate limiting on login and register, `helmet` security headers, and stricter email checks or email verification.
- **Timezones:** store each user's timezone so "today" and the future-date rule are always correct for them.
- **Frontend tests:** React Testing Library tests for the reading form (all error messages) and the reports cards.
- **Pagination and charts:** `?page=&limit=` on `GET /readings`, and a line chart of the month's readings.
- **Database tooling:** a real migration tool with versioned migrations, and a separate test database so the integration tests never touch development data.
- **Delivery:** CI that runs the tests on every push, and a Dockerfile for the server and client (only PostgreSQL is in `docker-compose.yml` today).
- **Product:** colour hints for low and high readings, mmol/L as an option, an export to CSV, and the optional doctor role.
- **UI polish:** an accessibility check with a screen reader, a nicer layout on small phones, and in-page confirmations instead of the browser's `confirm` pop-up for delete.
