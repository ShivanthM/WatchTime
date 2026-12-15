const assert = require("node:assert/strict");
const test = require("node:test");
const request = require("supertest");
const { createApp } = require("../src/app");

test("app setup returns an Express application", () => {
  const app = createApp();

  assert.equal(typeof app, "function");
  assert.equal(typeof app.listen, "function");
});

test("unknown routes use the centralized error response", async () => {
  const response = await request(createApp()).get("/api/unknown");

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, {
    error: { message: "Route not found: GET /api/unknown" },
  });
});
