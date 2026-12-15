import { test, expect } from "../fixtures/test.js";

test.describe("Editing a task", () => {
  test("changes task priority in the edit modal", async ({ taskDetailsPage, taskApi }) => {
    const task = await taskApi.create({ priority: "low" });

    await taskDetailsPage.goto(task.id);
    await expect(taskDetailsPage.field("Priority")).toHaveText("low");

    await taskDetailsPage.editButton.click();
    await taskDetailsPage.editPrioritySelect.selectOption({ label: "High" });
    await taskDetailsPage.editSaveButton.click();

    await expect(taskDetailsPage.editDialog).toBeHidden();
    await expect(taskDetailsPage.field("Priority")).toHaveText("high");
  });
});
