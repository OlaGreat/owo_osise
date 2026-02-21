import Fastify from 'fastify';
import { registerBatchRoutes } from './routes/batches.js';
import { registerBundleRoutes } from './routes/bundles.js';

const app = Fastify({ logger: true });

app.addHook('onRequest', async (_request, reply) => {
  reply.header('access-control-allow-origin', '*');
  reply.header('access-control-allow-methods', 'GET,POST,OPTIONS');
  reply.header('access-control-allow-headers', 'content-type');
});

app.options('*', async (_request, reply) => {
  return reply.status(204).send();
});

registerBatchRoutes(app);
registerBundleRoutes(app);

app.get('/health', async () => ({ ok: true }));

const port = Number(process.env.PORT ?? '4000');
app.listen({ port, host: '0.0.0.0' }).catch((error) => {
  app.log.error(error);
  process.exit(1);
});
