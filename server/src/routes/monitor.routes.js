const express = require("express");
const { createMonitorController } = require("../controllers/monitor.controller");

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}

function createMonitorRoutes(options) {
  const router = express.Router();
  const controller = createMonitorController(options);

  router.post("/", asyncHandler(controller.create));
  router.get("/", asyncHandler(controller.list));
  router.get("/:id/checks", asyncHandler(controller.listChecks));
  router.get("/:id", asyncHandler(controller.getById));
  router.patch("/:id", asyncHandler(controller.update));
  router.delete("/:id", asyncHandler(controller.remove));

  return router;
}

module.exports = { createMonitorRoutes };
