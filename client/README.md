# WatchTime dashboard

A React dashboard built with Vite that reads and manages live WatchTime backend data. It does not contain sample monitor or incident data.

## Run locally

Use Node.js 20.19 or newer. In one PowerShell terminal, start the backend from the `server` directory after configuring its local MongoDB connection as described in `server/README.md`:

```powershell
Set-Location 'C:\Users\Shivanth M\Downloads\WatchTime\server'
npm start
```

In a second terminal, install and start the frontend:

```powershell
Set-Location 'C:\Users\Shivanth M\Downloads\WatchTime\client'
npm install
npm run dev
```

Open the local address printed by Vite (usually `http://localhost:5173`). During development, Vite forwards `/api` requests to `http://127.0.0.1:3000`, where the Express backend listens by default. To use a different backend address, set `WATCHTIME_API_URL` in the environment before starting Vite. The page shows an error when the backend cannot be reached; it never replaces failed requests with mock data.

## Dashboard features

- Summary cards show total, healthy, failing, and open-incident counts.
- The monitor list displays current status, last check, and latest response time.
- Create or edit monitor settings with browser-side validation; the backend remains authoritative for URL safety.
- Open a monitor for its recent health-check history.
- Switch between open and recovered incidents.
- Delete monitors only after confirmation; backend history and incidents are retained.
- Data refreshes automatically every 15 seconds and can also be refreshed manually.
## Screenshots

### Monitoring Dashboard
![Dashboard](../docs/screenshot/dashboard.webp)

### Monitor Details and Check History
![Monitor Details](../docs/screenshot/monitor-details.webp)

### Incident Management
![Incidents](../docs/screenshot/incidents.webp)

### Monitor Configuration
![Edit Monitor](../docs/screenshot/edit-monitor.webp)


## Commands

Run commands individually from the `client` directory:

```powershell
npm install
npm test -- --run
npm run build
npm audit
```

## Files

- `package.json`: Vite, React, test scripts, and UI test dependencies.
- `package-lock.json`: exact installed package versions.
- `index.html`: browser document and React mount point.
- `vite.config.js`: React plugin, development API proxy, and Vitest settings.
- `.gitignore`: excludes installed packages, build output, and local environment files.
- `src/main.jsx`: mounts the React application and shared styles.
- `src/App.jsx`: loads live monitor/incident data, computes dashboard metrics, and coordinates create/edit/details/delete views.
- `src/api/client.js`: fetch wrapper for the backend API and readable request errors.
- `src/components/StatCard.jsx`: reusable summary metric card.
- `src/components/StatusBadge.jsx`: monitor status labels and status mapping.
- `src/components/MonitorList.jsx`: responsive monitor rows and actions.
- `src/components/MonitorForm.jsx`: create/edit form, client-side validation, and save errors.
- `src/components/MonitorDetails.jsx`: monitor overview and recent check history.
- `src/components/IncidentList.jsx`: open/recovered incident list and its loading, empty, and error states.
- `src/styles.css`: dashboard layout, colors, responsive breakpoints, and interaction states.
- `src/test-setup.js`: shared testing-library DOM matchers.
- `src/__tests__/App.test.jsx`: loading, live dashboard content, history, empty/error, validation, and delete confirmation tests.
- `src/__tests__/client.test.js`: API client success and failure handling tests.
