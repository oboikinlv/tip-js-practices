import { Router } from 'express';

export function createHealthRouter({ store, releaseVersion = '0.0.0-local' } = {}) {
  if (!store || typeof store.ping !== 'function') {
    throw new TypeError('Для health router требуется store с методом ping.');
  }

  const router = Router({ caseSensitive: true });

  router.get('/live', (req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  router.get('/ready', async (req, res) => {
    try {
      await store.ping();
      res.status(200).json({ status: 'ready', version: releaseVersion });
    } catch {
      res.status(503).json({ status: 'not_ready', version: releaseVersion });
    }
  });

  return router;
}
