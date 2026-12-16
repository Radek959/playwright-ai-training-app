import { test, expect } from '@playwright/test';
import { findTaskByTitle, uniqueSuffix } from '../support/data.js';
import { findTaskCard } from '../support/ui.js';

const highPriorityWarning = 'High priority tasks should be completed within 24h';

test('TC-01: task is created through the wizard', async ({ page, request }) => {
  const title = `Prepare release notes ${uniqueSuffix()}`;
  const dialog = page.getByRole('dialog');

  await page.goto('/tasks');

  await test.step('step 1: New Task opens the wizard on step 1 with type Feature', async () => {
    await page.getByTestId('open-wizard-btn').click();

    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAccessibleName('Create task — step 1 of 3: Basic information');
    await expect(dialog.getByRole('heading', { name: 'Step 1: Basic information' })).toBeVisible();
    await expect(dialog.getByLabel('Task type')).toHaveValue('feature');
    await expect(dialog.getByRole('option', { name: 'Feature', selected: true })).toBeAttached();
  });

  await test.step('step 2: title and priority High show the 24h warning', async () => {
    await dialog.getByLabel('Task title').fill(title);
    await dialog.getByTestId('task-priority-select').selectOption('high');

    await expect(dialog.getByLabel('Task title')).toHaveValue(title);
    await expect(dialog.getByTestId('high-priority-warning')).toHaveText(highPriorityWarning);
  });

  await test.step('step 3: Next opens step 2 with assignee "-- unassigned --"', async () => {
    await dialog.getByRole('button', { name: 'Next →' }).click();

    await expect(dialog.getByRole('heading', { name: 'Step 2: Assignment and details' })).toBeVisible();
    await expect(dialog.getByLabel('Assign to')).toHaveValue('');
    await expect(dialog.getByRole('option', { name: '-- unassigned --', selected: true })).toBeAttached();
  });

  await test.step('step 4: Next opens the summary with the title and priority high', async () => {
    await dialog.getByRole('button', { name: 'Next →' }).click();

    await expect(dialog.getByRole('heading', { name: 'Step 3: Summary' })).toBeVisible();
    const summary = dialog.getByTestId('wizard-summary');
    await expect(summary.getByText(title, { exact: true })).toBeVisible();
    await expect(summary.getByText('high', { exact: true })).toBeVisible();
  });

  await test.step('step 5: Create task closes the wizard', async () => {
    await dialog.getByRole('button', { name: 'Create task' }).click();

    await expect(dialog).toBeHidden();
  });

  await test.step('step 6: GET /api/tasks has exactly one task with this title and the expected fields', async () => {
    const task = await findTaskByTitle(request, title);

    expect(task, `task "${title}" in GET /api/tasks`).toBeDefined();
    expect(task.status).toBe('todo');
    expect(task.priority).toBe('high');
    expect(task.taskType).toBe('feature');
    expect(task).not.toHaveProperty('assigneeId');
    expect(task).not.toHaveProperty('dueDate');
    expect(task.tags).toEqual([]);
    expect(task.dependencies).toEqual([]);
    expect(task.requiresApproval).toBe(false);
  });

  await test.step('step 7: the card on Active (Priority: High) has the title and "P: high"', async () => {
    const card = await findTaskCard(page, title, { priority: 'high' });

    await expect(card).toBeVisible();
    await expect(card.getByRole('heading')).toHaveText(title);
    await expect(card.getByText('P: high', { exact: true })).toBeVisible();
  });
});

// Title variants of TC-01: the length is checked after trimming spaces.
for (const { label, shortTitle } of [
  { label: 'ab', shortTitle: 'ab' },
  { label: 'ab padded with spaces', shortTitle: '   ab   ' },
]) {
  test(`TC-01: title "${label}" is rejected on step 1`, async ({ page }) => {
    const dialog = page.getByRole('dialog');

    await page.goto('/tasks');
    await page.getByTestId('open-wizard-btn').click();
    await expect(dialog).toBeVisible();

    await test.step('fill the short title and click Next', async () => {
      await dialog.getByLabel('Task title').fill(shortTitle);
      await dialog.getByTestId('task-priority-select').selectOption('medium');
      await dialog.getByRole('button', { name: 'Next →' }).click();
    });

    await test.step('validation message is shown and the wizard stays on step 1', async () => {
      await expect(dialog.getByRole('alert')).toHaveText('Title must be at least 3 characters');
      await expect(dialog.getByRole('heading', { name: 'Step 1: Basic information' })).toBeVisible();
      await expect(dialog.getByRole('heading', { name: 'Step 2: Assignment and details' })).toBeHidden();
    });
  });
}

test('TC-01: priority Medium shows no 24h warning', async ({ page }) => {
  const dialog = page.getByRole('dialog');

  await page.goto('/tasks');
  await page.getByTestId('open-wizard-btn').click();
  await expect(dialog).toBeVisible();

  await test.step('priority High shows the warning', async () => {
    await dialog.getByTestId('task-priority-select').selectOption('high');

    await expect(dialog.getByTestId('high-priority-warning')).toHaveText(highPriorityWarning);
  });

  await test.step('priority Medium hides the warning', async () => {
    await dialog.getByTestId('task-priority-select').selectOption('medium');

    await expect(dialog.getByTestId('high-priority-warning')).toBeHidden();
  });
});
