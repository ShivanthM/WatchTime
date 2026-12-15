const express = require("express");
const healthRoutes = require("./routes/health.routes");
const { createMonitorRoutes } = require("./routes/monitor.routes");
const { errorHandler, notFoundHandler } = require("./middleware/error-handler");

function createApp(options = {}) {
  const app = express();

  app.use(express.json());
  app.use("/api/health", healthRoutes);
  app.use("/api/monitors", createMonitorRoutes(options));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
