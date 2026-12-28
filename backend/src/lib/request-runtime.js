import { AsyncLocalStorage } from 'node:async_hooks';

const requestRuntime = new AsyncLocalStorage();

export function runWithRequestRuntime(runtime, operation) {
  return requestRuntime.run(runtime, operation);
}

export function getRequestRuntime() {
  return requestRuntime.getStore();
}
