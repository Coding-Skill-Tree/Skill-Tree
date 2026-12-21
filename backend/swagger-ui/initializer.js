window.SwaggerUIBundle({
  dom_id: '#swagger-ui',
  url: '/api/openapi.json',
  deepLinking: true,
  displayRequestDuration: true,
  filter: true,
  withCredentials: true,
  persistAuthorization: false,
  validatorUrl: null,
  requestInterceptor(request) {
    const url = new URL(request.url, window.location.origin);
    if (url.origin !== window.location.origin) {
      throw new Error('Swagger UI 僅允許呼叫同源 API。');
    }
    return request;
  },
});
