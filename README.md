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
_TODO_

## Tests

_TODO_

## Seed demo data

_TODO_

## Notes

### Assumptions
_TODO_

### What I'd improve with more time
_TODO_
