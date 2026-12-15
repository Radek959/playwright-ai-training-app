import { test, expect } from "../fixtures/test.js";
import { uniqueTitle } from "../fixtures/testData.js";

test.describe("Editing a task", () => {
  test("changes task priority in the edit modal", async ({ page, taskDetailsPage, taskApi }) => {
    const task = await taskApi.create({
      title: uniqueTitle("Payment retries fail silently"),
      description: "Customers are charged twice - needs high attention before release",
      priority: "low"
    });

    await taskDetailsPage.goto(task.id);
    await taskDetailsPage.editButton.click();
    await taskDetailsPage.editPrioritySelect.selectOption("high");
    await taskDetailsPage.editSaveButton.click();

    await page.waitForTimeout(1000);
    await expect(page.getByText("high").first()).toBeVisible();
  });
});
