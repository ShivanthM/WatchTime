const mongoose = require("mongoose");
const ApiMonitor = require("../models/api-monitor.model");
const { validateTargetUrl } = require("../services/target-url");

const allowedFields = new Set([
  "name",
  "url",
  "active",
  "intervalSeconds",
  "timeoutMs",
  "failureThreshold",
]);

function requestError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function validatePayload(body, { partial = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw requestError(400, "Request body must be an object");
  }

  const fields = Object.keys(body);
  if (partial && fields.length === 0) {
    throw requestError(400, "Request body must include at least one supported field");
  }

  if (fields.some((field) => !allowedFields.has(field))) {
    throw requestError(400, "Request contains unsupported fields");
  }

  if (!partial && (!("name" in body) || !("url" in body))) {
    throw requestError(400, "name and url are required");
  }

  if ("name" in body && (typeof body.name !== "string" || !body.name.trim() || body.name.length > 120)) {
    throw requestError(400, "name must be a non-empty string of at most 120 characters");
  }

  if ("url" in body && (typeof body.url !== "string" || !body.url.trim() || body.url.length > 2048)) {
    throw requestError(400, "url must be a non-empty string of at most 2048 characters");
  }

  if ("active" in body && typeof body.active !== "boolean") {
    throw requestError(400, "active must be a boolean");
  }

  const numericRanges = {
    intervalSeconds: [10, 86400],
    timeoutMs: [100, 120000],
    failureThreshold: [1, 20],
  };
  for (const [field, [minimum, maximum]] of Object.entries(numericRanges)) {
    if (
      field in body &&
      (!Number.isInteger(body[field]) || body[field] < minimum || body[field] > maximum)
    ) {
      throw requestError(400, `${field} must be an integer between ${minimum} and ${maximum}`);
    }
  }
}

function createMonitorController({
  apiMonitorModel = ApiMonitor,
  scheduleImmediate = async () => {},
  deleteMonitor,
  urlValidator = validateTargetUrl,
  onScheduleError = (error) => console.error("Immediate monitor check failed:", error.name),
} = {}) {
  function triggerImmediate(monitorId) {
    Promise.resolve().then(() => scheduleImmediate(monitorId)).catch(onScheduleError);
  }

  async function create(req, res) {
    validatePayload(req.body);
    await urlValidator(req.body.url);
    const monitor = await apiMonitorModel.create(req.body);
    if (monitor.active) {
      triggerImmediate(monitor._id);
    }
    res.status(201).json({ monitor });
  }

  async function list(req, res) {
    const monitors = await apiMonitorModel.find().sort({ createdAt: -1 });
    res.status(200).json({ monitors });
  }

  async function getById(req, res) {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      throw requestError(400, "Monitor id is invalid");
    }

    const monitor = await apiMonitorModel.findById(req.params.id);
    if (!monitor) {
      throw requestError(404, "Monitor not found");
    }
    res.status(200).json({ monitor });
  }

  async function update(req, res) {
    validatePayload(req.body, { partial: true });
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      throw requestError(400, "Monitor id is invalid");
    }

    const monitor = await apiMonitorModel.findById(req.params.id);
    if (!monitor) {
      throw requestError(404, "Monitor not found");
    }

    if ("url" in req.body) {
      await urlValidator(req.body.url);
    }

    const wasActive = monitor.active;
    const previousUrl = monitor.url;
    Object.assign(monitor, req.body);
    await monitor.save();

    if (
      monitor.active &&
      (!wasActive || ("url" in req.body && monitor.url !== previousUrl))
    ) {
      triggerImmediate(monitor._id);
    }

    res.status(200).json({ monitor });
  }

  async function remove(req, res) {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      throw requestError(400, "Monitor id is invalid");
    }

    const remove = () => apiMonitorModel.findByIdAndDelete(req.params.id);
    const monitor = deleteMonitor
      ? await deleteMonitor(req.params.id, remove)
      : await remove();
    if (!monitor) {
      throw requestError(404, "Monitor not found");
    }

    res.status(204).end();
  }

  return { create, list, getById, update, remove };
}

module.exports = { createMonitorController };
