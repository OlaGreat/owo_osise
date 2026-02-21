import type { FastifyInstance } from 'fastify';
import { loadBundle } from '../storage/files.js';

const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 30;
const requestLedger = new Map<string, { count: number; windowStart: number }>();

const isRateLimited = (key: string): boolean => {
  const now = Date.now();
  const entry = requestLedger.get(key);
  if (!entry || now - entry.windowStart > RATE_WINDOW_MS) {
    requestLedger.set(key, { count: 1, windowStart: now });
    return false;
  }

  entry.count += 1;
  requestLedger.set(key, entry);
  return entry.count > RATE_MAX;
};

export const registerBundleRoutes = (app: FastifyInstance): void => {
  app.get('/bundles/:batchId/:walletHash', async (request, reply) => {
    const ip = request.ip ?? 'unknown';
    if (isRateLimited(ip)) {
      return reply.status(429).send({ ok: false, message: 'No payroll claim found for this wallet.' });
    }

    const { batchId, walletHash } = request.params as { batchId: string; walletHash: string };
    const bundle = await loadBundle(batchId, walletHash);

    if (!bundle) {
      return reply.status(404).send({ ok: false, message: 'No payroll claim found for this wallet.' });
    }

    return reply.send({
      ok: true,
      bundle
    });
  });
};
