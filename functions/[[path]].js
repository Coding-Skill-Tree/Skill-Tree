const APP_ROUTES = [
  /^\/$/u,
  /^\/(?:skilltree|profile|login|register|onboarding|forgot-password|reset-password|skillmap|demo|quizs|dashboard)$/u,
  /^\/admin(?:\/.*)?$/u,
  /^\/materials\/[^/]+$/u,
  /^\/learn\/[^/]+$/u,
  /^\/quiz\/attempts\/[^/]+(?:\/result)?$/u,
];

export async function onRequest(context) {
  const response = await context.next();
  if (response.status !== 200 || !response.headers.get("content-type")?.includes("text/html")) {
    return response;
  }

  const { pathname } = new URL(context.request.url);
  if (pathname === "/api" || pathname.startsWith("/api/")) return response;
  if (APP_ROUTES.some((route) => route.test(pathname))) return response;

  return new Response(response.body, {
    status: 404,
    statusText: "Not Found",
    headers: response.headers,
  });
}
