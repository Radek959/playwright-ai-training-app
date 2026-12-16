import { test, expect } from '@playwright/test';
import { findTaskByTitle, uniqueSuffix } from '../support/data.js';
import { TasksPage } from '../pages/TasksPage.js';
import { TaskWizard } from '../pages/TaskWizard.js';

const highPriorityWarning = 'High priority tasks should be completed within 24h';

test('TC-01: task is created through the wizard', async ({ page, request }) => {
  const title = `Prepare release notes ${uniqueSuffix()}`;
  const tasksPage = new TasksPage(page);
  const wizard = new TaskWizard(page);

  await tasksPage.goto();

  await test.step('step 1: New Task opens the wizard on step 1 with type Feature', async () => {
    await tasksPage.openWizard();

    await expect(wizard.dialog).toBeVisible();
    await expect(wizard.dialog).toHaveAccessibleName('Create task — step 1 of 3: Basic information');
    await expect(wizard.step1Heading).toBeVisible();
    await expect(wizard.typeSelect).toHaveValue('feature');
    await expect(wizard.typeSelect.getByRole('option', { name: 'Feature', selected: true })).toBeAttached();
  });

  await test.step('step 2: title and priority High show the 24h warning', async () => {
    await wizard.fillBasicInfo({ title, priority: 'high' });

    await expect(wizard.titleInput).toHaveValue(title);
    await expect(wizard.highPriorityWarning).toHaveText(highPriorityWarning);
  });

  await test.step('step 3: Next opens step 2 with assignee "-- unassigned --"', async () => {
    await wizard.next();

    await expect(wizard.step2Heading).toBeVisible();
    await expect(wizard.assigneeSelect).toHaveValue('');
    await expect(wizard.assigneeSelect.getByRole('option', { name: '-- unassigned --', selected: true })).toBeAttached();
  });

  await test.step('step 4: Next opens the summary with the title and priority high', async () => {
    await wizard.next();

    await expect(wizard.step3Heading).toBeVisible();
    await expect(wizard.summary.getByText(title, { exact: true })).toBeVisible();
    await expect(wizard.summary.getByText('high', { exact: true })).toBeVisible();
  });

  await test.step('step 5: Create task closes the wizard', async () => {
    await wizard.create();

    await expect(wizard.dialog).toBeHidden();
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
    const card = await tasksPage.findTaskCard(title, { priority: 'high' });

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
    const tasksPage = new TasksPage(page);
    const wizard = new TaskWizard(page);

    await tasksPage.goto();
    await tasksPage.openWizard();
    await expect(wizard.dialog).toBeVisible();

    await test.step('fill the short title and click Next', async () => {
      await wizard.fillBasicInfo({ title: shortTitle, priority: 'medium' });
      await wizard.next();
    });

    await test.step('validation message is shown and the wizard stays on step 1', async () => {
      await expect(wizard.validationMessage).toHaveText('Title must be at least 3 characters');
      await expect(wizard.step1Heading).toBeVisible();
      await expect(wizard.step2Heading).toBeHidden();
    });
  });
}

test('TC-01: priority Medium shows no 24h warning', async ({ page }) => {
  const tasksPage = new TasksPage(page);
  const wizard = new TaskWizard(page);

  await tasksPage.goto();
  await tasksPage.openWizard();
  await expect(wizard.dialog).toBeVisible();

  await test.step('priority High shows the warning', async () => {
    await wizard.fillBasicInfo({ priority: 'high' });

    await expect(wizard.highPriorityWarning).toHaveText(highPriorityWarning);
  });

  await test.step('priority Medium hides the warning', async () => {
    await wizard.fillBasicInfo({ priority: 'medium' });

    await expect(wizard.highPriorityWarning).toBeHidden();
  });
});
