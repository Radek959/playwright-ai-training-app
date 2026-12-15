import { test, expect } from "../fixtures/test.js";

test.describe("PUT /api/tasks/:id", () => {
  test("updates task status", async ({ request, taskApi }) => {
    const task = await taskApi.create({ status: "todo" });

    const response = await request.put(`/api/tasks/${task.id}`, {
      data: { status: "in-progress" }
    });

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.id).toBe(task.id);
  });
});
