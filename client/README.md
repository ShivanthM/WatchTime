# WatchTime – Frontend

The WatchTime frontend is a React-based monitoring dashboard that communicates with the backend REST API to display monitored endpoints, health status, check history, and incidents.

## Features

- View all configured monitors.
- Display monitoring statistics and endpoint status.
- Add, edit, and delete monitors.
- View individual monitor details.
- Display HTTP response status and response time.
- View historical health checks.
- View open and resolved incidents.
- Filter incidents by status.
- Display loading and error states.
- Responsive dashboard interface.

## Technologies Used

- React.js
- Vite
- JavaScript
- CSS
- Vitest
- React Testing Library

## Application Structure

```text
client/
├── public/
├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── package.json
└── vite.config.js
```

The frontend is organized into reusable components, application pages, and API service functions.

## Setup and Installation

### Prerequisites

- Node.js 20.19 or newer.
- WatchTime backend running.
- Backend accessible at `http://127.0.0.1:3000`.

### 1. Install dependencies

From the project root:

```powershell
cd client
npm install
```

### 2. Start the development server

```powershell
npm run dev
```

Open the Vite URL, usually:

http://localhost:5173

### 3. Run frontend tests

```powershell
npm test
```

### 4. Create a production build

```powershell
npm run build
```

## Backend Integration

The frontend communicates with the Express backend through REST APIs.

The dashboard uses backend data to display:

- Monitor information and current status.
- Monitor check history.
- Open and resolved incidents.
- Monitoring statistics.

The backend must be running for the dashboard to retrieve live application data.

## Screenshots

### Dashboard

![Dashboard](../docs/screenshot/dashboard.webp)

### Monitor Details and Check History

![Monitor Details](../docs/screenshot/monitor-details.webp)

### Incident Management

![Incidents](../docs/screenshot/incidents.webp)

### Monitor Configuration

![Edit Monitor](../docs/screenshot/edit-monitor.webp)

## Testing

- Frontend test suite: 9 tests passed.
- Production build: successful.
- Frontend dependency audit: 6 vulnerabilities reported (3 moderate, 1 high, 2 critical). A breaking dependency upgrade was not applied.

## Related Documentation

See the main [WatchTime README](../README.md) for the complete project overview and the `server/README.md` for backend setup and API documentation.