import { env } from 'cloudflare:workers';
import { httpServerHandler } from 'cloudflare:node';
import pg from 'pg';
import { runWithRequestRuntime } from '../src/lib/request-runtime.js';

const { Client } = pg;
let apiHandlerPromise;

function getApiHandler() {
  if (!apiHandlerPromise) {
    apiHandlerPromise = Promise.all([
      import('../src/app.js'),
      import('../src/services/email-service.js'),
    ]).then(([{ app }, { validateEmailRuntime }]) => {
      validateEmailRuntime({
        hasEmailBinding: Boolean(env.EMAIL),
        allowEmailDisabled: env.EMAIL_DELIVERY_MODE === 'disabled',
      });
      app.listen(3000);
      return httpServerHandler({ port: 3000 });
    });
  }
  return apiHandlerPromise;
}

async function withDatabase(binding, runtime, operation) {
  const client = new Client({ connectionString: binding.connectionString });
  await client.connect();
  try {
    return await runWithRequestRuntime({ ...runtime, databaseClient: client }, operation);
  } finally {
    await client.end();
  }
}

async function runXpWorkerBatch(bindings) {
  await withDatabase(bindings.XP_HYPERDRIVE, {}, async () => {
    const [{ pool }, { runXpOutboxBatch }] = await Promise.all([
      import('../src/db/pool.js'),
      import('../src/services/xp-worker.js'),
    ]);
    const results = await runXpOutboxBatch(pool);
    if (results.length > 0) {
      const outcomes = results.reduce((summary, result) => {
        const status = typeof result?.status === 'string' ? result.status : 'unknown';
        summary[status] = (summary[status] ?? 0) + 1;
        return summary;
      }, {});
      console.info('Production XP Worker batch completed.', { count: results.length, outcomes });
    }
  });
}

export default {
  async fetch(request, bindings) {
    const handler = await getApiHandler();
    return withDatabase(
      bindings.HYPERDRIVE,
      {
        email: bindings.EMAIL,
        emailDisabled: bindings.EMAIL_DELIVERY_MODE === 'disabled',
      },
      () => handler.fetch(request),
    );
  },

  scheduled(_controller, bindings, executionContext) {
    executionContext.waitUntil(runXpWorkerBatch(bindings));
  },
};
