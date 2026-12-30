const APP_ROUTES = [
  /^\/$/u,
  /^\/(?:skilltree|profile|login|register|onboarding|forgot-password|reset-password|skillmap|demo|quizs|dashboard)$/u,
  /^\/admin(?:\/.*)?$/u,
  /^\/materials\/[^/]+$/u,
  /^\/learn\/[^/]+$/u,
  /^\/quiz\/attempts\/[^/]+(?:\/result)?$/u,
];
const STAGING_API_ORIGIN = "https://skill-tree-staging-api.zxc555432.workers.dev";
const PRODUCTION_API_ORIGIN = "https://skill-tree-production-api.zxc555432.workers.dev";
const PRODUCTION_HOSTS = new Set(["skill-tree.cc", "www.skill-tree.cc", "skill-tree-production.pages.dev"]);

export async function onRequest(context) {
  const requestUrl = new URL(context.request.url);
  const { pathname } = requestUrl;
  if (pathname === "/api" || pathname.startsWith("/api/")) {
    let apiOrigin;
    try {
      const defaultOrigin = PRODUCTION_HOSTS.has(requestUrl.hostname)
        ? PRODUCTION_API_ORIGIN
        : STAGING_API_ORIGIN;
      apiOrigin = new URL(context.env?.SKILL_TREE_API_URL || defaultOrigin);
    } catch {
      return Response.json({ error: "STAGING_API_UNAVAILABLE" }, { status: 503 });
    }

    const upstream = new URL(`${pathname}${requestUrl.search}`, apiOrigin);
    try {
      return await fetch(new Request(upstream, context.request));
    } catch {
      return Response.json({ error: "STAGING_API_UNAVAILABLE" }, { status: 502 });
    }
  }

  const response = await context.next();
  if (response.status !== 200 || !response.headers.get("content-type")?.includes("text/html")) {
    return response;
  }

  if (APP_ROUTES.some((route) => route.test(pathname))) return response;

  return new Response(response.body, {
    status: 404,
    statusText: "Not Found",
    headers: response.headers,
  });
}
