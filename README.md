# CompileFox — Slow Query

The task dashboard returns the right data, but the filtered view gets slower as the task table grows. Reproduce the delay, inspect the query plan, and improve the database work without changing the API behavior.

This project is intentionally inefficient. Keep the filters, ordering, totals, and pagination correct while you investigate.

## Requirements

- Node.js 20+
- npm
- Docker with Compose, or PostgreSQL 16

The supplied database credentials and local API are for this challenge on your own machine only. Do not reuse them for a shared or production service.

## Start locally with Docker

From this project root:

```bash
npm ci
cp .env.example .env
docker compose up -d --wait
npm run db:setup
```

`db:setup` creates an isolated `challenge_004` schema and loads eight projects and 150,000 deterministic task records anchored to 2026-10-09. Rerunning it resets only `challenge_004.tasks`; other schemas and tables are left alone. The local API defaults to that seeded date so a fresh setup immediately shows results.

For a local PostgreSQL installation, create a dedicated database and user for this challenge, set `DATABASE_URL` in `.env`, then run `npm run db:setup`. The script is intended for a local challenge database, not a production database.

## Run the application

In one terminal:

```bash
npm run api
```

In a second terminal:

```bash
npm run dev
```

Open the Vite URL (usually `http://localhost:5173`). The frontend proxies `/api` to the NestJS API bound to `127.0.0.1:3001`.

## Incident

Operations reports that selecting **Blocked** tasks for a day can take several seconds. The dashboard still shows the expected tasks. Its request timer and the API's filtered query are evidence; compare the number of rows returned with the work shown by PostgreSQL's query plan.

Inspect the relevant query with `EXPLAIN (ANALYZE, BUFFERS)`. Do not start by changing the API response or removing the date filter.

## Tests

```bash
npm test
```

The API behavior, ordering, and pagination checks should pass on the starter. The query-plan efficiency check is expected to fail until the database work is improved. It measures how much of the seeded `tasks` table the selective list query touches; it does not require a particular index definition.

The suite needs the seeded PostgreSQL database from `npm run db:setup`.

## Project map

- `backend/src/tasks/` — task-list API and query
- `backend/src/database/schema.sql` — database structure
- `backend/src/database/seed.sql` — deterministic large dataset
- `frontend/src/` — dashboard and filters
- `backend/tests/` — public API and query-plan contracts

## Hints

1. Compare the rows returned with the rows examined, not only the wall-clock time.
2. Read the plan from the bottom up. Which node visits most of the task table?
3. Inspect how the selected date is applied to the timestamp.
