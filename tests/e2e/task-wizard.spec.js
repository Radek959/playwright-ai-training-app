import { test, expect } from "../fixtures/test.js";
import { uniqueTitle } from "../fixtures/testData.js";

test.describe("Task wizard", () => {
  test("creates a high priority task and shows it on the active list", async ({ tasksPage, taskWizard, taskApi }) => {
    const title = uniqueTitle("Prepare release notes");

    await tasksPage.goto();
    await tasksPage.newTaskButton.click();
    await expect(taskWizard.dialog).toBeVisible();

    await taskWizard.fillBasicInfo({
      title,
      description: "Summarize the changes for the next release",
      priority: "High"
    });
    await expect(taskWizard.highPriorityWarning).toBeVisible();

    await taskWizard.next();
    await taskWizard.next();
    await expect(taskWizard.summary).toBeVisible();

    const created = await taskWizard.submit();
    taskApi.track(created.id);

    await expect(taskWizard.dialog).toBeHidden();
    const card = tasksPage.taskCard(title);
    await expect(card).toBeVisible();
    await expect(tasksPage.priorityBadge(card, "high")).toBeVisible();
  });

  test("requires a severity before a bug can move past the details step", async ({ tasksPage, taskWizard }) => {
    await tasksPage.goto();
    await tasksPage.newTaskButton.click();

    await taskWizard.fillBasicInfo({ type: "Bug", title: uniqueTitle("Login button unresponsive"), priority: "Medium" });
    await taskWizard.next();
    await taskWizard.next();

    await expect(taskWizard.dialog.getByText("Bugs require a severity level")).toBeVisible();
    await expect(taskWizard.summary).toBeHidden();

    await taskWizard.fillDetails({ severity: "Major" });
    await taskWizard.next();

    await expect(taskWizard.summary).toBeVisible();
    await expect(taskWizard.dialog.getByText("Severity: major")).toBeVisible();
  });
});
