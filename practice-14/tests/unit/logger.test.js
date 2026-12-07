import assert from 'node:assert/strict';
import test from 'node:test';
import { createLogger, requestLogger } from '../../src/logger.js';

test('logger пишет одну JSON-запись с обязательными полями', () => {
  const lines = [];
  const logger = createLogger({
    level: 'info',
    output: (line) => lines.push(line),
    clock: () => '2026-01-01T00:00:00.000Z',
  });

  logger.info('server_started', { port: 5505 });

  assert.equal(lines.length, 1);
  const record = JSON.parse(lines[0]);
  assert.deepEqual(record, {
    timestamp: '2026-01-01T00:00:00.000Z',
    level: 'info',
    event: 'server_started',
    port: 5505,
  });
});

test('logger отбрасывает события ниже настроенного уровня', () => {
  const lines = [];
  const logger = createLogger({ level: 'warn', output: (line) => lines.push(line) });

  logger.debug('debug_event');
  logger.info('info_event');
  logger.warn('warn_event');

  assert.equal(lines.length, 1);
  assert.equal(JSON.parse(lines[0]).event, 'warn_event');
});

test('logger скрывает password, authorization, cookie и connectionString', () => {
  const lines = [];
  const logger = createLogger({ level: 'info', output: (line) => lines.push(line) });

  logger.info('db_connect', {
    password: 'secret',
    authorization: 'Bearer token',
    cookie: 'session=abc',
    connectionString: 'postgres://user:secret@localhost/db',
    nested: { password: 'also-secret' },
  });

  const record = JSON.parse(lines[0]);
  assert.equal(record.password, '[REDACTED]');
  assert.equal(record.authorization, '[REDACTED]');
  assert.equal(record.cookie, '[REDACTED]');
  assert.equal(record.connectionString, '[REDACTED]');
  assert.equal(record.nested.password, '[REDACTED]');
});

test('requestLogger возвращает X-Request-Id и фиксирует метод, путь, статус и durationMs', async () => {
  const lines = [];
  const logger = createLogger({ level: 'info', output: (line) => lines.push(line) });
  let t = 0;
  const middleware = requestLogger({
    logger,
    createRequestId: () => 'req-1',
    now: () => {
      t += 5;
      return t;
    },
  });

  const req = {
    method: 'GET',
    originalUrl: '/api/tasks?completed=true',
    header: (name) => (name.toLowerCase() === 'x-request-id' ? '' : undefined),
  };

  const headers = new Map();
  const listeners = new Map();
  const res = {
    statusCode: 200,
    set: (name, value) => headers.set(name, value),
    on: (event, handler) => listeners.set(event, handler),
  };

  middleware(req, res, () => {});
  assert.equal(req.requestId, 'req-1');
  assert.equal(headers.get('X-Request-Id'), 'req-1');

  listeners.get('finish')();
  const record = JSON.parse(lines[0]);
  assert.equal(record.event, 'http_request');
  assert.equal(record.requestId, 'req-1');
  assert.equal(record.method, 'GET');
  assert.equal(record.path, '/api/tasks');
  assert.equal(record.status, 200);
  assert.equal(record.durationMs, 5);
});
