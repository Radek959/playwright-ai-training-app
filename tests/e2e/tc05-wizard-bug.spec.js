import { test, expect } from '@playwright/test';
import { findTaskByTitle, uniqueSuffix } from '../support/data.js';

// Client-side messages, not in the product docs (TC-05 "Uwagi dla automatyzacji"): taken from the test case.
const severityRequired = 'Bugs require a severity level';
const researchHoursRequired = 'Research tasks require a time estimate of at least 1 hour';

test('TC-05: bug task in the wizard requires a severity', async ({ page, request }) => {
  const title = `Checkout crashes on save ${uniqueSuffix()}`;
  const dialog = page.getByRole('dialog');
  const step2Heading = dialog.getByRole('heading', { name: 'Step 2: Assignment and details' });
  const severitySelect = dialog.getByLabel('Severity');

  await page.goto('/tasks');

  await test.step('step 1: New Task, type Bug, title and priority Medium fill step 1', async () => {
    await page.getByTestId('open-wizard-btn').click();
    await expect(dialog).toBeVisible();

    await dialog.getByLabel('Task type').selectOption('bug');
    await dialog.getByLabel('Task title').fill(title);
    await dialog.getByTestId('task-priority-select').selectOption('medium');

    await expect(dialog.getByLabel('Task type')).toHaveValue('bug');
    await expect(dialog.getByLabel('Task title')).toHaveValue(title);
    await expect(dialog.getByTestId('task-priority-select')).toHaveValue('medium');
  });

  await test.step('step 2: Next opens step 2 with the Severity field', async () => {
    await dialog.getByRole('button', { name: 'Next →' }).click();

    await expect(step2Heading).toBeVisible();
    await expect(severitySelect).toBeVisible();
    await expect(severitySelect).toHaveValue('');
  });

  await test.step('step 3: Next without severity keeps step 2 and shows the message', async () => {
    await dialog.getByRole('button', { name: 'Next →' }).click();

    await expect(dialog.getByRole('alert')).toHaveText(severityRequired);
    await expect(step2Heading).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Step 3: Summary' })).toBeHidden();
  });

  await test.step('step 4: severity Major and Next show the summary with type bug and severity major', async () => {
    await severitySelect.selectOption('major');
    await dialog.getByRole('button', { name: 'Next →' }).click();

    await expect(dialog.getByRole('heading', { name: 'Step 3: Summary' })).toBeVisible();
    const summary = dialog.getByTestId('wizard-summary');
    await expect(summary.getByText('bug', { exact: true })).toBeVisible();
    await expect(summary.getByText('major', { exact: true })).toBeVisible();
  });

  await test.step('step 5: Create task closes the wizard', async () => {
    await dialog.getByRole('button', { name: 'Create task' }).click();

    await expect(dialog).toBeHidden();
  });

  await test.step('step 6: GET /api/tasks has the task with type bug and severity major', async () => {
    const task = await findTaskByTitle(request, title);

    expect(task, `task "${title}" in GET /api/tasks`).toBeDefined();
    expect(task.taskType).toBe('bug');
    expect(task.severity).toBe('major');
    expect(task.priority).toBe('medium');
    expect(task.status).toBe('todo');
  });
});

test('TC-05: severity is not sent after changing the type from Bug to Feature', async ({ page, request }) => {
  const title = `Checkout crashes on save ${uniqueSuffix()}`;
  const dialog = page.getByRole('dialog');

  await page.goto('/tasks');
  await page.getByTestId('open-wizard-btn').click();
  await expect(dialog).toBeVisible();

  await test.step('type Bug with severity Major selected on step 2', async () => {
    await dialog.getByLabel('Task type').selectOption('bug');
    await dialog.getByLabel('Task title').fill(title);
    await dialog.getByTestId('task-priority-select').selectOption('medium');
    await dialog.getByRole('button', { name: 'Next →' }).click();
    await dialog.getByLabel('Severity').selectOption('major');

    await expect(dialog.getByLabel('Severity')).toHaveValue('major');
  });

  await test.step('back to step 1, type changed to Feature: step 2 has no Severity field', async () => {
    await dialog.getByRole('button', { name: '← Back' }).click();
    await dialog.getByLabel('Task type').selectOption('feature');
    await dialog.getByRole('button', { name: 'Next →' }).click();

    await expect(dialog.getByRole('heading', { name: 'Step 2: Assignment and details' })).toBeVisible();
    await expect(dialog.getByLabel('Severity')).toBeHidden();
  });

  await test.step('POST /api/tasks body has no severity', async () => {
    await dialog.getByRole('button', { name: 'Next →' }).click();
    await expect(dialog.getByRole('heading', { name: 'Step 3: Summary' })).toBeVisible();

    const requestPromise = page.waitForRequest(
      (r) => r.url().includes('/api/tasks') && r.method() === 'POST',
    );
    await dialog.getByRole('button', { name: 'Create task' }).click();
    const req = await requestPromise;

    expect(req.postDataJSON()).toMatchObject({ title, taskType: 'feature' });
    expect(req.postDataJSON()).not.toHaveProperty('severity');
    await expect(dialog).toBeHidden();
  });

  await test.step('saved task is a feature without severity', async () => {
    const task = await findTaskByTitle(request, title);

    expect(task, `task "${title}" in GET /api/tasks`).toBeDefined();
    expect(task.taskType).toBe('feature');
    expect(task).not.toHaveProperty('severity');
  });
});

// Research variants of TC-05: the estimate must be at least 1 hour.
for (const { label, hours } of [
  { label: 'without an estimate is rejected on step 2', hours: '' },
  { label: 'with estimate 0.5 is rejected on step 2', hours: '0.5' },
]) {
  test(`TC-05: research task ${label}`, async ({ page }) => {
    const dialog = page.getByRole('dialog');
    const step2Heading = dialog.getByRole('heading', { name: 'Step 2: Assignment and details' });

    await page.goto('/tasks');
    await page.getByTestId('open-wizard-btn').click();
    await expect(dialog).toBeVisible();

    await test.step('type Research, title and priority Medium, then Next', async () => {
      await dialog.getByLabel('Task type').selectOption('research');
      await dialog.getByLabel('Task title').fill(`Research caching options ${uniqueSuffix()}`);
      await dialog.getByTestId('task-priority-select').selectOption('medium');
      await dialog.getByRole('button', { name: 'Next →' }).click();

      await expect(step2Heading).toBeVisible();
    });

    await test.step(`estimate "${hours}" and Next keep step 2 with the message`, async () => {
      await dialog.getByLabel('Estimated time (hours)').fill(hours);
      await dialog.getByRole('button', { name: 'Next →' }).click();

      await expect(dialog.getByRole('alert')).toHaveText(researchHoursRequired);
      await expect(step2Heading).toBeVisible();
      await expect(dialog.getByRole('heading', { name: 'Step 3: Summary' })).toBeHidden();
    });
  });
}

test('TC-05: research task with estimate 1 goes to the summary', async ({ page }) => {
  const dialog = page.getByRole('dialog');

  await page.goto('/tasks');
  await page.getByTestId('open-wizard-btn').click();
  await expect(dialog).toBeVisible();

  await test.step('type Research, title and priority Medium, then Next', async () => {
    await dialog.getByLabel('Task type').selectOption('research');
    await dialog.getByLabel('Task title').fill(`Research caching options ${uniqueSuffix()}`);
    await dialog.getByTestId('task-priority-select').selectOption('medium');
    await dialog.getByRole('button', { name: 'Next →' }).click();

    await expect(dialog.getByRole('heading', { name: 'Step 2: Assignment and details' })).toBeVisible();
  });

  await test.step('estimate 1 and Next open the summary', async () => {
    await dialog.getByLabel('Estimated time (hours)').fill('1');
    await dialog.getByRole('button', { name: 'Next →' }).click();

    await expect(dialog.getByRole('heading', { name: 'Step 3: Summary' })).toBeVisible();
    await expect(dialog.getByRole('alert')).toBeHidden();
  });
});
