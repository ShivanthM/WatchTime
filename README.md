# WatchTime

**API Health Monitoring and Incident Management System**

WatchTime is a MERN stack application that monitors HTTP endpoints, tracks their availability, records response history, and manages incidents when services fail.

## Features

- Create, edit and delete API monitors.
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

- **React frontend:** Displays monitors, monitoring statistics, check history and incidents.
- **Express backend:** Provides REST APIs and handles monitor and incident operations.
- **Monitoring service:** Performs HTTP health checks and processes their results.
- **Scheduler:** Runs periodic checks and triggers immediate checks when monitors are created or reactivated.
- **MongoDB:** Stores monitors, check history and incident records.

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

Open a second terminal:

```powershell
cd client
npm install
npm run dev
```

Open the Vite URL, usually:

http://localhost:5173

The frontend communicates with the backend API at `http://127.0.0.1:3000`.

## Testing

- Backend test suite: 27 passed, 1 optional MongoDB test skipped in the standard test run.
- Focused MongoDB integration suite: 5 passed.
- Frontend tests: 9 passed.
- Frontend production build: successful.
- Backend dependency audit: 0 vulnerabilities.

The optional MongoDB integration tests require the dedicated local `watchtime_test` database.

## Screenshots

Add screenshots of:
1. Main monitoring dashboard.
2. Monitor details and check history.
3. Open incidents.

## Code0 AI Development Experience

Code0 was used as a development assistant throughout the project. The following activities demonstrate its use:

### 1. Backend foundation
- Used Code0 to plan the Express backend, configuration, health endpoint and error handling.
- Independently verified the API tests and health endpoint.

### 2. Monitoring engine
- Used Code0 to implement monitor management, scheduling and incident handling.
- Verified consecutive failure detection, incident creation and recovery through tests.

### 3. MongoDB integration and test safety
- Used Code0 to strengthen local MongoDB test URI validation and integration coverage.
- Independently verified 5 focused MongoDB tests and the full test suite.

### 4. React dashboard
- Used Code0 to develop the React interface and connect it to backend APIs.
- Verified frontend tests and the production build.

### 5. Debugging and application verification
- Used Code0 to investigate backend startup configuration and resolve the missing MongoDB environment configuration.
- Independently started the backend and frontend and verified monitor creation, website checks, check history and incident generation in the browser.

## Known Limitations

- The application currently uses local MongoDB configuration.
- Monitoring runs through the backend scheduler while the server is running.
- The frontend dependency audit reported development-tool dependency vulnerabilities; a breaking dependency upgrade was not applied.

## Repository

GitHub: https://github.com/ShivanthM/WatchTime
