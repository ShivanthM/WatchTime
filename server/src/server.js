const { createApp } = require("./app");
const { connectToDatabase } = require("./config/database");
const { getConfig } = require("./config/env");
const ApiMonitor = require("./models/api-monitor.model");
const MonitorCheck = require("./models/monitor-check.model");
const Incident = require("./models/incident.model");
const mongoose = require("mongoose");
const { createMonitorScheduler } = require("./services/monitor-scheduler");

async function startServer() {
  const { port, mongoUri } = getConfig();
  await connectToDatabase(mongoUri);
  await Promise.all([ApiMonitor.init(), MonitorCheck.init(), Incident.init()]);

  const scheduler = createMonitorScheduler();
  const app = createApp({
    scheduleImmediate: scheduler.runNow,
    deleteMonitor: scheduler.deleteMonitor,
  });
  scheduler.start();
  let server;
  try {
    server = await new Promise((resolve, reject) => {
      const listener = app.listen(port, () => resolve(listener));
      listener.once("error", reject);
    });
  } catch (error) {
    await scheduler.stop();
    await mongoose.disconnect();
    throw error;
  }

  let stopped = false;
  async function stop() {
    if (stopped) {
      return;
    }
    stopped = true;

    await scheduler.stop();
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    await mongoose.disconnect();
  }

  console.log(`WatchTime API listening on port ${port}`);
  return { server, scheduler, stop };
}

if (require.main === module) {
  startServer()
    .then(({ stop }) => {
      const shutdown = () => {
        stop().catch(() => {
          console.error("Failed to stop WatchTime API cleanly");
          process.exitCode = 1;
        });
      };
      process.once("SIGINT", shutdown);
      process.once("SIGTERM", shutdown);
    })
    .catch(() => {
      console.error("Failed to start WatchTime API");
      process.exitCode = 1;
    });
}

module.exports = { startServer };
