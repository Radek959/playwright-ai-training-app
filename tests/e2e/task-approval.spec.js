import { test, expect } from "../fixtures/test.js";

test.describe("Task approval", () => {
  test("approves a pending task and shows the decision", async ({ taskDetailsPage, taskApi }) => {
    const task = await taskApi.create({ requiresApproval: true, approver: "manager-a" });

    await taskDetailsPage.goto(task.id);
    await expect(taskDetailsPage.approvalStatus).toHaveText("Pending approval");

    await taskDetailsPage.approvalCommentInput.fill("Scope agreed with the team");
    await taskDetailsPage.approveButton.click();

    await expect(taskDetailsPage.approvalStatus).toHaveText("Approved");
    await expect(taskDetailsPage.field("Comment")).toHaveText("Scope agreed with the team");
    await expect(taskDetailsPage.approveButton).toBeHidden();
  });
});
