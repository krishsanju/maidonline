import type { Page, Route } from '@playwright/test';

export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RecordedCall {
  method: string;
  path: string;
  query: URLSearchParams;
  body: any;
}

export interface MockResponse {
  status?: number;
  json?: unknown;
  /** Delay before responding, to assert loading states. */
  delayMs?: number;
}

type Handler = MockResponse | ((call: RecordedCall) => MockResponse);

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
};

/**
 * Intercepts every fetch/XHR call to the backend. Calls without a registered
 * mock are blocked, so a UI test can never write to a real system by accident.
 */
export class MockApi {
  readonly calls: RecordedCall[] = [];
  readonly unmocked: string[] = [];
  private handlers: { method: Method; path: string | RegExp; handler: Handler }[] = [];

  constructor(private readonly page: Page, private readonly apiURL: string) {}

  async install(): Promise<void> {
    await this.page.route(`${this.apiURL}/**`, (route) => this.dispatch(route));
  }

  /** Register a mock. A later registration for the same route wins. */
  on(method: Method, path: string | RegExp, handler: Handler): void {
    this.handlers.unshift({ method, path, handler });
  }

  callsTo(method: Method, path: string | RegExp): RecordedCall[] {
    return this.calls.filter((c) => c.method === method && this.matches(path, c.path));
  }

  private matches(expected: string | RegExp, actual: string): boolean {
    return typeof expected === 'string' ? expected === actual : expected.test(actual);
  }

  private async dispatch(route: Route): Promise<void> {
    const request = route.request();
    // Page loads and static assets pass through (matters when UI and API share an origin).
    if (!['fetch', 'xhr'].includes(request.resourceType())) return route.fallback();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS_HEADERS });

    const url = new URL(request.url());
    let body: any = request.postData();
    try {
      body = body ? JSON.parse(body) : null;
    } catch {
      // keep non-JSON bodies as text
    }
    const call: RecordedCall = { method: request.method(), path: url.pathname, query: url.searchParams, body };
    this.calls.push(call);

    const match = this.handlers.find((h) => h.method === call.method && this.matches(h.path, call.path));
    if (!match) {
      this.unmocked.push(`${call.method} ${call.path}`);
      return route.abort('blockedbyclient');
    }

    const response = typeof match.handler === 'function' ? match.handler(call) : match.handler;
    if (response.delayMs) await new Promise((resolve) => setTimeout(resolve, response.delayMs));
    await route.fulfill({
      status: response.status ?? 200,
      headers: CORS_HEADERS,
      contentType: 'application/json',
      body: JSON.stringify(response.json ?? {}),
    });
  }
}
