import { test, expect } from "../fixtures/test.js";

test.describe("PUT /api/tasks/:id", () => {
  test("updates task status and persists it", async ({ request, taskApi }) => {
    const task = await taskApi.create({ status: "todo" });

    const response = await request.put(`/api/tasks/${task.id}`, { data: { status: "in-progress" } });

    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ id: task.id, status: "in-progress", title: task.title });

    const stored = await request.get(`/api/tasks/${task.id}`);
    expect(await stored.json()).toMatchObject({ status: "in-progress" });
  });
});
