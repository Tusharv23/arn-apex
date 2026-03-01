# Backend (API + WebSocket)

This repo’s backend is an Express server started from [backend/server.js](server.js). It exposes REST APIs under `/api/*`, a health endpoint at `/health`, and a WebSocket server on the same port.

## Prerequisites

- Node.js 18+
- PostgreSQL (reachable from your machine)

## Install

From the repo root:

```bash
npm install
```

> The backend uses the root `package.json` (there is no separate `backend/package.json`).

## Environment variables

The backend uses `dotenv` and reads a `.env` file from the **current working directory**.

- If you start the backend from the repo root (recommended), it will load the root `.env`.
- If you `cd backend` and run Node from there, `dotenv` will look for `backend/.env`.

### Required (for DB)

Set these in `.env` (the repo already contains defaults in the root `.env`):

```dotenv
DB_HOST=localhost
DB_PORT=5433
DB_NAME=arn_apex
DB_USER=postgres
DB_PASSWORD=password
```

### Common (optional)

```dotenv
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:8080
```

### Mini Indexer (optional)

Used by `backend/services/MiniIndexer` / `backend/services/EventEmitter.js`:

```dotenv
CONFIRMATION_DELAY=10000
FAILURE_RATE=0.1
```

### Email/Auth (optional)

These are referenced by some TypeScript controllers/libs (not required for the main mock-data routes):

```dotenv
ACCESS_TOKEN_SECRET=change-me
GMAIL_USER=you@gmail.com
GMAIL_PWD=app-password-or-token
DOMAIN=http://localhost:8080
```

## Run

### Development

From the repo root:

```bash
npm run backend
```

Server defaults to `http://localhost:3001`.

Health check:

```bash
curl -s http://localhost:3001/health | jq .
```

### Watch mode (auto-reload)

This repo defines a `backend:dev` script that uses `nodemon`:

```bash
npm run backend:dev
```

If `nodemon` is not installed yet:

```bash
npm install --save-dev nodemon
```

## Database notes

On startup, the server:

- authenticates to Postgres
- runs `sequelize.sync({ alter: true })` to create/update tables automatically

If Postgres is not running or credentials are wrong, startup will fail with a DB connection error.

## PostgreSQL via Docker (optional)

If you don’t have Postgres installed locally, you can run it with Docker. This command is aligned with the default root `.env` in this repo (notably `DB_PORT=5433`).

```bash
docker run --name arn-apex-postgres \
	-e POSTGRES_DB=arn_apex \
	-e POSTGRES_USER=postgres \
	-e POSTGRES_PASSWORD=password \
	-p 5433:5432 \
	-v arn_apex_pgdata:/var/lib/postgresql/data \
	-d postgres:16-alpine
```

Then start the backend (from repo root):

```bash
npm run backend
```

Useful Docker commands:

```bash
docker ps
docker logs -f arn-apex-postgres
docker stop arn-apex-postgres
docker start arn-apex-postgres
```

If you change the host port mapping (the left side of `-p`), update `DB_PORT` in `.env` to match.

## Troubleshooting

- **DB connection refused**: verify Postgres host/port in `.env` and that Postgres is running.
- **`.env` not being picked up**: run the server from the repo root (`npm run backend`) so `dotenv` loads the root `.env`.
- **CORS issues from frontend**: set `FRONTEND_URL` to your frontend origin (default is `http://localhost:8080`).
