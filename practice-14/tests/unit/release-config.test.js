import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

const baseEnv = {
  DATABASE_URL: 'postgresql://user:password@127.0.0.1:5432/test',
};

test('readConfig читает API_HOST и отклоняет пробельное значение', () => {
  const config = readConfig({ ...baseEnv, API_HOST: '0.0.0.0' });
  assert.equal(config.host, '0.0.0.0');

  assert.throws(() => readConfig({ ...baseEnv, API_HOST: '   ' }), /API_HOST/);
});

test('readConfig применяет безопасные значения NODE_ENV, LOG_LEVEL и RELEASE_VERSION', () => {
  const config = readConfig(baseEnv);
  assert.equal(config.environment, 'development');
  assert.equal(config.logLevel, 'info');
  assert.equal(config.releaseVersion, '0.0.0-local');
  assert.equal(config.host, '127.0.0.1');
  assert.equal(config.port, 5505);
});

test('readConfig отклоняет неизвестные environment, log level и release version', () => {
  assert.throws(() => readConfig({ ...baseEnv, NODE_ENV: 'staging' }), /NODE_ENV/);
  assert.throws(() => readConfig({ ...baseEnv, LOG_LEVEL: 'verbose' }), /LOG_LEVEL/);
  assert.throws(
    () => readConfig({ ...baseEnv, RELEASE_VERSION: 'bad version!' }),
    /RELEASE_VERSION/,
  );
});

test('readConfig запрещает ENABLE_DEBUG_RESET=true в production', () => {
  assert.throws(
    () =>
      readConfig({
        ...baseEnv,
        NODE_ENV: 'production',
        ENABLE_DEBUG_RESET: 'true',
      }),
    /ENABLE_DEBUG_RESET/,
  );
});
