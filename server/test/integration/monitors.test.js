const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const test = require("node:test");
const mongoose = require("mongoose");
const request = require("supertest");
const { createApp } = require("../../src/app");
const ApiMonitor = require("../../src/models/api-monitor.model");
const Incident = require("../../src/models/incident.model");
const MonitorCheck = require("../../src/models/monitor-check.model");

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
  let databaseName;
  try {
    databaseName = new URL(uri).pathname.replace(/^\/+/, "");
  } catch {
    throw new Error("MONGODB_TEST_URI must be a valid MongoDB URI");
  }
  if (!databaseName.toLowerCase().includes("test")) {
    throw new Error("MONGODB_TEST_URI must use a dedicated database with 'test' in its name");
  }

  const runId = crypto.randomUUID();
  let monitorId;
  try {
    await mongoose.connect(uri);
    await Promise.all([ApiMonitor.init(), MonitorCheck.init(), Incident.init()]);
    const monitor = await ApiMonitor.create({
      name: `integration-${runId}`,
      url: "https://example.org/health",
      active: false,
    });
    monitorId = monitor._id;
    await MonitorCheck.create({
      monitorId,
      responseTimeMs: 20,
      statusCode: 503,
      success: false,
      failureCategory: "http",
      failureMessage: "HTTP status 503",
    });
    await Incident.create({ monitorId, failureCountAtOpen: 3 });
    await assert.rejects(
      Incident.create({ monitorId, failureCountAtOpen: 4 }),
      (error) => error.code === 11000,
    );

    await ApiMonitor.findByIdAndDelete(monitorId);
    assert.equal(await MonitorCheck.countDocuments({ monitorId }), 1);
    assert.equal(await Incident.countDocuments({ monitorId }), 1);
  } catch (error) {
    throw new Error(`MongoDB integration check failed (${error.name || "Error"})`);
  } finally {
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
