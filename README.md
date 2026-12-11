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

_TODO_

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
