import { test, expect } from '../../fixtures/test';

test.describe('E2E: Hello World', () => {
  test('should display "Hello World" on the home page', async ({ page, mockApi }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Hello World' })).toBeVisible();
  });
});
