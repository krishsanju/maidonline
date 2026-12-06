import { test as base, expect, request, type APIRequestContext } from '@playwright/test';
import { env } from '../utils/env';
import { MockApi } from '../utils/mockApi';

interface Fixtures {
  /** Mocked backend for UI tests. */
  mockApi: MockApi;
  /** Real HTTP client for API tests, rooted at API_URL. */
  api: APIRequestContext;
  /** Uncaught exceptions thrown by the page. */
  pageErrors: Error[];
}

export const test = base.extend<Fixtures>({
  mockApi: async ({ page }, use) => {
    const mockApi = new MockApi(page, env.apiURL);
    await mockApi.install();
    await use(mockApi);
    expect(mockApi.unmocked, 'backend calls without a mock').toEqual([]);
  },
  api: async ({}, use) => {
    const context = await request.newContext({ baseURL: env.apiURL });
    await use(context);
    await context.dispose();
  },
  pageErrors: async ({ page }, use) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    await use(errors);
  },
});

export { expect, env };
