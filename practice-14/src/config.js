function parsePort(raw) {
  if (!/^\d+$/.test(raw)) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  return port;
}

function parseBoolean(raw, name) {
  if (raw === undefined) {
    return false;
  }
  if (raw === 'true') {
    return true;
  }
  if (raw === 'false') {
    return false;
  }
  throw new Error(`${name} должен быть true или false.`);
}

function parseHost(raw) {
  const host = (raw ?? '127.0.0.1').trim();
  if (!host || host.length > 255) {
    throw new Error('API_HOST должен быть непустой строкой длиной до 255 символов.');
  }
  return host;
}

const ENVIRONMENTS = new Set(['development', 'test', 'production']);
const LOG_LEVELS = new Set(['debug', 'info', 'warn', 'error']);

function parseEnum(raw, fallback, allowed, name) {
  const value = (raw ?? fallback).trim();
  if (!allowed.has(value)) {
    throw new Error(`${name} имеет недопустимое значение.`);
  }
  return value;
}

function parseReleaseVersion(raw) {
  const value = (raw ?? '0.0.0-local').trim();
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(value)) {
    throw new Error('RELEASE_VERSION должен содержать от 1 до 64 символов: буквы, цифры, ., _, -.');
  }
  return value;
}

function parseJsonBodyLimit(raw) {
  const value = (raw ?? '16384').trim();
  if (!/^\d+$/.test(value)) {
    throw new Error('JSON_BODY_LIMIT_BYTES должен быть целым числом от 1024 до 1048576.');
  }
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1024 || limit > 1048576) {
    throw new Error('JSON_BODY_LIMIT_BYTES должен быть целым числом от 1024 до 1048576.');
  }
  return limit;
}

export function readConfig(env = process.env) {
  const connectionString = env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('Не задан DATABASE_URL. Создайте .env по образцу .env.example.');
  }

  const config = {
    host: parseHost(env.API_HOST),
    port: parsePort(env.API_PORT ?? '5505'),
    connectionString,
    enableDebugReset: parseBoolean(env.ENABLE_DEBUG_RESET, 'ENABLE_DEBUG_RESET'),
    environment: parseEnum(env.NODE_ENV, 'development', ENVIRONMENTS, 'NODE_ENV'),
    logLevel: parseEnum(env.LOG_LEVEL, 'info', LOG_LEVELS, 'LOG_LEVEL'),
    releaseVersion: parseReleaseVersion(env.RELEASE_VERSION),
    jsonBodyLimitBytes: parseJsonBodyLimit(env.JSON_BODY_LIMIT_BYTES),
  };

  if (config.environment === 'production' && config.enableDebugReset) {
    throw new Error('ENABLE_DEBUG_RESET нельзя включать в production.');
  }

  return config;
}
