/** /tasks/:id — task properties, the Edit task modal, Approval and Comments. */
export class TaskDetailsPage {
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole("heading", { level: 1 });

    this.editButton = page.getByRole("button", { name: "Edit task" });
    this.editDialog = page.getByRole("dialog", { name: "Edit task" });
    this.editPrioritySelect = this.editDialog.getByLabel("Priority");
    this.editSaveButton = this.editDialog.getByRole("button", { name: "Save" });

    /** The badge has no accessible name of its own and role="status" is shared with other live regions. */
    this.approvalStatus = page.getByTestId("approval-status-badge");
    this.approvalCommentInput = page.getByLabel("Comment (optional)");
    this.approveButton = page.getByRole("button", { name: "Approve", exact: true });
    this.rejectButton = page.getByRole("button", { name: "Reject", exact: true });

    this.commentAuthorSelect = page.getByLabel("Author");
    this.commentInput = page.getByLabel("Comment", { exact: true });
    this.addCommentButton = page.getByRole("button", { name: "Add comment" });
  }

  async goto(taskId) {
    await this.page.goto(`/tasks/${taskId}`);
  }

  /**
   * The value shown next to a label in the details lists ("Priority" → "high").
   * The <dt>/<dd> pair has no accessible relationship, so the value is the
   * element that follows the label.
   */
  field(label) {
    return this.page.getByRole("term").filter({ hasText: new RegExp(`^${label}$`) }).locator("xpath=following-sibling::dd[1]");
  }

  /** A comment in the Comments list, identified by its text. */
  comment(content) {
    return this.page.getByRole("listitem").filter({ hasText: content });
  }

  async addComment(author, content) {
    await this.commentAuthorSelect.selectOption({ label: author });
    await this.commentInput.fill(content);
    await this.addCommentButton.click();
  }
}
