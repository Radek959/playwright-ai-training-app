import { test, expect } from "../fixtures/test.js";

test.describe("Task approval", () => {
  test("approves a pending task", async ({ page, taskDetailsPage, taskApi }) => {
    const task = await taskApi.create({ requiresApproval: true, approver: "manager-a" });

    await taskDetailsPage.goto(task.id);
    await expect(taskDetailsPage.approvalStatus).toHaveText("Pending approval");

    await taskDetailsPage.approvalCommentInput.fill("Scope agreed with the team");
    await taskDetailsPage.approveButton.click();

    expect(page.getByText("Approved", { exact: true }).isVisible()).toBeTruthy();
    await expect(page.getByText("Approver on record: Manager A")).toBeVisible();
  });
});
