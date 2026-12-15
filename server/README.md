# WatchTime – Backend

The WatchTime backend is built using Node.js, Express.js, and MongoDB. It provides REST APIs for managing monitors, performing automated HTTP health checks, recording check history, and managing incidents.

## Features

- REST API for monitor management.
- MongoDB persistence using Mongoose.
- Automated HTTP health checks.
- Periodic monitoring through a scheduler.
- Immediate checks when monitors are created or reactivated.
- Configurable check intervals and request timeouts.
- Consecutive failure detection.
- Automatic incident creation after three consecutive failures.
- Incident recovery after a successful check.
- Historical check records.
- Monitor check-history API.
- Incident listing and status filtering.
- Centralized error handling.
- Input validation.
- Protection against unsafe URLs and private network targets.

## Technologies Used

- Node.js
- Express.js
- MongoDB
- Mongoose
- dotenv
- Node.js Test Runner
- Supertest

## Backend Architecture

The backend is organized into separate application, configuration, model, route, controller, service, scheduler, and test modules.

Main responsibilities:

- **Express application:** Configures middleware and API routes.
- **Server:** Starts the application and monitoring scheduler.
- **Database configuration:** Establishes the MongoDB connection.
- **Models:** Store monitors, check history, and incidents.
- **Routes and controllers:** Handle incoming API requests.
- **Monitoring service:** Performs HTTP health checks and processes results.
- **Scheduler:** Runs periodic checks for active monitors.
- **Error handling:** Handles application and API errors centrally.

## Setup and Installation

### Prerequisites

- Node.js 20.19 or newer.
- MongoDB running locally.

### 1. Install dependencies

From the project root:

```powershell
cd server
npm install
```

### 2. Configure environment variables

Copy the example environment file:

```powershell
Copy-Item .env.example .env
```

Configure `server/.env`:

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/watchtime
```

Use your own MongoDB connection string if your local configuration is different.

### 3. Start the backend

```powershell
npm start
```

The backend runs at:

http://127.0.0.1:3000

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check backend health |
| GET | `/api/monitors` | Retrieve monitors |
| POST | `/api/monitors` | Create a monitor |
| GET | `/api/monitors/:id` | Retrieve a monitor |
| PUT | `/api/monitors/:id` | Update a monitor |
| DELETE | `/api/monitors/:id` | Delete a monitor |
| GET | `/api/monitors/:id/checks` | Retrieve monitor check history |
| GET | `/api/incidents` | Retrieve incidents, with optional status filtering |

## Monitoring Behaviour

- Monitors are checked automatically at their configured intervals.
- The default monitoring interval is 60 seconds.
- The default request timeout is 10 seconds.
- Only HTTP 2xx responses are considered healthy.
- Three consecutive failures trigger an incident.
- A successful check recovers an open incident.
- Monitor check results are stored in MongoDB.

## Security and Validation

The backend includes validation and safeguards for monitoring URLs.

- Only HTTP and HTTPS URLs are accepted.
- URLs containing credentials are rejected.
- Non-public DNS destinations are rejected.
- Redirect destinations are validated.
- Health checks use GET requests.
- Request timeouts prevent checks from running indefinitely.

## MongoDB Integration Testing

Optional MongoDB-backed integration tests verify persistence and monitoring behaviour.

The integration test configuration is restricted to:

- Local MongoDB addresses (`127.0.0.1` or `::1`).
- The dedicated `watchtime_test` database.

The tests cover monitor persistence, scheduled checks, failure detection, incident creation, recovery, and history preservation.

The integration tests clean up only records created by the tests and do not drop the database.

## Testing

Run the standard backend test suite:

```powershell
npm test
```

Verified results:

- Backend test suite: 27 passed, 1 optional MongoDB test skipped in the standard test run.
- Focused MongoDB integration suite: 5 passed.
- Backend dependency audit: 0 vulnerabilities.

The optional MongoDB integration tests require the dedicated local `watchtime_test` database and its test configuration.

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Backend server port | `3000` |
| `MONGODB_URI` | MongoDB connection string | No default if not configured |

## Important Notes

- Keep the actual `.env` file private and do not commit it.
- Use `.env.example` as the configuration template.
- Monitoring runs through the backend scheduler while the server is running.
- The frontend requires the backend to be running to retrieve application data.

## Related Documentation

See the main [WatchTime README](../README.md) for the complete project overview and `client/README.md` for frontend documentation.