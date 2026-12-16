import { test, expect } from '@playwright/test';
import { TasksPage } from '../pages/TasksPage.js';

test('smoke: task list opens and the wizard button is visible', async ({ page }) => {
  const tasksPage = new TasksPage(page);

  await tasksPage.goto();

  await expect(tasksPage.newTaskButton).toBeVisible();
});
