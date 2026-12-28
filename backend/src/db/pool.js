import 'dotenv/config';
import pg from 'pg';
import { runtimeConfig } from '../lib/runtime-config.js';
import { getRequestRuntime } from '../lib/request-runtime.js';

const { Pool } = pg;
let nodePool;

function getNodePool() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required. Copy backend/.env.example to backend/.env and configure PostgreSQL.');
  }
  if (!nodePool) {
    nodePool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: runtimeConfig.databasePoolMax,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      ssl: runtimeConfig.databaseSsl ? { rejectUnauthorized: true } : undefined,
    });
    nodePool.on('error', (error) => {
      console.error('Unexpected PostgreSQL pool error:', error.message);
    });
  }
  return nodePool;
}

// Cloudflare Workers supply one pg Client per request through AsyncLocalStorage.
// Local Node deployments continue to use the normal reusable pg Pool.
const poolAdapter = {
  query(...args) {
    const { databaseClient } = getRequestRuntime() ?? {};
    return (databaseClient ?? getNodePool()).query(...args);
  },
  connect() {
    const { databaseClient } = getRequestRuntime() ?? {};
    if (databaseClient) {
      return Promise.resolve({
        query: databaseClient.query.bind(databaseClient),
        release() {},
      });
    }
    return getNodePool().connect();
  },
  on(...args) {
    return getNodePool().on(...args);
  },
  end() {
    return nodePool?.end() ?? Promise.resolve();
  },
};

// Integration tests temporarily replace adapter methods to simulate database outages.
export const pool = process.env.NODE_ENV === 'test' ? poolAdapter : Object.freeze(poolAdapter);

export async function closePool() {
  await nodePool?.end();
}
