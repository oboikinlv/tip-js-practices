export function createShutdown({ server, pool, logger, timeoutMs = 10000 } = {}) {
  let shutdownPromise;

  return function shutdown(signal = 'SIGTERM') {
    if (shutdownPromise) {
      return shutdownPromise;
    }

    shutdownPromise = (async () => {
      logger?.info?.('shutdown_started', { signal });

      const closeServer = () =>
        new Promise((resolve, reject) => {
          if (!server || typeof server.close !== 'function') {
            resolve();
            return;
          }
          if (server.listening === false) {
            resolve();
            return;
          }
          server.close((error) => {
            if (error && error.code !== 'ERR_SERVER_NOT_RUNNING') {
              reject(error);
              return;
            }
            resolve();
          });
        });

      const closePool = async () => {
        if (pool && typeof pool.end === 'function') {
          await pool.end();
        }
      };

      let timeoutId;
      const timeout = new Promise((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error('Shutdown timeout exceeded'));
        }, timeoutMs);
        if (typeof timeoutId.unref === 'function') {
          timeoutId.unref();
        }
      });

      const work = (async () => {
        await closeServer();
        await closePool();
      })();

      try {
        await Promise.race([work, timeout]);
        logger?.info?.('shutdown_completed', { signal });
      } catch (error) {
        logger?.error?.('shutdown_failed', { signal, message: error.message });
        throw error;
      } finally {
        clearTimeout(timeoutId);
      }
    })();

    return shutdownPromise;
  };
}
