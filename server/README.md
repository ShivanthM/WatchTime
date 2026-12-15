# WatchTime server

## Setup

From the repository root, install the server dependencies and copy `.env.example` to `.env`. Set `MONGODB_URI` to the MongoDB instance you want to use; `.env` is ignored by Git.

```powershell
npm --prefix server install
Copy-Item server\.env.example server\.env
npm --prefix server start
```

The API listens on `PORT` (default `3000`) and connects to MongoDB using `MONGODB_URI`. Check `GET http://localhost:3000/api/health` for the service health response. Run `npm --prefix server test` to execute tests; they do not require a live MongoDB instance.

## Files

- `package.json`: backend dependencies and start/test scripts; `package-lock.json` records exact installed versions.
- `.env.example`: safe local configuration template. Add real local settings to `.env`, never to this example.
- `.gitignore`: prevents local environment settings and installed packages from being committed.
- `src/app.js`: configures the Express application, routes, not-found handling, and central error middleware.
- `src/server.js`: connects to MongoDB and starts the HTTP listener.
- `src/config/env.js`: loads and validates environment settings.
- `src/config/database.js`: opens the Mongoose connection.
- `src/routes/health.routes.js`: implements `GET /api/health`.
- `src/middleware/error-handler.js`: returns consistent JSON for route errors.
- `test/health.test.js`: checks the health endpoint response.
- `test/server.test.js`: checks app setup and centralized not-found handling.
