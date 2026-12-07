import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { request, startServer } from '../support/http.js';

async function withApi(options, run) {
  const running = await startServer(createApp(options));
  try {
    await run(running.origin);
  } finally {
    await running.close();
  }
}

test('GET /health/live отвечает 200 без обращения к PostgreSQL', async () => {
  let pingCalls = 0;
  const store = {
    async ping() {
      pingCalls += 1;
      throw new Error('db must not be touched');
    },
  };

  await withApi({ store, releaseVersion: '1.2.3' }, async (origin) => {
    const { response, body } = await request(origin, '/health/live');

    assert.equal(response.status, 200);
    assert.deepEqual(body, { status: 'ok' });
    assert.equal(pingCalls, 0);
  });
});

test('GET /health/ready отвечает 200 и сообщает версию при доступной базе', async () => {
  let pingCalls = 0;
  const store = {
    async ping() {
      pingCalls += 1;
      return true;
    },
  };

  await withApi({ store, releaseVersion: '1.2.3' }, async (origin) => {
    const { response, body } = await request(origin, '/health/ready');

    assert.equal(response.status, 200);
    assert.deepEqual(body, { status: 'ready', version: '1.2.3' });
    assert.equal(pingCalls, 1);
  });
});

test('GET /health/ready отвечает 503 без внутренних деталей при отказе базы', async () => {
  const store = {
    async ping() {
      throw Object.assign(new Error('socket detail password=secret'), { code: '08006' });
    },
  };

  await withApi({ store, releaseVersion: '1.2.3' }, async (origin) => {
    const { response, body } = await request(origin, '/health/ready');

    assert.equal(response.status, 503);
    assert.deepEqual(body, { status: 'not_ready', version: '1.2.3' });
    assert.doesNotMatch(JSON.stringify(body), /socket detail|password|secret|08006|stack/i);
  });
});
