import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

test('readConfig читает рабочую нормальную конфигурацию', () => {
  const config = readConfig({
    API_PORT: '5513',
    DATABASE_URL: 'postgresql://user:password@127.0.0.1:5432/test',
    ENABLE_DEBUG_RESET: 'true',
  });
  assert.deepEqual(config, {
    port: 5513,
    connectionString: 'postgresql://user:password@127.0.0.1:5432/test',
    enableDebugReset: true,
  });
});

test('readConfig использует значения по умолчанию', () => {
  const config = readConfig({ DATABASE_URL: 'postgresql://example' });
  assert.equal(config.port, 5505);
  assert.equal(config.enableDebugReset, false);
});

test('readConfig отклоняет отсутствие DATABASE_URL и строки из пробелов', () => {
  assert.throws(() => readConfig({}), /DATABASE_URL/);
  assert.throws(() => readConfig({ DATABASE_URL: '   ' }), /DATABASE_URL/);
});

test('readConfig отклоняет порт вне диапазона и некорректный reset', () => {
  assert.throws(
    () => readConfig({ DATABASE_URL: 'postgres://x', API_PORT: '80' }),
    /API_PORT/,
  );
  assert.throws(
    () => readConfig({ DATABASE_URL: 'postgres://x', API_PORT: '70000' }),
    /API_PORT/,
  );
  assert.throws(
    () => readConfig({ DATABASE_URL: 'postgres://x', API_PORT: 'abc' }),
    /API_PORT/,
  );
  assert.throws(
    () => readConfig({ DATABASE_URL: 'postgres://x', ENABLE_DEBUG_RESET: 'yes' }),
    /ENABLE_DEBUG_RESET/,
  );
});

test('readConfig принимает только true или false для ENABLE_DEBUG_RESET', () => {
  assert.equal(
    readConfig({ DATABASE_URL: 'postgres://x', ENABLE_DEBUG_RESET: 'true' }).enableDebugReset,
    true,
  );
  assert.equal(
    readConfig({ DATABASE_URL: 'postgres://x', ENABLE_DEBUG_RESET: 'false' }).enableDebugReset,
    false,
  );
  assert.throws(
    () => readConfig({ DATABASE_URL: 'postgres://x', ENABLE_DEBUG_RESET: '1' }),
    /ENABLE_DEBUG_RESET/,
  );
});
