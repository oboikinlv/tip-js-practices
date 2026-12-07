import { randomUUID } from 'node:crypto';

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const SENSITIVE = new Set(['password', 'authorization', 'cookie', 'connectionstring']);

function redact(value) {
  if (Array.isArray(value)) {
    return value.map((item) => redact(item));
  }
  if (!value || typeof value !== 'object') {
    return value;
  }
  const out = {};
  for (const [key, val] of Object.entries(value)) {
    out[key] = SENSITIVE.has(key.toLowerCase()) ? '[REDACTED]' : redact(val);
  }
  return out;
}

export function createLogger({
  level = 'info',
  output = (line) => console.log(line),
  clock = () => new Date().toISOString(),
} = {}) {
  const threshold = LEVELS[level] ?? LEVELS.info;

  function write(entryLevel, event, fields = {}) {
    if ((LEVELS[entryLevel] ?? LEVELS.info) < threshold) {
      return;
    }
    const record = {
      timestamp: clock(),
      level: entryLevel,
      event,
      ...redact(fields),
    };
    output(JSON.stringify(record));
  }

  return {
    level,
    write,
    debug: (event, fields) => write('debug', event, fields),
    info: (event, fields) => write('info', event, fields),
    warn: (event, fields) => write('warn', event, fields),
    error: (event, fields) => write('error', event, fields),
  };
}

export function requestLogger({
  logger,
  createRequestId = () => randomUUID(),
  now = () => performance.now(),
} = {}) {
  if (!logger || typeof logger.info !== 'function') {
    throw new TypeError('Для requestLogger требуется logger.');
  }

  return (req, res, next) => {
    const started = now();
    const incoming = req.header('x-request-id');
    const requestId =
      incoming && String(incoming).trim() ? String(incoming).trim() : createRequestId();
    req.requestId = requestId;
    res.set('X-Request-Id', requestId);

    res.on('finish', () => {
      const rawPath = req.originalUrl || req.url || '/';
      const path = rawPath.split('?')[0];
      const durationMs = Number((now() - started).toFixed(1));
      logger.info('http_request', {
        requestId,
        method: req.method,
        path,
        status: res.statusCode,
        durationMs,
      });
    });

    next();
  };
}
