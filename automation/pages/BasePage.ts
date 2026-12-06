import type { Page } from '@playwright/test';

/** Extend this for each screen. Keep locators here and assertions in the specs. */
export abstract class BasePage {
  abstract readonly path: string;

  constructor(readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto(this.path);
  }
}
