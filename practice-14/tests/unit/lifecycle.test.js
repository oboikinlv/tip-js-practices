import assert from 'node:assert/strict';
import test from 'node:test';
import { createShutdown } from '../../src/lifecycle.js';

test('shutdown прекращает приём запросов, закрывает pool и пишет итоговый лог', async () => {
  const events = [];
  const logger = { info: (event) => events.push(event), error: (event) => events.push(event) };
  let serverClosed = 0;
  let poolClosed = 0;

  const server = {
    listening: true,
    close(cb) {
      serverClosed += 1;
      this.listening = false;
      cb();
    },
  };
  const pool = {
    async end() {
      poolClosed += 1;
    },
  };

  const shutdown = createShutdown({ server, pool, logger, timeoutMs: 100 });
  await shutdown('SIGTERM');

  assert.equal(serverClosed, 1);
  assert.equal(poolClosed, 1);
  assert.ok(events.includes('shutdown_started'));
  assert.ok(events.includes('shutdown_completed'));
});

test('повторный shutdown возвращает тот же promise и не закрывает ресурсы дважды', async () => {
  let serverClosed = 0;
  let poolClosed = 0;
  const server = {
    listening: true,
    close(cb) {
      serverClosed += 1;
      this.listening = false;
      cb();
    },
  };
  const pool = {
    async end() {
      poolClosed += 1;
    },
  };
  const shutdown = createShutdown({
    server,
    pool,
    logger: { info() {}, error() {} },
    timeoutMs: 100,
  });

  const p1 = shutdown('SIGINT');
  const p2 = shutdown('SIGTERM');
  assert.strictEqual(p1, p2);
  await p1;

  assert.equal(serverClosed, 1);
  assert.equal(poolClosed, 1);
});

test('shutdown завершается ошибкой после ограниченного таймаута', async () => {
  const server = {
    listening: true,
    close() {
      // never calls callback
    },
  };
  const pool = { async end() {} };
  const shutdown = createShutdown({
    server,
    pool,
    logger: { info() {}, error() {} },
    timeoutMs: 20,
  });

  await assert.rejects(() => shutdown('SIGTERM'), /timeout/i);
});
