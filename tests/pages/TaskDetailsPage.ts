import type { Locator, Page } from "@playwright/test";

/** /tasks/:id — task properties, the Edit task modal, Approval and Comments. */
export class TaskDetailsPage {
  readonly heading: Locator;

  readonly editButton: Locator;
  readonly editDialog: Locator;
  readonly editPrioritySelect: Locator;
  readonly editSaveButton: Locator;

  /** The badge has no accessible name of its own and role="status" is shared with other live regions. */
  readonly approvalStatus: Locator;
  readonly approvalCommentInput: Locator;
  readonly approveButton: Locator;
  readonly rejectButton: Locator;

  readonly commentAuthorSelect: Locator;
  readonly commentInput: Locator;
  readonly addCommentButton: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { level: 1 });

    this.editButton = page.getByRole("button", { name: "Edit task" });
    this.editDialog = page.getByRole("dialog", { name: "Edit task" });
    this.editPrioritySelect = this.editDialog.getByLabel("Priority");
    this.editSaveButton = this.editDialog.getByRole("button", { name: "Save" });

    this.approvalStatus = page.getByTestId("approval-status-badge");
    this.approvalCommentInput = page.getByLabel("Comment (optional)");
    this.approveButton = page.getByRole("button", { name: "Approve", exact: true });
    this.rejectButton = page.getByRole("button", { name: "Reject", exact: true });

    this.commentAuthorSelect = page.getByLabel("Author");
    this.commentInput = page.getByLabel("Comment", { exact: true });
    this.addCommentButton = page.getByRole("button", { name: "Add comment" });
  }

  async goto(taskId: string): Promise<void> {
    await this.page.goto(`/tasks/${taskId}`);
  }

  /**
   * The value shown next to a label in the details lists ("Priority" → "high").
   * The <dt>/<dd> pair has no accessible relationship, so the value is the
   * element that follows the label.
   */
  field(label: string): Locator {
    return this.page.getByRole("term").filter({ hasText: new RegExp(`^${label}$`) }).locator("xpath=following-sibling::dd[1]");
  }

  /** A comment in the Comments list, identified by its text. */
  comment(content: string): Locator {
    return this.page.getByRole("listitem").filter({ hasText: content });
  }

  async addComment(author: string, content: string): Promise<void> {
    await this.commentAuthorSelect.selectOption({ label: author });
    await this.commentInput.fill(content);
    await this.addCommentButton.click();
  }
}
