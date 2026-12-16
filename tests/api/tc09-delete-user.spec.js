import { test, expect } from '@playwright/test';
import { createTask, createUser, uniqueSuffix } from '../support/data.js';

async function prepareUserWithTask(request, status) {
  const suffix = uniqueSuffix();
  const user = await createUser(request, {
    name: `Delete Blocked ${suffix}`,
    email: `delete.blocked.${suffix}@example.com`,
  });
  const task = await createTask(request, {
    title: `Release checklist ${suffix}`,
    status,
    assigneeId: user.id,
  });
  return { user, task };
}

// API variant of TC-09 for both active statuses: todo (main) and in-progress.
for (const status of ['todo', 'in-progress']) {
  test(`TC-09: user with a ${status} task cannot be deleted`, async ({ request }) => {
    const { user, task } = await prepareUserWithTask(request, status);

    await test.step('DELETE /api/users/:id returns 409 with conflictingTasks', async () => {
      const response = await request.delete(`/api/users/${user.id}`);

      expect(response.status()).toBe(409);

      const body = await response.json();
      expect(body.error).toBe('Cannot delete user with active tasks');
      expect(body.conflictingTasks).toContainEqual({ id: task.id, title: task.title, status });
    });

    await test.step('step 5: GET /api/users/:id returns 200, the user still exists', async () => {
      const response = await request.get(`/api/users/${user.id}`);

      expect(response.status()).toBe(200);
      expect((await response.json()).id).toBe(user.id);
    });
  });
}

test('TC-09: user whose task is done is deleted and the task loses its assignee', async ({ request }) => {
  const { user, task } = await prepareUserWithTask(request, 'todo');

  await test.step('task is switched to done through the API', async () => {
    const response = await request.put(`/api/tasks/${task.id}`, { data: { status: 'done' } });

    expect(response.status()).toBe(200);
    expect((await response.json()).status).toBe('done');
  });

  await test.step('DELETE /api/users/:id returns 204', async () => {
    const response = await request.delete(`/api/users/${user.id}`);

    expect(response.status()).toBe(204);
  });

  await test.step('GET /api/users/:id returns 404', async () => {
    const response = await request.get(`/api/users/${user.id}`);

    expect(response.status()).toBe(404);
    expect(await response.json()).toEqual({ error: 'User not found' });
  });

  await test.step('the task no longer has assigneeId', async () => {
    const response = await request.get(`/api/tasks/${task.id}`);
    expect(response.status()).toBe(200);

    const saved = await response.json();
    // Section 2.10 says the field is cleared ("brak przypisania"); absent and null both mean no assignee.
    expect([undefined, null]).toContain(saved.assigneeId);
  });
});
