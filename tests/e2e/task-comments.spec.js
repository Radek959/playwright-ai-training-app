import { test, expect } from "../fixtures/test.js";
import { uniqueTitle } from "../fixtures/testData.js";

test.describe("Task comments", () => {
  test("adds a comment and shows it with the author's name", async ({ taskDetailsPage, taskApi }) => {
    const task = await taskApi.create();
    const content = uniqueTitle("Reproduced on staging, logs attached");

    await taskDetailsPage.goto(task.id);
    await taskDetailsPage.addComment("Alice Johnson", content);

    const comment = taskDetailsPage.comment(content);
    await expect(comment).toBeVisible();
    await expect(comment).toContainText("Alice Johnson");
    await expect(taskDetailsPage.commentInput).toHaveValue("");
  });
});
