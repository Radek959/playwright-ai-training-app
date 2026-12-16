import { test, expect } from '@playwright/test';
import { findTaskByTitle, uniqueSuffix } from '../support/data.js';

test('TC-06: bug task without severity is rejected', async ({ request }) => {
  const suffix = uniqueSuffix();
  const title = `Checkout crashes ${suffix}`;
  const data = { title, taskType: 'bug' };

  await test.step('step 1: POST /api/tasks without severity returns 400', async () => {
    const response = await request.post('/api/tasks', { data });

    expect(response.status()).toBe(400);

    await test.step('step 2: response body', async () => {
      const body = await response.json();

      expect(body.error).toBe('Validation failed');
      expect(body.details).toContainEqual({
        field: 'severity',
        message: 'bug tasks require a severity',
      });
    });
  });

  await test.step('step 3: no task with exactly this title exists', async () => {
    expect(await findTaskByTitle(request, title)).toBeUndefined();
  });
});

// Variants from TC-06 ("Warianty"). `body` holds the request fields apart from the unique title;
// a `title` in `body` overrides the unique one.
const cases = [
  {
    name: 'bug task with severity null is rejected',
    body: { taskType: 'bug', severity: null },
    field: 'severity',
    message: 'bug tasks require a severity',
  },
  {
    name: 'research task with estimatedHours 0.5 is rejected',
    body: { taskType: 'research', estimatedHours: 0.5 },
    field: 'estimatedHours',
    message: 'research tasks require estimatedHours >= 1',
  },
  {
    name: 'high priority task with estimatedHours 30 is rejected',
    body: { priority: 'high', estimatedHours: 30 },
    field: 'estimatedHours',
    message: 'high priority tasks cannot exceed 24 estimated hours',
  },
  {
    name: 'task with requiresApproval and no approver is rejected',
    body: { requiresApproval: true },
    field: 'approver',
    message: 'requiresApproval requires an approver',
  },
  {
    name: 'task with 2-character title is rejected',
    body: { title: 'ab' },
    field: 'title',
    message: 'title must be at least 3 characters',
  },
];

for (const c of cases) {
  test(`TC-06: ${c.name}`, async ({ request }) => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const data = { title: `Checkout crashes ${suffix}`, ...c.body };

    await test.step('step 1: POST /api/tasks returns 400', async () => {
      const response = await request.post('/api/tasks', { data });

      expect(response.status()).toBe(400);

      await test.step('step 2: response body', async () => {
        const body = await response.json();

        expect(body.error).toBe('Validation failed');
        expect(body.details).toContainEqual({ field: c.field, message: c.message });
      });
    });

    await test.step('step 3: no task with exactly this title exists', async () => {
      const response = await request.get('/api/tasks');
      expect(response.status()).toBe(200);

      const tasks = await response.json();
      expect(tasks.find((t) => t.title === data.title)).toBeUndefined();
    });
  });
}

test('TC-06: bug task with severity major is created', async ({ request }) => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const data = { title: `Checkout crashes ${suffix}`, taskType: 'bug', severity: 'major' };

  await test.step('step 1: POST /api/tasks with severity major returns 201', async () => {
    const response = await request.post('/api/tasks', { data });

    expect(response.status()).toBe(201);

    await test.step('step 2: response body', async () => {
      const body = await response.json();

      expect(body.id).toBeTruthy();
      expect(body.title).toBe(data.title);
      expect(body.taskType).toBe('bug');
      expect(body.severity).toBe('major');
    });
  });
});
