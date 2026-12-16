import { test, expect } from '@playwright/test';
import { findTaskByTitle, uniqueSuffix } from '../support/data.js';
import { findTaskCard } from '../support/ui.js';

const description = 'Room for the sprint review';

test('TC-02: task is created through Quick Add', async ({ page, request }) => {
  const title = `Book a meeting room ${uniqueSuffix()}`;

  await page.goto('/tasks');

  await test.step('step 1: Quick Add shows only Title, Description, Status, Priority, Due date and Assignee', async () => {
    await page.getByRole('button', { name: 'Quick Add' }).click();

    await expect(page.getByRole('button', { name: 'Hide Add' })).toHaveAttribute('aria-expanded', 'true');
    for (const label of ['Title', 'Description', 'Status', 'Priority', 'Due date', 'Assignee']) {
      await expect(page.getByLabel(label, { exact: true }), `Quick Add field "${label}"`).toBeVisible();
    }
    // The wizard is closed, so these labels could only come from the Quick Add form.
    for (const label of ['Task type', 'Severity', 'Estimated hours', 'Tags', 'Dependencies', 'Approver']) {
      await expect(page.getByLabel(label), `field "${label}" must not be in Quick Add`).toHaveCount(0);
    }
    await expect(page.getByRole('checkbox')).toHaveCount(0);
  });

  await test.step('step 2: title, description, status To Do and priority Low are filled in', async () => {
    await page.getByLabel('Title', { exact: true }).fill(title);
    await page.getByLabel('Description', { exact: true }).fill(description);
    await page.getByLabel('Status', { exact: true }).selectOption({ label: 'To Do' });
    await page.getByLabel('Priority', { exact: true }).selectOption({ label: 'Low' });

    await expect(page.getByLabel('Title', { exact: true })).toHaveValue(title);
    await expect(page.getByLabel('Description', { exact: true })).toHaveValue(description);
    await expect(page.getByLabel('Status', { exact: true })).toHaveValue('todo');
    await expect(page.getByLabel('Priority', { exact: true })).toHaveValue('low');
  });

  await test.step('step 3: Add task saves the task and clears the Title field', async () => {
    const responsePromise = page.waitForResponse(
      (r) => r.url().endsWith('/api/tasks') && r.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Add task' }).click();

    expect((await responsePromise).status()).toBe(201);
    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('');
  });

  await test.step('step 4: GET /api/tasks has exactly one task with this title and the Quick Add fields', async () => {
    const task = await findTaskByTitle(request, title);

    expect(task, `task "${title}" in GET /api/tasks`).toBeDefined();
    expect(task.description).toBe(description);
    expect(task.status).toBe('todo');
    expect(task.priority).toBe('low');
    for (const field of ['taskType', 'severity', 'estimatedHours', 'approver', 'dueDate', 'assigneeId']) {
      expect(task, `field "${field}" must not be set`).not.toHaveProperty(field);
    }
    expect(task.tags).toEqual([]);
    expect(task.dependencies).toEqual([]);
    expect(task.requiresApproval).toBe(false);
  });

  await test.step('step 5: the card on Active (Priority: Low) has the title, description and "P: low"', async () => {
    const card = await findTaskCard(page, title, { priority: 'low' });

    await expect(card).toBeVisible();
    await expect(card.getByRole('heading')).toHaveText(title);
    await expect(card.getByText(description, { exact: true })).toBeVisible();
    await expect(card.getByText('P: low', { exact: true })).toBeVisible();
  });
});

test('TC-02: task with status In Progress is saved and shown on Active', async ({ page, request }) => {
  const title = `Book a meeting room ${uniqueSuffix()}`;

  await page.goto('/tasks');
  await page.getByRole('button', { name: 'Quick Add' }).click();

  await test.step('fill the form with status In Progress and click Add task', async () => {
    await page.getByLabel('Title', { exact: true }).fill(title);
    await page.getByLabel('Description', { exact: true }).fill(description);
    await page.getByLabel('Status', { exact: true }).selectOption({ label: 'In Progress' });
    await page.getByLabel('Priority', { exact: true }).selectOption({ label: 'Low' });

    const responsePromise = page.waitForResponse(
      (r) => r.url().endsWith('/api/tasks') && r.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Add task' }).click();

    expect((await responsePromise).status()).toBe(201);
    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('');
  });

  await test.step('GET /api/tasks has the task with status "in-progress"', async () => {
    const task = await findTaskByTitle(request, title);

    expect(task, `task "${title}" in GET /api/tasks`).toBeDefined();
    expect(task.status).toBe('in-progress');
    expect(task.priority).toBe('low');
  });

  await test.step('the card is on Active (Priority: Low) with status in-progress', async () => {
    const card = await findTaskCard(page, title, { priority: 'low' });

    await expect(card).toBeVisible();
    await expect(card.getByText('in-progress', { exact: true })).toBeVisible();
    await expect(card.getByText('P: low', { exact: true })).toBeVisible();
  });
});

test('TC-02: empty title does not create a task', async ({ page, request }) => {
  // Unique description identifies the task that must not be created (the title is empty).
  const uniqueDescription = `${description} ${uniqueSuffix()}`;
  const postRequests = [];
  page.on('request', (r) => {
    if (r.url().endsWith('/api/tasks') && r.method() === 'POST') postRequests.push(r.url());
  });

  await page.goto('/tasks');
  await page.getByRole('button', { name: 'Quick Add' }).click();
  const titleInput = page.getByLabel('Title', { exact: true });

  await test.step('fill only the description and click Add task', async () => {
    await page.getByLabel('Description', { exact: true }).fill(uniqueDescription);
    await page.getByRole('button', { name: 'Add task' }).click();
  });

  await test.step('a validation message is shown on Title and the form keeps its values', async () => {
    // The exact message text is not documented (open question in the test cases);
    // the form uses native `required` validation, so we check that a message exists.
    await expect.poll(() => titleInput.evaluate((el) => el.validity.valueMissing)).toBe(true);
    await expect.poll(() => titleInput.evaluate((el) => el.validationMessage)).not.toBe('');
    await expect(page.getByLabel('Description', { exact: true })).toHaveValue(uniqueDescription);
  });

  await test.step('no task is created: no POST was sent and GET /api/tasks has no such task', async () => {
    expect(postRequests).toHaveLength(0);

    const response = await request.get('/api/tasks');
    expect(response.status()).toBe(200);
    const tasks = await response.json();
    expect(tasks.filter((t) => t.description === uniqueDescription)).toHaveLength(0);
  });
});
