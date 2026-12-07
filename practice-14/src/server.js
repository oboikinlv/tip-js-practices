import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createPool } from './db.js';
import { createPostgresStore } from './store.js';
import { createLogger } from './logger.js';
import { createShutdown } from './lifecycle.js';

let pool;
let server;

try {
  const config = readConfig();
  const logger = createLogger({ level: config.logLevel });
  pool = createPool(config.connectionString);
  const store = createPostgresStore(pool);
  await store.ping();

  const app = createApp({
    store,
    enableDebugReset: config.enableDebugReset,
    releaseVersion: config.releaseVersion,
    logger,
    jsonBodyLimitBytes: config.jsonBodyLimitBytes,
  });

  server = app.listen(config.port, config.host, () => {
    logger.info('server_started', {
      host: config.host,
      port: config.port,
      environment: config.environment,
      releaseVersion: config.releaseVersion,
    });
  });

  const shutdown = createShutdown({ server, pool, logger, timeoutMs: 10000 });

  server.on('error', (error) => {
    logger.error('server_error', {
      message: error.code === 'EADDRINUSE' ? `Порт ${config.port} занят.` : error.message,
      code: error.code,
    });
    process.exitCode = 1;
  });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      shutdown(signal)
        .then(() => {
          process.exitCode = 0;
        })
        .catch((error) => {
          logger.error('shutdown_error', { signal, message: error.message });
          process.exitCode = 1;
        });
    });
  }
} catch (error) {
  console.error(`API не запущен: ${error.message}`);
  if (pool) {
    await pool.end().catch(() => {});
  }
  process.exitCode = 1;
}
