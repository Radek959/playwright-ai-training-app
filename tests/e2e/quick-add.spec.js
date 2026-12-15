import { test, expect } from "../fixtures/test.js";
import { uniqueTitle } from "../fixtures/testData.js";

test.describe("Quick Add", () => {
  test("adds a task with quick add", async ({ tasksPage, taskApi }) => {
    const title = uniqueTitle("Book a meeting room");

    await tasksPage.goto();
    await tasksPage.openQuickAdd();
    const created = await tasksPage.quickAdd({
      title,
      description: "Room for the sprint review",
      priority: "Low"
    });
    taskApi.track(created.id);

    const tasks = tasksPage.visiblePanel.getByRole("article");
    await expect(tasks.first()).toBeVisible();
    expect(await tasks.count()).toBeGreaterThan(0);
  });
});
