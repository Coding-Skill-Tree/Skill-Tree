import assert from 'node:assert/strict';
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { test } from 'node:test';

test('production API app can load without the optional OpenAPI file', async () => {
  process.env.NODE_ENV = 'production';
  process.env.APP_ORIGINS = 'https://skill-tree.cc';
  process.env.DATABASE_SSL = 'true';
  process.env.EMAIL_CODE_SECRET = 'test-secret-that-is-long-enough-123456';

  const originalReadFileSync = fs.readFileSync;
  let openApiReadAttempted = false;
  fs.readFileSync = function readFileSyncWithoutOpenApi(file, ...args) {
    if (String(file).endsWith('/openapi.json')) {
      openApiReadAttempted = true;
      const error = new Error('OpenAPI file is not bundled with the production Worker');
      error.code = 'ENOENT';
      throw error;
    }
    return originalReadFileSync.call(this, file, ...args);
  };
  syncBuiltinESMExports();

  try {
    const { createApp } = await import('../src/app.js?production-openapi-lazy-test');
    assert.doesNotThrow(() => createApp());
    assert.equal(openApiReadAttempted, false);
  } finally {
    fs.readFileSync = originalReadFileSync;
    syncBuiltinESMExports();
  }
});
