import { expect } from '@playwright/test';

/**
 * Unique suffix for test data: timestamp plus a short random part, so parallel tests
 * started in the same millisecond still get different values.
 */
export function uniqueSuffix() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Creates a task through `POST /api/tasks`, checks the 201 status and returns the created task.
 * Without `overrides.title` the task gets a unique title.
 */
export async function createTask(request, overrides = {}) {
  const data = { title: `Test task ${uniqueSuffix()}`, ...overrides };
  const response = await request.post('/api/tasks', { data });
  expect(response.status(), `POST /api/tasks ${JSON.stringify(data)}`).toBe(201);
  return response.json();
}

/**
 * Creates a user through `POST /api/users` with a unique name and e-mail
 * (both can be overridden), checks the 201 status and returns the created user.
 */
export async function createUser(request, overrides = {}) {
  const suffix = uniqueSuffix();
  const data = {
    name: `Test User ${suffix}`,
    email: `test.user.${suffix}@example.com`,
    ...overrides,
  };
  const response = await request.post('/api/users', { data });
  expect(response.status(), `POST /api/users ${JSON.stringify(data)}`).toBe(201);
  return response.json();
}

/**
 * Finds a task in `GET /api/tasks` by full title equality (never "contains").
 * Returns the task or `undefined`. Titles carry a unique suffix, so more than one
 * match means broken test data and fails right here.
 */
export async function findTaskByTitle(request, title) {
  const response = await request.get('/api/tasks');
  expect(response.status(), 'GET /api/tasks').toBe(200);

  const tasks = await response.json();
  const matches = tasks.filter((t) => t.title === title);
  expect(matches.length, `tasks titled "${title}"`).toBeLessThanOrEqual(1);
  return matches[0];
}
