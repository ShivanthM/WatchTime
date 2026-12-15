const assert = require("node:assert/strict");
const test = require("node:test");
const request = require("supertest");
const { createApp } = require("../../src/app");

const monitorId = "507f1f77bcf86cd799439011";
const check = {
  _id: "check-1",
  monitorId,
  checkedAt: "2026-01-01T00:00:00.000Z",
  responseTimeMs: 42,
  success: true,
};
const openIncident = { _id: "incident-open", monitorId, status: "open" };
const recoveredIncident = { _id: "incident-recovered", monitorId, status: "recovered" };

function sortedQuery(rows) {
  return {
    sort() {
      return this;
    },
    limit() {
      return Promise.resolve(rows);
    },
    populate() {
      return Promise.resolve(rows);
    },
    then(resolve, reject) {
      return Promise.resolve(rows).then(resolve, reject);
    },
  };
}

function createReadApp() {
  const apiMonitorModel = {
    aggregate: async (pipeline) => {
      assert.ok(pipeline.some((stage) => stage.$lookup));
      return [{
        _id: monitorId,
        name: "API",
        latestCheck: {
          _id: check._id,
          checkedAt: check.checkedAt,
          responseTimeMs: check.responseTimeMs,
          statusCode: 200,
          success: true,
        },
      }];
    },
    findById: async (id) => (id === monitorId ? { _id: monitorId } : null),
  };
  const monitorCheckModel = {
    collection: { name: "monitorchecks" },
    find: (filter) => {
      assert.deepEqual(filter, { monitorId });
      return sortedQuery([check]);
    },
  };
  const incidentModel = {
    find: (filter) => {
      if (filter.status === "open") {
        return sortedQuery([openIncident]);
      }
      if (filter.status === "recovered") {
        return sortedQuery([recoveredIncident]);
      }
      return sortedQuery([openIncident, recoveredIncident]);
    },
  };

  return createApp({ apiMonitorModel, monitorCheckModel, incidentModel });
}

test("monitor list includes a latest-check summary and history is readable", async () => {
  const app = createReadApp();
  const list = await request(app).get("/api/monitors");
  assert.equal(list.status, 200);
  assert.equal(list.body.monitors[0].latestCheck.responseTimeMs, 42);

  const history = await request(app).get(`/api/monitors/${monitorId}/checks`);
  assert.equal(history.status, 200);
  assert.deepEqual(history.body.checks, [check]);
});

test("incidents can be listed and filtered by state", async () => {
  const app = createReadApp();
  const all = await request(app).get("/api/incidents");
  const open = await request(app).get("/api/incidents?status=open");
  const recovered = await request(app).get("/api/incidents?status=recovered");
  const invalid = await request(app).get("/api/incidents?status=unknown");

  assert.equal(all.body.incidents.length, 2);
  assert.deepEqual(open.body.incidents, [openIncident]);
  assert.deepEqual(recovered.body.incidents, [recoveredIncident]);
  assert.equal(invalid.status, 400);
});

test("history endpoint validates monitor IDs and handles deleted monitors", async () => {
  const app = createReadApp();
  assert.equal((await request(app).get("/api/monitors/not-an-id/checks")).status, 400);
  assert.equal((await request(app).get("/api/monitors/507f1f77bcf86cd799439012/checks")).status, 404);
});
