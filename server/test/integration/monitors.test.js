const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const test = require("node:test");
const mongoose = require("mongoose");
const request = require("supertest");
const { createApp } = require("../../src/app");
const ApiMonitor = require("../../src/models/api-monitor.model");
const Incident = require("../../src/models/incident.model");
const MonitorCheck = require("../../src/models/monitor-check.model");
const { createMonitorScheduler } = require("../../src/services/monitor-scheduler");
const { createMonitoringService } = require("../../src/services/monitoring.service");

class TestMonitor {
  constructor(values) {
    Object.assign(this, values);
  }

  async save() {
    return this;
  }
}

function createTestApp() {
  const monitors = [];
  const history = [{ monitorId: "keep-history" }];
  const incidents = [{ monitorId: "keep-history" }];
  const scheduled = [];

  const apiMonitorModel = {
    create: async (values) => {
      const monitor = new TestMonitor({
        _id: new mongoose.Types.ObjectId(),
        active: true,
        intervalSeconds: 60,
        timeoutMs: 10000,
        failureThreshold: 3,
        consecutiveFailures: 0,
        ...values,
      });
      monitors.push(monitor);
      return monitor;
    },
    find: () => ({ sort: async () => monitors }),
    aggregate: async () => monitors.map((monitor) => ({
      ...monitor,
      latestCheck: null,
    })),
    findById: async (id) => monitors.find((monitor) => String(monitor._id) === id) || null,
    findByIdAndDelete: async (id) => {
      const index = monitors.findIndex((monitor) => String(monitor._id) === id);
      return index === -1 ? null : monitors.splice(index, 1)[0];
    },
  };

  const app = createApp({
    apiMonitorModel,
    scheduleImmediate: async (id) => scheduled.push(String(id)),
    urlValidator: async () => {},
    onScheduleError: () => {},
  });

  return { app, monitors, history, incidents, scheduled };
}

function validateTestMongoUri(uri) {
  let parsed;
  try {
    parsed = new URL(uri);
  } catch {
    throw new Error("MONGODB_TEST_URI must be a valid local MongoDB URI");
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\/+/, ""));
  if (
    parsed.protocol !== "mongodb:" ||
    !["127.0.0.1", "::1"].includes(hostname) ||
    databaseName !== "watchtime_test"
  ) {
    throw new Error("MONGODB_TEST_URI must target loopback and the watchtime_test database");
  }

  return parsed;
}

test("MongoDB test URI validation rejects remote hosts and other databases before connecting", () => {
  for (const uri of [
    "mongodb://example.com:27017/watchtime_test",
    "mongodb://127.0.0.1:27017/watchtime",
    "mongodb://127.0.0.1.evil.example:27017/watchtime_test",
    "mongodb+srv://127.0.0.1/watchtime_test",
  ]) {
    assert.throws(() => validateTestMongoUri(uri), /must target loopback/);
  }

  assert.equal(
    validateTestMongoUri("mongodb://127.0.0.1:27017/watchtime_test").pathname,
    "/watchtime_test",
  );
  assert.equal(
    validateTestMongoUri("mongodb://[::1]:27017/watchtime_test").hostname.replace(/^\[|\]$/g, ""),
    "::1",
  );
});

test("monitor CRUD validates fields and preserves history and incidents on delete", async () => {
  const state = createTestApp();
  const created = await request(state.app)
    .post("/api/monitors")
    .send({ name: "Example", url: "https://example.org/health", active: false });

  assert.equal(created.status, 201);
  assert.equal(created.body.monitor.name, "Example");
  assert.equal(state.scheduled.length, 0);

  const id = created.body.monitor._id;
  const list = await request(state.app).get("/api/monitors");
  assert.equal(list.status, 200);
  assert.equal(list.body.monitors.length, 1);

  const read = await request(state.app).get(`/api/monitors/${id}`);
  assert.equal(read.status, 200);

  const activated = await request(state.app)
    .patch(`/api/monitors/${id}`)
    .send({ active: true });
  assert.equal(activated.status, 200);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(state.scheduled, [id]);

  const unsupported = await request(state.app)
    .patch(`/api/monitors/${id}`)
    .send({ headers: { authorization: "not-supported" } });
  assert.equal(unsupported.status, 400);
  const unsupportedMethod = await request(state.app)
    .patch(`/api/monitors/${id}`)
    .send({ method: "POST" });
  assert.equal(unsupportedMethod.status, 400);

  const removed = await request(state.app).delete(`/api/monitors/${id}`);
  assert.equal(removed.status, 204);
  assert.equal(state.monitors.length, 0);
  assert.equal(state.history.length, 1);
  assert.equal(state.incidents.length, 1);
});

test("active monitors are scheduled immediately when created", async () => {
  const state = createTestApp();
  const created = await request(state.app)
    .post("/api/monitors")
    .send({ name: "Immediate", url: "https://example.org/health" });

  assert.equal(created.status, 201);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(state.scheduled, [created.body.monitor._id]);
});

test("monitor routes reject unsafe URLs and invalid identifiers", async () => {
  const state = createTestApp();
  const unsafeApp = createApp({
    apiMonitorModel: { create: async () => assert.fail("must not create an unsafe monitor") },
    urlValidator: async () => {
      const error = new Error("Target hostname resolves to a non-public address");
      error.code = "UNSAFE_TARGET";
      throw error;
    },
  });

  const unsafe = await request(unsafeApp)
    .post("/api/monitors")
    .send({ name: "Unsafe", url: "http://10.0.0.1" });
  assert.equal(unsafe.status, 400);
  assert.equal(unsafe.body.error.message, "Target hostname resolves to a non-public address");

  const invalid = await request(state.app).get("/api/monitors/not-an-object-id");
  assert.equal(invalid.status, 400);
});

test("MongoDB history and incident indexes preserve records after monitor deletion", {
  skip: !process.env.MONGODB_TEST_URI,
}, async () => {
  const uri = process.env.MONGODB_TEST_URI;
  validateTestMongoUri(uri);

  const runId = crypto.randomUUID();
  let monitorId;
  let scheduler;
  try {
    await mongoose.connect(uri);
    await Promise.all([ApiMonitor.init(), MonitorCheck.init(), Incident.init()]);
    const results = [
      { success: false, statusCode: 503, responseTimeMs: 20, failureCategory: "http", failureMessage: "HTTP status 503" },
      { success: false, statusCode: 503, responseTimeMs: 21, failureCategory: "http", failureMessage: "HTTP status 503" },
      { success: false, statusCode: 503, responseTimeMs: 22, failureCategory: "http", failureMessage: "HTTP status 503" },
      { success: true, statusCode: 200, responseTimeMs: 18, failureCategory: null, failureMessage: null },
    ];
    let checkCount = 0;
    const monitoringService = createMonitoringService({
      performCheck: async (targetUrl, options) => {
        assert.equal(targetUrl, "https://example.org/health");
        assert.equal(options.timeoutMs, 10000);
        const result = results[checkCount];
        checkCount += 1;
        return result;
      },
    });
    scheduler = createMonitorScheduler({
      monitoringService,
      pollIntervalMs: 20,
      onError: () => {},
    });
    const app = createApp({
      scheduleImmediate: scheduler.runNow,
      deleteMonitor: scheduler.deleteMonitor,
      urlValidator: async () => {},
      onScheduleError: () => {},
    });

    const created = await request(app)
      .post("/api/monitors")
      .send({
        name: `integration-${runId}`,
        url: "https://example.org/health",
        failureThreshold: 2,
      });
    assert.equal(created.status, 201);
    monitorId = created.body.monitor._id;

    async function waitForCheckCount(expected) {
      const deadline = Date.now() + 5000;
      while (Date.now() < deadline) {
        if (await MonitorCheck.countDocuments({ monitorId }) >= expected) {
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      assert.fail(`Timed out waiting for ${expected} stored checks`);
    }

    async function runScheduledCheck() {
      await ApiMonitor.updateOne({ _id: monitorId }, { $set: { nextCheckAt: new Date(0) } });
      await scheduler.pollDue();
    }

    await waitForCheckCount(1);
    let monitor = await ApiMonitor.findById(monitorId);
    assert.equal(monitor.consecutiveFailures, 1);
    assert.equal(monitor.lastStatus, "failing");

    await runScheduledCheck();
    monitor = await ApiMonitor.findById(monitorId);
    assert.equal(monitor.consecutiveFailures, 2);
    assert.equal(await Incident.countDocuments({ monitorId, status: "open" }), 1);

    await runScheduledCheck();
    assert.equal(await MonitorCheck.countDocuments({ monitorId }), 3);
    assert.equal(await Incident.countDocuments({ monitorId, status: "open" }), 1);

    await runScheduledCheck();
    monitor = await ApiMonitor.findById(monitorId);
    assert.equal(monitor.consecutiveFailures, 0);
    assert.equal(monitor.lastStatus, "healthy");
    assert.equal(await Incident.countDocuments({ monitorId, status: "open" }), 0);
    assert.equal(await Incident.countDocuments({ monitorId, status: "recovered" }), 1);
    assert.equal(await MonitorCheck.countDocuments({ monitorId }), 4);

    const removed = await request(app).delete(`/api/monitors/${monitorId}`);
    assert.equal(removed.status, 204);
    assert.equal(await ApiMonitor.countDocuments({ _id: monitorId }), 0);
    assert.equal(await MonitorCheck.countDocuments({ monitorId }), 4);
    assert.equal(await Incident.countDocuments({ monitorId }), 1);
  } catch (error) {
    throw new Error(`MongoDB integration check failed (${error.name || "Error"})`);
  } finally {
    if (scheduler) {
      await scheduler.stop();
    }
    if (mongoose.connection.readyState === 1) {
      if (monitorId) {
        await Promise.all([
          MonitorCheck.deleteMany({ monitorId }),
          Incident.deleteMany({ monitorId }),
          ApiMonitor.deleteMany({ _id: monitorId }),
        ]);
      }
      await mongoose.disconnect();
    }
  }
});
