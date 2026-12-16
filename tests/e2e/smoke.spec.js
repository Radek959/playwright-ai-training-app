import { test, expect } from '@playwright/test';

test('smoke: task list opens and the wizard button is visible', async ({ page }) => {
  await page.goto('/tasks');

  await expect(page.getByTestId('open-wizard-btn')).toBeVisible();
});
