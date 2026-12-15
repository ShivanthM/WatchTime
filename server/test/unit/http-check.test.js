const assert = require("node:assert/strict");
const http = require("node:http");
const test = require("node:test");
const { checkUrl, requestOnce } = require("../../src/services/http-check.service");

const publicLookup = async () => [{ address: "8.8.8.8", family: 4 }];

test("classifies 2xx responses as healthy and other statuses as failures", async () => {
  const healthy = await checkUrl("https://example.org/health", {
    lookup: publicLookup,
    sendRequest: async () => ({ statusCode: 204, location: null }),
  });
  const unhealthy = await checkUrl("https://example.org/health", {
    lookup: publicLookup,
    sendRequest: async () => ({ statusCode: 503, location: null }),
  });

  assert.equal(healthy.success, true);
  assert.equal(healthy.statusCode, 204);
  assert.equal(unhealthy.success, false);
  assert.equal(unhealthy.failureCategory, "http");
});

test("revalidates redirect targets before making a second request", async () => {
  let requests = 0;
  const result = await checkUrl("https://example.org/", {
    lookup: publicLookup,
    sendRequest: async () => {
      requests += 1;
      return { statusCode: 302, location: "http://127.0.0.1/admin" };
    },
  });

  assert.equal(result.success, false);
  assert.equal(result.failureCategory, "unsafe-target");
  assert.equal(requests, 1);
});

test("follows only a bounded number of redirects", async () => {
  let requests = 0;
  const result = await checkUrl("https://example.org/", {
    lookup: publicLookup,
    sendRequest: async () => {
      requests += 1;
      return { statusCode: 302, location: `/hop-${requests}` };
    },
  });

  assert.equal(result.success, false);
  assert.equal(result.failureMessage, "Too many redirects");
  assert.equal(requests, 4);
});

test("converts request timeouts to a health-check failure", async () => {
  const result = await checkUrl("https://example.org/", {
    lookup: publicLookup,
    sendRequest: async () => {
      const error = new Error("timeout");
      error.code = "ETIMEDOUT";
      throw error;
    },
  });

  assert.equal(result.success, false);
  assert.equal(result.failureCategory, "timeout");
});

test("applies the check deadline to DNS resolution", async () => {
  const result = await checkUrl("https://example.org/", {
    timeoutMs: 5,
    lookup: () => new Promise(() => {}),
  });

  assert.equal(result.success, false);
  assert.equal(result.failureCategory, "timeout");
});

test("enforces the configured request timeout", async () => {
  const server = http.createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

  try {
    await assert.rejects(
      requestOnce(
        new URL(`http://127.0.0.1:${port}/slow`),
        [{ address: "127.0.0.1", family: 4 }],
        20,
      ),
      { code: "ETIMEDOUT" },
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("rejects unsafe initial targets without issuing a request", async () => {
  let requests = 0;
  const result = await checkUrl("http://10.0.0.1/", {
    sendRequest: async () => {
      requests += 1;
    },
  });

  assert.equal(result.failureCategory, "unsafe-target");
  assert.equal(requests, 0);
});
