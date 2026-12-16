/**
 * The three-step "New Task" wizard: 1. Basic information → 2. Assignment and details → 3. Summary.
 *
 * Locators and actions only. Assertions (including response status checks) stay in the tests,
 * and so does network listening.
 */
export class TaskWizard {
  constructor(page) {
    this.page = page;
    // The dialog's accessible name changes per step ("Create task — step 2 of 3: …").
    this.dialog = page.getByRole('dialog', { name: /^Create task/ });

    // Step 1
    this.typeSelect = this.dialog.getByLabel('Task type');
    this.titleInput = this.dialog.getByLabel('Task title');
    this.descriptionInput = this.dialog.getByLabel('Description');
    this.prioritySelect = this.dialog.getByLabel('Priority');
    this.highPriorityWarning = this.dialog.getByTestId('high-priority-warning');

    // Step 2
    this.assigneeSelect = this.dialog.getByLabel('Assign to');
    this.hoursInput = this.dialog.getByLabel('Estimated time (hours)');
    /** yyyy-mm-dd */
    this.dueDateInput = this.dialog.getByLabel('Due date');
    this.severitySelect = this.dialog.getByLabel('Severity');
    this.tagsInput = this.dialog.getByLabel('Tags (comma separated)');

    // Step 3
    this.summary = this.dialog.getByTestId('wizard-summary');

    this.validationMessage = this.dialog.getByRole('alert');
    this.step1Heading = this.dialog.getByRole('heading', { name: 'Step 1: Basic information' });
    this.step2Heading = this.dialog.getByRole('heading', { name: 'Step 2: Assignment and details' });
    this.step3Heading = this.dialog.getByRole('heading', { name: 'Step 3: Summary' });

    this.backButton = this.dialog.getByRole('button', { name: '← Back' });
    this.cancelButton = this.dialog.getByRole('button', { name: 'Cancel' });
    this.nextButton = this.dialog.getByRole('button', { name: 'Next →' });
    this.createButton = this.dialog.getByRole('button', { name: 'Create task', exact: true });
  }

  /** Fills only the given step 1 fields. `type` and `priority` are option values or labels. */
  async fillBasicInfo({ type, title, description, priority } = {}) {
    if (type !== undefined) await this.typeSelect.selectOption(type);
    if (title !== undefined) await this.titleInput.fill(title);
    if (description !== undefined) await this.descriptionInput.fill(description);
    if (priority !== undefined) await this.prioritySelect.selectOption(priority);
  }

  /** Fills only the given step 2 fields. `assignee` and `severity` are option values or labels. */
  async fillDetails({ assignee, estimatedHours, dueDate, severity, tags } = {}) {
    if (assignee !== undefined) await this.assigneeSelect.selectOption(assignee);
    if (estimatedHours !== undefined) await this.hoursInput.fill(estimatedHours);
    if (dueDate !== undefined) await this.dueDateInput.fill(dueDate);
    if (severity !== undefined) await this.severitySelect.selectOption(severity);
    if (tags !== undefined) await this.tagsInput.fill(tags);
  }

  async next() {
    await this.nextButton.click();
  }

  async back() {
    await this.backButton.click();
  }

  async create() {
    await this.createButton.click();
  }
}
