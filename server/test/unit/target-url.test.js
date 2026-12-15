const assert = require("node:assert/strict");
const test = require("node:test");
const { isPublicAddress, validateTargetUrl } = require("../../src/services/target-url");

test("validates HTTP(S) URLs and preserves the hostname with vetted addresses", async () => {
  const resolved = await validateTargetUrl("https://status.example.org/health", async (host, options) => {
    assert.equal(host, "status.example.org");
    assert.deepEqual(options, { all: true, verbatim: true });
    return [{ address: "8.8.8.8", family: 4 }];
  });

  assert.equal(resolved.url.hostname, "status.example.org");
  assert.deepEqual(resolved.addresses, [{ address: "8.8.8.8", family: 4 }]);
});

test("blocks unsafe protocols, credentials, localhost and private IP literals", async () => {
  for (const target of [
    "file:///etc/passwd",
    "http://user:pass@example.org",
    "http://localhost",
    "http://localhost./",
    "http://127.0.0.1",
    "http://[::1]",
    "http://[::ffff:127.0.0.1]",
    "http://192.168.1.1",
  ]) {
    await assert.rejects(validateTargetUrl(target), { code: "UNSAFE_TARGET" }, target);
  }
});

test("rejects a hostname if any DNS answer is non-public", async () => {
  await assert.rejects(
    validateTargetUrl("https://mixed.example.org", async () => [
      { address: "8.8.8.8", family: 4 },
      { address: "10.0.0.4", family: 4 },
    ]),
    { code: "UNSAFE_TARGET" },
  );
});

test("rejects reserved and non-public address ranges", () => {
  for (const address of [
    "0.0.0.0",
    "100.64.0.1",
    "169.254.1.1",
    "198.18.0.1",
    "203.0.113.1",
    "224.0.0.1",
    "2001:db8::1",
    "3fff::1",
    "4000::1",
    "fc00::1",
    "fe80::1",
  ]) {
    assert.equal(isPublicAddress(address), false, address);
  }

  assert.equal(isPublicAddress("8.8.8.8"), true);
  assert.equal(isPublicAddress("2606:4700:4700::1111"), true);
});
