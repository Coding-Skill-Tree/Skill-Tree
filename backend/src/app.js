import express from 'express';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { pool } from './db/pool.js';
import { HttpError } from './lib/http-error.js';
import { sendSuccess } from './lib/api-response.js';
import { requestContext, notFound, errorHandler } from './middleware/error-handler.js';
import { apiRateLimit } from './middleware/api-rate-limit.js';
import { securityHeaders } from './middleware/security-headers.js';
import { requireSameOrigin } from './middleware/require-same-origin.js';
import { corsAllowlist } from './middleware/cors.js';
import { runtimeConfig } from './lib/runtime-config.js';
import { authRouter } from './routes/auth.js';
import { adminRouter } from './routes/admin.js';
import { adminQuestionsRouter } from './routes/admin-questions.js';
import { progressRouter } from './routes/progress.js';
import { skillsRouter } from './routes/skills.js';
import { quizzesRouter } from './routes/quizzes.js';
import { notificationsRouter } from './routes/notifications.js';
import { devWorkbenchRouter } from './routes/dev-workbench.js';

let openApiDocument;
function getOpenApiDocument() {
  openApiDocument ??= JSON.parse(readFileSync(new URL('../openapi.json', import.meta.url), 'utf8'));
  return openApiDocument;
}
const apiDocsDirectory = fileURLToPath(new URL('../docs-ui', import.meta.url));
const swaggerPageDirectory = fileURLToPath(new URL('../swagger-ui', import.meta.url));
const require = createRequire(import.meta.url);

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', runtimeConfig.trustProxyHops);
  app.use(requestContext);
  app.use(securityHeaders);
  app.use('/api', corsAllowlist);
  app.use('/api', apiRateLimit);
  app.use('/api', requireSameOrigin);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', async (_request, response, next) => {
    try {
      await pool.query('SELECT 1');
      sendSuccess(response, { status: 'ok', database: 'connected' });
    } catch {
      next(new HttpError(503, 'DATABASE_UNAVAILABLE', '資料庫暫時無法連線'));
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    app.get('/api/openapi.json', (_request, response) => response.json(getOpenApiDocument()));
    app.use('/api/docs', express.static(apiDocsDirectory, { index: 'index.html' }));
    const swaggerAssetsDirectory = require('swagger-ui-dist').getAbsoluteFSPath();
    app.get('/api/swagger', (_request, response) => response.sendFile('index.html', { root: swaggerPageDirectory }));
    app.get('/api/swagger/initializer.js', (_request, response) => response.sendFile('initializer.js', { root: swaggerPageDirectory }));
    app.get('/api/swagger/navigation.css', (_request, response) => response.sendFile('navigation.css', { root: swaggerPageDirectory }));
    app.get('/api/swagger/swagger-ui.css', (_request, response) => response.sendFile('swagger-ui.css', { root: swaggerAssetsDirectory }));
    app.get('/api/swagger/swagger-ui-bundle.js', (_request, response) => response.sendFile('swagger-ui-bundle.js', { root: swaggerAssetsDirectory }));
    app.use('/api/dev/workbench', devWorkbenchRouter);
  }

  app.use('/api', authRouter);
  app.use('/api', progressRouter);
  app.use('/api', skillsRouter);
  app.use('/api/admin/questions', adminQuestionsRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api', quizzesRouter);
  app.use('/api', notificationsRouter);
  app.use('/api', notFound);
  app.use(errorHandler);
  return app;
}

export const app = createApp();
