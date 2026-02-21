import type { FastifyInstance } from 'fastify';
import { validateUpload } from '../validation/payroll.js';
import { buildBatchArtifacts } from '../services/buildBatch.js';
import { loadBatches, saveBatches, saveBundle } from '../storage/files.js';
import type { BatchRecord } from '../types.js';

export const registerBatchRoutes = (app: FastifyInstance): void => {
  app.post('/api/payroll/upload', async (request, reply) => {
    try {
      const validated = validateUpload(request.body);
      const artifacts = buildBatchArtifacts(validated.batchId, validated.entries);
      const batches = await loadBatches();

      const batchRecord: BatchRecord = {
        batchId: validated.batchId,
        root: artifacts.root,
        totalAmount: artifacts.totalAmount.toString(),
        remainingAmount: artifacts.totalAmount.toString(),
        expiry: validated.expiry,
        tokenAddress: validated.tokenAddress,
        count: validated.entries.length,
        circuitVersion: '0x6e6f69722d706179726f6c6c2d7631',
        createdAt: new Date().toISOString()
      };

      batches[validated.batchId] = batchRecord;
      await saveBatches(batches);

      await Promise.all(
        Object.entries(artifacts.byWalletHash).map(([walletHash, bundle]) =>
          saveBundle(validated.batchId, walletHash, bundle)
        )
      );

      return reply.send({
        ok: true,
        batch: batchRecord
      });
    } catch (error) {
      return reply.status(400).send({
        ok: false,
        message: error instanceof Error ? error.message : 'Payroll missing required fields.'
      });
    }
  });

  app.get('/api/batches/:batchId', async (request, reply) => {
    const { batchId } = request.params as { batchId: string };
    const batches = await loadBatches();
    const batch = batches[batchId];

    if (!batch) {
      return reply.status(404).send({ ok: false, message: 'Invalid batch' });
    }

    return reply.send({ ok: true, batch });
  });
};
