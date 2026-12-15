const assert = require("node:assert/strict");
const test = require("node:test");
const ApiMonitor = require("../../src/models/api-monitor.model");
const Incident = require("../../src/models/incident.model");

test("monitor model applies the documented monitoring defaults", () => {
  const monitor = new ApiMonitor({ name: "Example", url: "https://example.org" });

  assert.equal(monitor.intervalSeconds, 60);
  assert.equal(monitor.timeoutMs, 10000);
  assert.equal(monitor.failureThreshold, 3);
  assert.equal(monitor.consecutiveFailures, 0);
  assert.equal(monitor.active, true);
});

test("incident model has a partial unique index for open incidents", () => {
  const openIncidentIndex = Incident.schema.indexes().find(
    ([, options]) =>
      options.unique === true && options.partialFilterExpression?.status === "open",
  );

  assert.ok(openIncidentIndex);
  assert.deepEqual(openIncidentIndex[0], { monitorId: 1 });
});
