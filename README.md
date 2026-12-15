# WatchTime

**API Health Monitoring and Incident Management System**

WatchTime is a MERN stack application that monitors HTTP endpoints, tracks their availability, records response history, and manages incidents when services fail.

## Features

- Create, edit, and delete API monitors.
- Automatically check monitored endpoints every 60 seconds.
- Track HTTP response status and response time.
- Detect consecutive failures.
- Automatically create incidents after three consecutive failures.
- Recover incidents when a successful check occurs.
- View monitor check history.
- Track open and resolved incidents.
- Responsive React monitoring dashboard.

## Technologies Used

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Testing | Node.js Test Runner, Supertest, Vitest |
| Development | Code0, VS Code, Git, GitHub |

## Application Architecture

- **React frontend:** Displays monitors, monitoring statistics, check history, and incidents.
- **Express backend:** Provides REST APIs and handles monitor and incident operations.
- **Monitoring service:** Performs HTTP health checks and processes their results.
- **Scheduler:** Runs periodic checks and triggers immediate checks when monitors are created or reactivated.
- **MongoDB:** Stores monitors, check history, and incident records.

## Setup and Installation

### Prerequisites

- Node.js 20.19 or newer.
- MongoDB running locally.

### 1. Clone the repository

```bash
git clone https://github.com/ShivanthM/WatchTime.git
cd WatchTime
```

### 2. Configure and start the backend

Open a terminal at the project root:

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Configure `MONGODB_URI` in `server/.env` for your local MongoDB instance.

Start the backend:

```powershell
npm start
```

The backend runs on port 3000 by default.

### 3. Start the frontend

Open a second terminal at the project root:

```powershell
cd client
npm install
npm run dev
```

Open the Vite URL, usually:

http://localhost:5173

The frontend communicates with the backend API at `http://127.0.0.1:3000`.

## Testing

The following tests and checks were performed:

- Backend test suite: 27 passed, 1 optional MongoDB test skipped in the standard test run.
- Focused MongoDB integration suite: 5 passed.
- Frontend tests: 9 passed.
- Frontend production build: successful.
- Backend dependency audit: 0 vulnerabilities.
- Frontend dependency audit: 6 vulnerabilities reported (3 moderate, 1 high, 2 critical). A breaking dependency upgrade was not applied.

The optional MongoDB integration tests require the dedicated local `watchtime_test` database.

## Screenshots

### Monitoring Dashboard

![WatchTime Dashboard](docs/screenshot/dashboard.webp)

### Monitor Details and Check History

![Monitor Details](docs/screenshot/monitor-details.webp)

### Incident Management

![Open Incidents](docs/screenshot/incidents.webp)

### Monitor Configuration

![Edit Monitor](docs/screenshot/edit-monitor.webp)

## AI-Assisted Development Using Code0

Code0 (VS Code extension) was used throughout the development process for planning, implementation, debugging, and testing.

### 1. Backend Foundation

- **Task:** Plan and implement the Express backend, MongoDB configuration, health endpoint, and centralized error handling.
- **Code0 contribution:** Assisted with project structure, server configuration, and API implementation.
- **Independent verification:** Ran backend tests and checked the health endpoint.
- **Outcome:** Established a working backend foundation.

### 2. Monitoring and Incident Management

- **Task:** Implement monitor management, scheduled health checks, failure detection, and incident recovery.
- **Code0 contribution:** Assisted with implementing monitoring services, scheduling, and incident-handling logic.
- **Independent verification:** Tested consecutive failures, incident creation, duplicate prevention, and recovery.
- **Outcome:** Implemented automated endpoint monitoring and incident tracking.

### 3. MongoDB Integration and Testing

- **Task:** Add MongoDB-backed integration tests for persistence and monitoring behavior.
- **Code0 contribution:** Assisted with test setup, database URI validation, and integration test implementation.
- **Independent verification:** Ran the focused MongoDB integration suite and backend test suite.
- **Outcome:** Five MongoDB integration tests passed successfully.

### 4. React Dashboard

- **Task:** Build a React dashboard connected to backend APIs.
- **Code0 contribution:** Assisted with dashboard components and API integration.
- **Independent verification:** Ran frontend tests, built the production bundle, and opened the application in a browser.
- **Outcome:** Implemented a working dashboard for monitors, check history, and incidents.

### 5. Debugging and End-to-End Verification

- **Task:** Configure and run the complete application locally.
- **Code0 contribution:** Assisted in identifying configuration issues and debugging startup problems.
- **Independent verification:** Configured the local environment, started the backend and frontend, and manually checked monitor status, health checks, history, and incidents.
- **Outcome:** Successfully ran and verified the application locally.

## Known Limitations

- The application currently uses local MongoDB configuration.
- Monitoring runs through the backend scheduler while the server is running.
- The frontend dependency audit reported development-tool dependency vulnerabilities; a breaking dependency upgrade was not applied.

## Repository

GitHub: https://github.com/ShivanthM/WatchTime