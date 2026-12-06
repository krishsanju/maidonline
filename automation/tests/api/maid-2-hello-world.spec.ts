import { test, expect } from '../../fixtures/test';

test.describe('API: Hello World', () => {
  test('GET / should return a 200 status with a "Hello World!" message', async ({ api }) => {
    const response = await api.get('/');

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ message: 'Hello World!' });
  });
});
