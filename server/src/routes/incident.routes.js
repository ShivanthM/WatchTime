const express = require("express");
const { createMonitorController } = require("../controllers/monitor.controller");

function createIncidentRoutes(options) {
  const router = express.Router();
  const controller = createMonitorController(options);

  router.get("/", (req, res, next) => {
    Promise.resolve(controller.listIncidents(req, res)).catch(next);
  });

  return router;
}

module.exports = { createIncidentRoutes };
