import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { test } from 'node:test';
import { parseXpWorkerPollInterval, startXpWorkerProcess } from '../src/workers/xp-worker-process.js';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function createHarness({ runBatch = async () => [], pollIntervalMs = 1_000 } = {}) {
  const processObject = new EventEmitter();
  const calls = { batch: 0, end: 0, timers: [], cleared: [], info: [], error: [] };
  const pool = { async end() { calls.end += 1; } };
  const logger = {
    info(...args) { calls.info.push(args); },
    error(...args) { calls.error.push(args); },
  };
  const worker = startXpWorkerProcess({
    pool,
    runBatch: async (...args) => {
      calls.batch += 1;
      return runBatch(...args);
    },
    pollIntervalMs,
    logger,
    processObject,
    setIntervalFn(callback, delay) {
      const timer = { callback, delay };
      calls.timers.push(timer);
      return timer;
    },
    clearIntervalFn(timer) { calls.cleared.push(timer); },
  });
  return { calls, processObject, pool, worker };
}

async function flush() {
  await new Promise((resolve) => setImmediate(resolve));
}

test('Worker starts immediately, logs startup, and polls on the configured interval', async () => {
  const harness = createHarness({ runBatch: async () => [{ status: 'completed' }] });
  await flush();

  assert.equal(harness.calls.batch, 1);
  assert.equal(harness.calls.timers[0].delay, 1_000);
  assert.equal(harness.calls.info[0][0], 'XP Worker started.');
  assert.deepEqual(harness.calls.info[1][1].outcomes, { completed: 1 });

  harness.calls.timers[0].callback();
  await flush();
  assert.equal(harness.calls.batch, 2);
  await harness.worker.stop();
});

test('a timer tick cannot overlap an active batch', async () => {
  const running = deferred();
  const harness = createHarness({ runBatch: () => running.promise });
  await flush();

  harness.calls.timers[0].callback();
  harness.calls.timers[0].callback();
  await flush();
  assert.equal(harness.calls.batch, 1);

  running.resolve([]);
  await flush();
  harness.calls.timers[0].callback();
  await flush();
  assert.equal(harness.calls.batch, 2);
  await harness.worker.stop();
});

test('a failed batch is logged and a later interval continues polling', async () => {
  let callCount = 0;
  const harness = createHarness({ runBatch: async () => {
    callCount += 1;
    if (callCount === 1) throw Object.assign(new Error('private details'), { code: '08006' });
    return [];
  } });
  await flush();

  assert.equal(harness.calls.error.length, 1);
  assert.deepEqual(harness.calls.error[0], [
    'XP Worker batch failed; polling will continue.',
    { code: '08006' },
  ]);
  harness.calls.timers[0].callback();
  await flush();
  assert.equal(harness.calls.batch, 2);
  await harness.worker.stop();
});

test('shutdown clears polling and a late timer callback cannot start another batch', async () => {
  const harness = createHarness();
  await flush();
  const timer = harness.calls.timers[0];

  await harness.worker.stop('SIGTERM');
  timer.callback();
  await flush();

  assert.deepEqual(harness.calls.cleared, [timer]);
  assert.equal(harness.calls.batch, 1);
  assert.equal(harness.calls.end, 1);
});

test('shutdown waits for an active batch before ending the pool', async () => {
  const running = deferred();
  const harness = createHarness({ runBatch: () => running.promise });
  await flush();
  let stopped = false;
  const shutdown = harness.worker.stop('SIGINT').then(() => { stopped = true; });
  await flush();

  assert.equal(stopped, false);
  assert.equal(harness.calls.end, 0);
  running.resolve([]);
  await shutdown;
  assert.equal(harness.calls.end, 1);
});

test('the PostgreSQL pool is closed only once when stop is called repeatedly', async () => {
  const harness = createHarness();
  await flush();

  const first = harness.worker.stop();
  const second = harness.worker.stop();
  assert.equal(first, second);
  await Promise.all([first, second]);
  assert.equal(harness.calls.end, 1);
});

test('repeated SIGINT and SIGTERM signals share one shutdown operation', async () => {
  const harness = createHarness();
  await flush();

  harness.processObject.emit('SIGINT');
  harness.processObject.emit('SIGTERM');
  await flush();
  await harness.worker.stop();

  assert.equal(harness.calls.end, 1);
  assert.equal(harness.processObject.listenerCount('SIGINT'), 0);
  assert.equal(harness.processObject.listenerCount('SIGTERM'), 0);
});

test('poll interval defaults and accepts configured values, while rejecting invalid values', () => {
  assert.equal(parseXpWorkerPollInterval(undefined), 1_000);
  assert.equal(parseXpWorkerPollInterval('2500'), 2_500);
  for (const value of ['0', '-1', 'abc', '99', '300001', '1.5']) {
    assert.throws(() => parseXpWorkerPollInterval(value), /XP_WORKER_POLL_INTERVAL_MS/u);
  }
});

test('invalid injected polling interval is rejected before the worker starts', () => {
  assert.throws(() => startXpWorkerProcess({
    pool: { async end() {} },
    pollIntervalMs: 0,
    logger: { info() {}, error() {} },
    processObject: new EventEmitter(),
  }), /poll interval/u);
});
