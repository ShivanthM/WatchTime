const assert = require("node:assert/strict");
const test = require("node:test");
const { createMonitoringService } = require("../../src/services/monitoring.service");

function createMonitor() {
  return {
    _id: "monitor-1",
    url: "https://example.org",
    timeoutMs: 10000,
    intervalSeconds: 60,
    failureThreshold: 3,
    consecutiveFailures: 0,
    save: async function save() {},
  };
}

function createModels() {
  const checks = [];
  const incidents = [];
  return {
    checks,
    incidents,
    monitorCheckModel: { create: async (check) => checks.push(check) },
    incidentModel: {
      findOneAndUpdate: async (filter, update) => {
        let incident = incidents.find((item) => item.monitorId === filter.monitorId && item.status === "open");
        if (!incident) {
          incident = { ...update.$setOnInsert, ...update.$set, status: "open" };
          incidents.push(incident);
        } else {
          Object.assign(incident, update.$set);
        }
        return incident;
      },
      updateOne: async (filter, update) => {
        const incident = incidents.find((item) => item.monitorId === filter.monitorId && item.status === "open");
        if (incident) {
          Object.assign(incident, update.$set);
        }
      },
    },
  };
}

test("persists history and opens one incident after consecutive failures", async () => {
  const models = createModels();
  const monitor = createMonitor();
  const service = createMonitoringService({
    ...models,
    performCheck: async () => ({
      success: false,
      statusCode: 503,
      responseTimeMs: 12,
      failureCategory: "http",
      failureMessage: "HTTP status 503",
    }),
    now: () => new Date("2026-01-01T00:00:00.000Z"),
  });

  await service.runCheck(monitor);
  await service.runCheck(monitor);
  assert.equal(models.incidents.length, 0);

  await service.runCheck(monitor);
  await service.runCheck(monitor);

  assert.equal(models.checks.length, 4);
  assert.equal(monitor.consecutiveFailures, 4);
  assert.equal(models.incidents.length, 1);
  assert.equal(models.incidents[0].status, "open");
  assert.equal(models.incidents[0].failureCountAtOpen, 3);
});

test("recovers an open incident and resets the failure count on success", async () => {
  const models = createModels();
  const monitor = createMonitor();
  let success = false;
  const service = createMonitoringService({
    ...models,
    performCheck: async () =>
      success
        ? {
            success: true,
            statusCode: 200,
            responseTimeMs: 9,
            failureCategory: null,
            failureMessage: null,
          }
        : {
            success: false,
            statusCode: null,
            responseTimeMs: 10,
            failureCategory: "network",
            failureMessage: "Target request failed",
          },
  });

  await service.runCheck(monitor);
  await service.runCheck(monitor);
  await service.runCheck(monitor);
  success = true;
  await service.runCheck(monitor);

  assert.equal(monitor.consecutiveFailures, 0);
  assert.equal(monitor.lastStatus, "healthy");
  assert.equal(models.incidents[0].status, "recovered");
  assert.ok(models.incidents[0].recoveredAt);
});
