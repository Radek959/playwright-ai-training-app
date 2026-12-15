import { test, expect } from "../fixtures/test.js";
import { uniqueTitle } from "../fixtures/testData.js";

test.describe("Quick Add", () => {
  test("adds a task and shows it on the active list", async ({ tasksPage, taskApi }) => {
    const title = uniqueTitle("Book a meeting room");

    await tasksPage.goto();
    await tasksPage.openQuickAdd();
    const created = await tasksPage.quickAdd({ title, description: "Room for the sprint review", priority: "Low" });
    taskApi.track(created.id);

    const card = tasksPage.taskCard(title);
    await expect(card).toBeVisible();
    await expect(card.getByText("Room for the sprint review")).toBeVisible();
    await expect(tasksPage.priorityBadge(card, "low")).toBeVisible();
    await expect(tasksPage.quickAddTitle).toHaveValue("");
  });
});
