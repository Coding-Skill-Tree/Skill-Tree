import 'dotenv/config';
import pg from 'pg';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runtimeConfig } from '../lib/runtime-config.js';
import { runXpOutboxBatch, XP_WORKER_CONFIG } from '../services/xp-worker.js';

const { Pool } = pg;
const EXPIRED_LEASE_RECOVERY_INTERVAL_MS = 60_000;
const DEFAULT_POLL_INTERVAL_MS = 1_000;
const MIN_POLL_INTERVAL_MS = 100;
const MAX_POLL_INTERVAL_MS = 300_000;

export function parseXpWorkerPollInterval(rawValue = process.env.XP_WORKER_POLL_INTERVAL_MS) {
  if (rawValue === undefined || rawValue === null || rawValue === '') return DEFAULT_POLL_INTERVAL_MS;
  const value = Number(rawValue);
  if (!Number.isSafeInteger(value) || value < MIN_POLL_INTERVAL_MS || value > MAX_POLL_INTERVAL_MS) {
    throw new Error(`XP_WORKER_POLL_INTERVAL_MS must be an integer from ${MIN_POLL_INTERVAL_MS} to ${MAX_POLL_INTERVAL_MS}.`);
  }
  return value;
}

function createWorkerPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required to start the XP Worker.');
  }
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: runtimeConfig.databasePoolMax,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    ssl: runtimeConfig.databaseSsl ? { rejectUnauthorized: true } : undefined,
  });
  pool.on('error', (error) => {
    console.error('Unexpected XP Worker PostgreSQL pool error.', { code: error?.code ?? 'UNKNOWN' });
  });
  return pool;
}

function summarizeBatch(results) {
  return results.reduce((counts, result) => {
    const status = typeof result?.status === 'string' ? result.status : 'unknown';
    counts[status] = (counts[status] ?? 0) + 1;
    return counts;
  }, {});
}

export function startXpWorkerProcess(options = {}) {
  const pollIntervalMs = options.pollIntervalMs ?? parseXpWorkerPollInterval();
  if (!Number.isSafeInteger(pollIntervalMs)
    || pollIntervalMs < MIN_POLL_INTERVAL_MS
    || pollIntervalMs > MAX_POLL_INTERVAL_MS) {
    throw new Error(`XP Worker poll interval must be an integer from ${MIN_POLL_INTERVAL_MS} to ${MAX_POLL_INTERVAL_MS} milliseconds.`);
  }
  const pool = options.pool ?? createWorkerPool();
  const runBatch = options.runBatch ?? runXpOutboxBatch;
  const logger = options.logger ?? console;
  const processObject = options.processObject ?? process;
  const setIntervalFn = options.setIntervalFn ?? setInterval;
  const clearIntervalFn = options.clearIntervalFn ?? clearInterval;

  let stopping = false;
  let activeBatch = null;
  let shutdownPromise = null;
  let intervalHandle = null;
  let nextRecoveryAt = 0;

  const runBatchOnce = () => {
    if (stopping || activeBatch) return activeBatch;
    activeBatch = (async () => {
      try {
        const pollStartedAt = Date.now();
        const recoverExpired = pollStartedAt >= nextRecoveryAt;
        const results = await runBatch(pool, null, { recoverExpired });
        if (recoverExpired) nextRecoveryAt = pollStartedAt + EXPIRED_LEASE_RECOVERY_INTERVAL_MS;
        if (Array.isArray(results) && results.length > 0) {
          logger.info('XP Worker batch completed.', {
            count: results.length,
            outcomes: summarizeBatch(results),
          });
        }
      } catch (error) {
        logger.error('XP Worker batch failed; polling will continue.', {
          code: error?.code ?? 'XP_WORKER_BATCH_ERROR',
        });
      } finally {
        activeBatch = null;
      }
    })();
    return activeBatch;
  };

  const onSignal = (signal) => {
    void stop(signal).catch(() => {
      processObject.exitCode = 1;
    });
  };
  const onSigint = () => onSignal('SIGINT');
  const onSigterm = () => onSignal('SIGTERM');

  processObject.on('SIGINT', onSigint);
  processObject.on('SIGTERM', onSigterm);

  const stop = (signal = 'shutdown') => {
    if (shutdownPromise) return shutdownPromise;
    stopping = true;
    logger.info(`XP Worker graceful shutdown started (${signal}).`);
    if (intervalHandle !== null) {
      clearIntervalFn(intervalHandle);
      intervalHandle = null;
    }
    shutdownPromise = Promise.resolve().then(async () => {
      try {
        if (activeBatch) await activeBatch;
        await pool.end();
        logger.info('XP Worker graceful shutdown completed.');
      } catch (error) {
        processObject.exitCode = 1;
        logger.error('XP Worker shutdown failed.', { code: error?.code ?? 'XP_WORKER_SHUTDOWN_ERROR' });
        throw error;
      } finally {
        processObject.removeListener?.('SIGINT', onSigint);
        processObject.removeListener?.('SIGTERM', onSigterm);
      }
    });
    return shutdownPromise;
  };

  logger.info('XP Worker started.', {
    pollIntervalMs,
    batchLimit: XP_WORKER_CONFIG.batchLimit,
  });
  intervalHandle = setIntervalFn(() => {
    void runBatchOnce();
  }, pollIntervalMs);
  void runBatchOnce();

  return Object.freeze({ stop });
}

const isDirectExecution = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  startXpWorkerProcess();
}
