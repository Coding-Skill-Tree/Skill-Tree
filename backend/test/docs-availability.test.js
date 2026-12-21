import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { devWorkbenchRouter } from '../src/routes/dev-workbench.js';

test('API Explorer, Swagger UI, OpenAPI, and workbench are mounted only outside production', async () => {
  const originalNodeEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'production';
    const productionApp = createApp();
    const productionRoutes = productionApp.router.stack;
    assert.ok(!productionRoutes.some((layer) => layer.handle === devWorkbenchRouter));
    assert.ok(!productionRoutes.some((layer) => layer.route?.path === '/api/openapi.json'));
    await withServer(productionApp, async (baseUrl) => {
      for (const path of ['/api/docs/', '/api/swagger', '/api/swagger/initializer.js', '/api/swagger/navigation.css', '/api/swagger/swagger-ui.css', '/api/swagger/swagger-ui-bundle.js']) {
        assert.equal((await fetch(`${baseUrl}${path}`)).status, 404);
      }
    });

    process.env.NODE_ENV = 'development';
    const developmentApp = createApp();
    const developmentRoutes = developmentApp.router.stack;
    assert.ok(developmentRoutes.some((layer) => layer.handle === devWorkbenchRouter));
    assert.ok(developmentRoutes.some((layer) => layer.route?.path === '/api/openapi.json'));
    await withServer(developmentApp, async (baseUrl) => {
      const explorer = await fetch(`${baseUrl}/api/docs/`);
      assert.equal(explorer.status, 200);
      assert.match(await explorer.text(), /Skill Tree API Explorer/u);

      const swagger = await fetch(`${baseUrl}/api/swagger`);
      assert.equal(swagger.status, 200);
      assert.match(await swagger.text(), /Skill Tree Swagger UI/u);
      const csp = swagger.headers.get('content-security-policy');
      assert.match(csp, /script-src 'self'/u);
      assert.match(csp, /connect-src 'self'/u);

      const initializer = await fetch(`${baseUrl}/api/swagger/initializer.js`);
      assert.equal(initializer.status, 200);
      assert.match(await initializer.text(), /url: '\/api\/openapi\.json'/u);
      for (const asset of ['navigation.css', 'swagger-ui.css', 'swagger-ui-bundle.js']) {
        const response = await fetch(`${baseUrl}/api/swagger/${asset}`);
        assert.equal(response.status, 200);
        assert.ok((await response.text()).length > 1_000);
      }
      assert.equal((await fetch(`${baseUrl}/api/swagger/swagger-initializer.js`)).status, 404);
    });
  } finally {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }
});

async function withServer(app, run) {
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}
