const assert = require("node:assert/strict");
const test = require("node:test");
const { createMonitorScheduler } = require("../../src/services/monitor-scheduler");

function deferred() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

test("shares a per-monitor lock between immediate and scheduled checks", async () => {
  const firstCheck = deferred();
  let started = 0;
  const monitor = { _id: "monitor-1" };
  const apiMonitorModel = {
    findOne: async () => monitor,
    find: () => ({
      select: () => ({
        lean: async () => [{ _id: monitor._id }],
      }),
    }),
  };
  const scheduler = createMonitorScheduler({
    apiMonitorModel,
    monitoringService: {
      runCheck: async () => {
        started += 1;
        await firstCheck.promise;
      },
    },
    pollIntervalMs: 5,
    onError: () => {},
  });

  const immediate = scheduler.runNow(monitor._id);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(await scheduler.runNow(monitor._id), null);

  scheduler.start();
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(started, 1);

  firstCheck.resolve();
  await immediate;
  await scheduler.stop();
});

test("waits for an in-flight check before deleting its monitor", async () => {
  const checkGate = deferred();
  let removed = false;
  const scheduler = createMonitorScheduler({
    apiMonitorModel: { findOne: async () => ({ _id: "monitor-2" }) },
    monitoringService: { runCheck: async () => checkGate.promise },
    onError: () => {},
  });

  const runningCheck = scheduler.runNow("monitor-2");
  await new Promise((resolve) => setTimeout(resolve, 0));
  const deletion = scheduler.deleteMonitor("monitor-2", async () => {
    removed = true;
    return { _id: "monitor-2" };
  });

  assert.equal(await scheduler.runNow("monitor-2"), null);
  assert.equal(removed, false);

  checkGate.resolve();
  await runningCheck;
  assert.equal((await deletion)._id, "monitor-2");
  assert.equal(removed, true);
});
