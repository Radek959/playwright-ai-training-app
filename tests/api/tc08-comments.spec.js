import { test, expect } from '@playwright/test';
import { createTask, createUser, uniqueSuffix } from '../support/data.js';

async function prepareAuthorAndTask(request) {
  const suffix = uniqueSuffix();
  const author = await createUser(request, {
    name: `Comment Author ${suffix}`,
    email: `comment.author.${suffix}@example.com`,
  });
  const task = await createTask(request, { title: `Comments test ${suffix}` });
  return { author, task };
}

// Invalid content variants of TC-08: the API answers 400 on the `content` field
// and no comment is created.
const invalidContents = [
  { name: 'comment with 1001 characters is rejected', content: 'x'.repeat(1001) },
  { name: 'comment with only spaces is rejected', content: '     ' },
];

for (const c of invalidContents) {
  test(`TC-08: ${c.name}`, async ({ request }) => {
    const { author, task } = await prepareAuthorAndTask(request);

    await test.step('POST /api/tasks/:id/comments returns 400 with an error on content', async () => {
      const response = await request.post(`/api/tasks/${task.id}/comments`, {
        data: { authorId: author.id, content: c.content },
      });

      expect(response.status()).toBe(400);

      const body = await response.json();
      expect(body.details).toContainEqual(expect.objectContaining({ field: 'content' }));
    });

    await test.step('GET /api/tasks/:id/comments shows no comment', async () => {
      const response = await request.get(`/api/tasks/${task.id}/comments`);
      expect(response.status()).toBe(200);
      expect(await response.json()).toEqual([]);
    });
  });
}

test('TC-08: valid comment is saved with authorName snapshot', async ({ request }) => {
  const { author, task } = await prepareAuthorAndTask(request);
  const content = 'Waiting for the API contract';
  let created;

  await test.step('POST /api/tasks/:id/comments returns 201 with the saved comment', async () => {
    const response = await request.post(`/api/tasks/${task.id}/comments`, {
      data: { authorId: author.id, content },
    });

    expect(response.status()).toBe(201);

    created = await response.json();
    expect(created.id).toBeTruthy();
    expect(created.taskId).toBe(task.id);
    expect(created.content).toBe(content);
    expect(created.authorId).toBe(author.id);
    expect(created.authorName).toBe(author.name);
    expect(Number.isNaN(Date.parse(created.createdAt))).toBe(false);
  });

  await test.step('step 4: GET /api/tasks/:id/comments returns exactly this comment', async () => {
    const response = await request.get(`/api/tasks/${task.id}/comments`);
    expect(response.status()).toBe(200);

    const comments = await response.json();
    expect(comments).toHaveLength(1);
    expect(comments[0]).toMatchObject({
      id: created.id,
      content,
      authorId: author.id,
      authorName: author.name,
      createdAt: created.createdAt,
    });
  });

  await test.step('authorName stays the same after the author is renamed', async () => {
    const rename = await request.put(`/api/users/${author.id}`, {
      data: { name: `Renamed Author ${uniqueSuffix()}` },
    });
    expect(rename.status()).toBe(200);

    const response = await request.get(`/api/tasks/${task.id}/comments`);
    expect(response.status()).toBe(200);

    const comments = await response.json();
    expect(comments).toHaveLength(1);
    expect(comments[0].authorName).toBe(author.name);
  });
});
