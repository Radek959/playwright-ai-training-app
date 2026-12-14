import { expect, type Locator, type Page } from "@playwright/test";
import type { Task } from "../fixtures/types";

type TaskTypeLabel = "Feature" | "Bug" | "Research";
type PriorityLabel = "Low" | "Medium" | "High";

export type WizardBasicInfo = {
  title: string;
  priority: PriorityLabel;
  type?: TaskTypeLabel;
  description?: string;
};

export type WizardDetails = {
  assignee?: string;
  estimatedHours?: string;
  /** yyyy-mm-dd */
  dueDate?: string;
  severity?: "Critical" | "Major" | "Minor";
  tags?: string;
};

/**
 * The three-step "New Task" wizard (docs, section 7.1):
 * 1. Basic information → 2. Assignment and details → 3. Summary.
 */
export class TaskWizard {
  readonly dialog: Locator;

  readonly typeSelect: Locator;
  readonly titleInput: Locator;
  readonly descriptionInput: Locator;
  readonly prioritySelect: Locator;
  readonly highPriorityWarning: Locator;

  readonly assigneeSelect: Locator;
  readonly estimatedHoursInput: Locator;
  readonly dueDateInput: Locator;
  readonly severitySelect: Locator;
  readonly tagsInput: Locator;

  readonly summary: Locator;

  readonly backButton: Locator;
  readonly cancelButton: Locator;
  readonly nextButton: Locator;
  readonly submitButton: Locator;

  constructor(private readonly page: Page) {
    // The dialog's accessible name changes per step ("Create task — step 2 of 3: …").
    this.dialog = page.getByRole("dialog", { name: /^Create task/ });

    this.typeSelect = this.dialog.getByLabel("Task type");
    this.titleInput = this.dialog.getByLabel("Task title");
    this.descriptionInput = this.dialog.getByLabel("Description");
    this.prioritySelect = this.dialog.getByLabel("Priority");
    this.highPriorityWarning = this.dialog.getByText("High priority tasks should be completed within 24h");

    this.assigneeSelect = this.dialog.getByLabel("Assign to");
    this.estimatedHoursInput = this.dialog.getByLabel("Estimated time (hours)");
    this.dueDateInput = this.dialog.getByLabel("Due date");
    this.severitySelect = this.dialog.getByLabel("Severity");
    this.tagsInput = this.dialog.getByLabel("Tags (comma separated)");

    this.summary = this.dialog.getByRole("heading", { name: "Step 3: Summary" });

    this.backButton = this.dialog.getByRole("button", { name: "← Back" });
    this.cancelButton = this.dialog.getByRole("button", { name: "Cancel" });
    this.nextButton = this.dialog.getByRole("button", { name: "Next →" });
    this.submitButton = this.dialog.getByRole("button", { name: "Create task", exact: true });
  }

  async fillBasicInfo(info: WizardBasicInfo): Promise<void> {
    if (info.type) await this.typeSelect.selectOption({ label: info.type });
    await this.titleInput.fill(info.title);
    if (info.description !== undefined) await this.descriptionInput.fill(info.description);
    await this.prioritySelect.selectOption({ label: info.priority });
  }

  async fillDetails(details: WizardDetails): Promise<void> {
    if (details.assignee) await this.assigneeSelect.selectOption({ label: details.assignee });
    if (details.estimatedHours !== undefined) await this.estimatedHoursInput.fill(details.estimatedHours);
    if (details.dueDate) await this.dueDateInput.fill(details.dueDate);
    if (details.severity) await this.severitySelect.selectOption({ label: details.severity });
    if (details.tags !== undefined) await this.tagsInput.fill(details.tags);
  }

  async next(): Promise<void> {
    await this.nextButton.click();
  }

  /**
   * Submits the wizard and returns the task the API created, so the test can
   * register it for cleanup (its id is not shown anywhere in the list UI).
   */
  async submit(): Promise<Task> {
    const createResponse = this.page.waitForResponse(
      (response) => response.url().endsWith("/api/tasks") && response.request().method() === "POST"
    );
    await this.submitButton.click();
    const response = await createResponse;
    expect(response.status(), "POST /api/tasks from the wizard").toBe(201);
    return (await response.json()) as Task;
  }
}
