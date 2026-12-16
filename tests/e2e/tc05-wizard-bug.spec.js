import { test, expect } from '@playwright/test';
import { findTaskByTitle, uniqueSuffix } from '../support/data.js';
import { TasksPage } from '../pages/TasksPage.js';
import { TaskWizard } from '../pages/TaskWizard.js';

// Client-side messages, not in the product docs (TC-05 "Uwagi dla automatyzacji"): taken from the test case.
const severityRequired = 'Bugs require a severity level';
const researchHoursRequired = 'Research tasks require a time estimate of at least 1 hour';

test('TC-05: bug task in the wizard requires a severity', async ({ page, request }) => {
  const title = `Checkout crashes on save ${uniqueSuffix()}`;
  const tasksPage = new TasksPage(page);
  const wizard = new TaskWizard(page);

  await tasksPage.goto();

  await test.step('step 1: New Task, type Bug, title and priority Medium fill step 1', async () => {
    await tasksPage.openWizard();
    await expect(wizard.dialog).toBeVisible();

    await wizard.fillBasicInfo({ type: 'bug', title, priority: 'medium' });

    await expect(wizard.typeSelect).toHaveValue('bug');
    await expect(wizard.titleInput).toHaveValue(title);
    await expect(wizard.prioritySelect).toHaveValue('medium');
  });

  await test.step('step 2: Next opens step 2 with the Severity field', async () => {
    await wizard.next();

    await expect(wizard.step2Heading).toBeVisible();
    await expect(wizard.severitySelect).toBeVisible();
    await expect(wizard.severitySelect).toHaveValue('');
  });

  await test.step('step 3: Next without severity keeps step 2 and shows the message', async () => {
    await wizard.next();

    await expect(wizard.validationMessage).toHaveText(severityRequired);
    await expect(wizard.step2Heading).toBeVisible();
    await expect(wizard.step3Heading).toBeHidden();
  });

  await test.step('step 4: severity Major and Next show the summary with type bug and severity major', async () => {
    await wizard.fillDetails({ severity: 'major' });
    await wizard.next();

    await expect(wizard.step3Heading).toBeVisible();
    await expect(wizard.summary.getByText('bug', { exact: true })).toBeVisible();
    await expect(wizard.summary.getByText('major', { exact: true })).toBeVisible();
  });

  await test.step('step 5: Create task closes the wizard', async () => {
    await wizard.create();

    await expect(wizard.dialog).toBeHidden();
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
  const tasksPage = new TasksPage(page);
  const wizard = new TaskWizard(page);

  await tasksPage.goto();
  await tasksPage.openWizard();
  await expect(wizard.dialog).toBeVisible();

  await test.step('type Bug with severity Major selected on step 2', async () => {
    await wizard.fillBasicInfo({ type: 'bug', title, priority: 'medium' });
    await wizard.next();
    await wizard.fillDetails({ severity: 'major' });

    await expect(wizard.severitySelect).toHaveValue('major');
  });

  await test.step('back to step 1, type changed to Feature: step 2 has no Severity field', async () => {
    await wizard.back();
    await wizard.fillBasicInfo({ type: 'feature' });
    await wizard.next();

    await expect(wizard.step2Heading).toBeVisible();
    await expect(wizard.severitySelect).toBeHidden();
  });

  await test.step('POST /api/tasks body has no severity', async () => {
    await wizard.next();
    await expect(wizard.step3Heading).toBeVisible();

    const requestPromise = page.waitForRequest(
      (r) => r.url().includes('/api/tasks') && r.method() === 'POST',
    );
    await wizard.create();
    const req = await requestPromise;

    expect(req.postDataJSON()).toMatchObject({ title, taskType: 'feature' });
    expect(req.postDataJSON()).not.toHaveProperty('severity');
    await expect(wizard.dialog).toBeHidden();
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
    const tasksPage = new TasksPage(page);
    const wizard = new TaskWizard(page);

    await tasksPage.goto();
    await tasksPage.openWizard();
    await expect(wizard.dialog).toBeVisible();

    await test.step('type Research, title and priority Medium, then Next', async () => {
      await wizard.fillBasicInfo({
        type: 'research',
        title: `Research caching options ${uniqueSuffix()}`,
        priority: 'medium',
      });
      await wizard.next();

      await expect(wizard.step2Heading).toBeVisible();
    });

    await test.step(`estimate "${hours}" and Next keep step 2 with the message`, async () => {
      await wizard.fillDetails({ estimatedHours: hours });
      await wizard.next();

      await expect(wizard.validationMessage).toHaveText(researchHoursRequired);
      await expect(wizard.step2Heading).toBeVisible();
      await expect(wizard.step3Heading).toBeHidden();
    });
  });
}

test('TC-05: research task with estimate 1 goes to the summary', async ({ page }) => {
  const tasksPage = new TasksPage(page);
  const wizard = new TaskWizard(page);

  await tasksPage.goto();
  await tasksPage.openWizard();
  await expect(wizard.dialog).toBeVisible();

  await test.step('type Research, title and priority Medium, then Next', async () => {
    await wizard.fillBasicInfo({
      type: 'research',
      title: `Research caching options ${uniqueSuffix()}`,
      priority: 'medium',
    });
    await wizard.next();

    await expect(wizard.step2Heading).toBeVisible();
  });

  await test.step('estimate 1 and Next open the summary', async () => {
    await wizard.fillDetails({ estimatedHours: '1' });
    await wizard.next();

    await expect(wizard.step3Heading).toBeVisible();
    await expect(wizard.validationMessage).toBeHidden();
  });
});
