const ApiMonitor = require("../models/api-monitor.model");
const Incident = require("../models/incident.model");
const MonitorCheck = require("../models/monitor-check.model");
const { checkUrl } = require("./http-check.service");

function createMonitoringService({
  apiMonitorModel = ApiMonitor,
  incidentModel = Incident,
  monitorCheckModel = MonitorCheck,
  performCheck = checkUrl,
  now = () => new Date(),
} = {}) {
  async function updateIncident(monitor, result, failureCount, checkedAt) {
    if (result.success) {
      await incidentModel.updateOne(
        { monitorId: monitor._id, status: "open" },
        { $set: { status: "recovered", recoveredAt: checkedAt } },
      );
      return;
    }

    if (failureCount < monitor.failureThreshold) {
      return;
    }

    const incidentFields = {
      monitorId: monitor._id,
      failureCountAtOpen: failureCount,
      openedAt: checkedAt,
    };

    try {
      await incidentModel.findOneAndUpdate(
        { monitorId: monitor._id, status: "open" },
        {
          $set: { lastFailureMessage: result.failureMessage },
          $setOnInsert: incidentFields,
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
      );
    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }

      await incidentModel.updateOne(
        { monitorId: monitor._id, status: "open" },
        { $set: { lastFailureMessage: result.failureMessage } },
      );
    }
  }

  async function runCheck(monitor) {
    const checkedAt = now();
    const result = await performCheck(monitor.url, { timeoutMs: monitor.timeoutMs });
    const failureCount = result.success ? 0 : monitor.consecutiveFailures + 1;

    await monitorCheckModel.create({
      monitorId: monitor._id,
      checkedAt,
      responseTimeMs: result.responseTimeMs,
      statusCode: result.statusCode,
      success: result.success,
      failureCategory: result.failureCategory,
      failureMessage: result.failureMessage,
    });

    monitor.lastCheckedAt = checkedAt;
    monitor.nextCheckAt = new Date(checkedAt.getTime() + monitor.intervalSeconds * 1000);
    monitor.consecutiveFailures = failureCount;
    monitor.lastStatus = result.success ? "healthy" : "failing";
    await monitor.save();

    await updateIncident(monitor, result, failureCount, checkedAt);
    return { ...result, checkedAt, consecutiveFailures: failureCount };
  }

  return { runCheck };
}

module.exports = { createMonitoringService };
