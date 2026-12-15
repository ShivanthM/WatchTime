const ApiMonitor = require("../models/api-monitor.model");
const { createMonitoringService } = require("./monitoring.service");

function createMonitorScheduler({
  apiMonitorModel = ApiMonitor,
  monitoringService = createMonitoringService(),
  pollIntervalMs = 1000,
  onError = (error) => console.error("Monitor scheduler failed:", error.name),
} = {}) {
  const activeMonitorIds = new Set();
  const deletingMonitorIds = new Set();
  const inFlightChecks = new Set();
  const inFlightByMonitorId = new Map();
  let interval = null;
  let polling = false;
  let stopping = false;

  async function runNow(monitorId) {
    if (stopping || deletingMonitorIds.has(String(monitorId))) {
      return null;
    }

    const id = String(monitorId);
    if (activeMonitorIds.has(id)) {
      return null;
    }

    activeMonitorIds.add(id);
    const check = (async () => {
      try {
        const monitor = await apiMonitorModel.findOne({ _id: monitorId, active: true });
        if (!monitor) {
          return null;
        }

        return await monitoringService.runCheck(monitor);
      } finally {
        activeMonitorIds.delete(id);
        inFlightByMonitorId.delete(id);
      }
    })();

    inFlightByMonitorId.set(id, check);
    inFlightChecks.add(check);
    check.then(
      () => inFlightChecks.delete(check),
      () => inFlightChecks.delete(check),
    );
    return await check;
  }

  async function deleteMonitor(monitorId, remove) {
    const id = String(monitorId);
    if (deletingMonitorIds.has(id)) {
      return null;
    }

    deletingMonitorIds.add(id);
    try {
      const inFlight = inFlightByMonitorId.get(id);
      if (inFlight) {
        const [result] = await Promise.allSettled([inFlight]);
        if (result.status === "rejected") {
          onError(result.reason);
        }
      }

      return await remove();
    } finally {
      deletingMonitorIds.delete(id);
    }
  }

  async function poll() {
    if (polling) {
      return;
    }

    polling = true;
    try {
      const dueMonitors = await apiMonitorModel
        .find({ active: true, nextCheckAt: { $lte: new Date() } })
        .select("_id")
        .lean();
      await Promise.all(dueMonitors.map(({ _id }) => runNow(_id)));
    } finally {
      polling = false;
    }
  }

  function start() {
    if (interval) {
      return;
    }

    stopping = false;
    interval = setInterval(() => {
      poll().catch(onError);
    }, pollIntervalMs);
    interval.unref?.();
  }

  async function stop() {
    stopping = true;
    if (interval) {
      clearInterval(interval);
      interval = null;
    }

    await Promise.allSettled([...inFlightChecks]);
  }

  return { runNow, deleteMonitor, pollDue: poll, start, stop };
}

module.exports = { createMonitorScheduler };
