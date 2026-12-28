const DEFAULT_API_ORIGIN = 'https://skill-tree-production-api.zxc555432.workers.dev';

export default {
  async fetch(request, env) {
    const incoming = new URL(request.url);
    if (incoming.pathname === '/api' || incoming.pathname.startsWith('/api/')) {
      let apiOrigin;
      try {
        apiOrigin = new URL(env.SKILL_TREE_API_URL || DEFAULT_API_ORIGIN);
      } catch {
        return Response.json({ error: 'PRODUCTION_API_UNAVAILABLE' }, { status: 503 });
      }

      const upstream = new URL(`${incoming.pathname}${incoming.search}`, apiOrigin);
      try {
        return await fetch(new Request(upstream, request));
      } catch {
        return Response.json({ error: 'PRODUCTION_API_UNAVAILABLE' }, { status: 502 });
      }
    }

    return env.ASSETS.fetch(request);
  },
};
