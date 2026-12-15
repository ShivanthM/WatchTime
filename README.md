# WatchTime

WatchTime is an API health monitoring and incident management system. The backend checks configured HTTP endpoints, records response history, and tracks incidents; the React dashboard displays and manages that live data.

## What you need

- Node.js 20.19 or newer
- A local MongoDB server for the backend

## Start the application

1. In a PowerShell terminal, configure and start the backend. See `server/README.md` for MongoDB setup and environment details.

   ```powershell
   Set-Location 'C:\Users\Shivanth M\Downloads\WatchTime\server'
   npm install
   Copy-Item .env.example .env
   # Set MONGODB_URI in server\.env for your local MongoDB.
   npm start
   ```

2. In a second terminal, install and start the dashboard:

   ```powershell
   Set-Location 'C:\Users\Shivanth M\Downloads\WatchTime\client'
   npm install
   npm run dev
   ```

3. Open the local URL printed by Vite (usually `http://localhost:5173`). The dashboard proxies its API calls to the backend at `http://127.0.0.1:3000`. Start the backend first; the UI uses real API responses and will show an error if the server is unavailable.

For frontend features, commands, and file descriptions, see `client/README.md`. For backend routes, monitoring behavior, MongoDB safety, and backend commands, see `server/README.md`.
