# WatchTime server

## Setup

Use Node.js 20.19 or newer. From the repository root, enter the server directory, install its dependencies, copy the example environment file, and set `MONGODB_URI` to your MongoDB connection string in `.env`. The `.env` file is ignored by Git.

```powershell
Set-Location server
npm install
Copy-Item .env.example .env
npm start
```

The API listens on `PORT` (default `3000`) and connects to MongoDB with `MONGODB_URI`. Check `GET http://localhost:3000/api/health` to verify the API process is responsive. The frontend is not part of this phase.

## Monitored API endpoints

All monitor endpoints are under `/api/monitors`:

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/monitors` | Create a monitor |
| `GET` | `/api/monitors` | List monitors |
| `GET` | `/api/monitors/:id` | Read one monitor |
| `PATCH` | `/api/monitors/:id` | Update allowed monitor settings |
| `DELETE` | `/api/monitors/:id` | Wait for an in-flight check, then delete the monitor without deleting its history or incidents |

Example create request:

```json
{
  "name": "Public status page",
  "url": "https://status.example.org/health"
}
```

Optional create/update fields are `active`, `intervalSeconds` (10–86400), `timeoutMs` (100–120000), and `failureThreshold` (1–20). Defaults are a check every 60 seconds, 10-second timeout, 3 consecutive failures before an incident, and HTTP 2xx considered healthy. Active monitors are checked immediately when created or re-enabled. An open incident recovers after the first successful check.

Health checks use **GET only**. Custom methods, request headers, request bodies, response-body storage, and authentication are not supported. Target URLs must be HTTP(S), without embedded credentials. The server resolves the target and blocks it if any answer is private, reserved, loopback, link-local, or otherwise non-public IPv4/IPv6. Redirects are followed manually with a small limit and the destination is revalidated before connection. Connections use the vetted address while preserving the original HTTPS hostname for SNI and certificate verification.

## Tests and dependency audit

Run each command separately in a PowerShell terminal. Start by entering the backend directory:

```powershell
Set-Location 'C:\Users\Shivanth M\Downloads\WatchTime\server'
npm install
npm audit
```

Unit and HTTP integration tests use controlled DNS/network and model dependencies; they do not call public endpoints. The optional MongoDB integration test requires `MONGODB_TEST_URI` to target the exact `watchtime_test` database on `127.0.0.1` or `::1`; it rejects remote hosts and all other database names before connecting. It uses real Mongoose models with an injected health-check result sequence, creates no external HTTP traffic, and cleans up only its own uniquely identified records. It never drops the database or prints the URI or credentials. Do not point it at production.

Run the MongoDB-backed test and the full test suite as separate commands. Each command below sets the local test URI in that PowerShell process only:

```powershell
Set-Location 'C:\Users\Shivanth M\Downloads\WatchTime\server'; $env:MONGODB_TEST_URI='mongodb://127.0.0.1:27017/watchtime_test'; npm run test:mongodb
Set-Location 'C:\Users\Shivanth M\Downloads\WatchTime\server'; $env:MONGODB_TEST_URI='mongodb://127.0.0.1:27017/watchtime_test'; npm test
```

`npm run test:mongodb` checks real model persistence, creation-triggered immediate check, due scheduler checks, consecutive failures, a single open incident, recovery, and preserved history after deletion. If your local MongoDB requires authentication, keep credentials only in the terminal's environment variable; do not paste them into files or logs.

## Files

- `package.json`: backend dependencies, Node.js version requirement, and start/test scripts.
- `package-lock.json`: exact installed dependency versions.
- `.env.example`: safe local environment template; put real connection settings only in ignored `.env`.
- `.gitignore`: excludes local environment files and installed packages.
- `src/app.js`: configures Express routes and middleware.
- `src/server.js`: connects to MongoDB, initializes model indexes, starts the scheduler/API, and provides graceful stop behavior.
- `src/config/env.js`: loads and validates environment settings.
- `src/config/database.js`: opens the Mongoose connection.
- `src/models/api-monitor.model.js`: monitor URL, configuration, current status, failure count, and schedule timestamps.
- `src/models/monitor-check.model.js`: append-only health-check history with duration and sanitized outcome.
- `src/models/incident.model.js`: incident lifecycle; a unique partial index permits one open incident per monitor.
- `src/routes/health.routes.js`: `GET /api/health`.
- `src/routes/monitor.routes.js`: monitor REST route declarations.
- `src/controllers/monitor.controller.js`: validates monitor CRUD requests and handles immediate checks on create/reactivation.
- `src/services/target-url.js`: URL, DNS-answer, and IP-range checks that prevent requests to private/internal targets.
- `src/services/http-check.service.js`: GET-only HTTP checks, timing, timeout, and safe redirect handling.
- `src/services/monitoring.service.js`: stores check history and updates monitor and incident state.
- `src/services/monitor-scheduler.js`: runs immediate and due checks with one per-monitor overlap lock, and coordinates deletion with active checks.
- `src/middleware/error-handler.js`: returns consistent client errors and hides internal error details.
- `test/health.test.js` and `test/server.test.js`: Phase 1 health and Express setup regression tests.
- `test/unit/target-url.test.js`: safe URL, DNS, and IP range validation tests.
- `test/unit/http-check.test.js`: HTTP outcomes, timeout classification, and redirect handling tests.
- `test/unit/monitoring.service.test.js`: history, failure threshold, incident deduplication, and recovery tests.
- `test/unit/monitor-scheduler.test.js`: verifies immediate and scheduled checks share an overlap lock.
- `test/integration/monitors.test.js`: CRUD, URL validation, and history-preserving deletion tests, plus optional dedicated-database checks.
