import { test, expect } from "../fixtures/test.js";
import { uniqueTitle } from "../fixtures/testData.js";

test.describe("Task search", () => {
  test("finds a task by title and opens its details", async ({ page, tasksPage, taskDetailsPage, taskApi }) => {
    const task = await taskApi.create({ title: uniqueTitle("Export invoices to CSV") });

    await tasksPage.goto();
    await tasksPage.search(task.title);
    await tasksPage.searchResult(task.title).click();

    await expect(page).toHaveURL(`/tasks/${task.id}`);
    await expect(taskDetailsPage.heading).toHaveText(task.title);
  });
});
