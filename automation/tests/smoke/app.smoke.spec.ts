import { test, expect } from '../../fixtures/test';

test.describe('smoke', () => {
  test('application root loads without uncaught errors', async ({ page, pageErrors }) => {
    const response = await page.goto('/');
    expect(response?.ok(), 'root page returns a 2xx status').toBeTruthy();
    await expect(page.locator('body')).not.toBeEmpty();
    expect(pageErrors).toEqual([]);
  });
});
