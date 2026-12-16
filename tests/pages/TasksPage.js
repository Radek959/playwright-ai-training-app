/**
 * The /tasks screen: the New Task button, the Quick Add form and the task cards of the Active list.
 *
 * Locators and actions only. Assertions (including response status checks) stay in the tests,
 * and so does network listening.
 */
export class TasksPage {
  constructor(page) {
    this.page = page;

    this.newTaskButton = page.getByRole('button', { name: 'New Task' });

    this.quickAddToggle = page.getByRole('button', { name: 'Quick Add' });
    this.quickAddHideButton = page.getByRole('button', { name: 'Hide Add' });
    this.quickAddTitle = page.getByLabel('Title', { exact: true });
    this.quickAddDescription = page.getByLabel('Description', { exact: true });
    this.quickAddStatus = page.getByLabel('Status', { exact: true });
    this.quickAddPriority = page.getByLabel('Priority', { exact: true });
    /** yyyy-mm-dd */
    this.quickAddDueDate = page.getByLabel('Due date', { exact: true });
    this.quickAddAssignee = page.getByLabel('Assignee', { exact: true });
    this.quickAddSubmit = page.getByRole('button', { name: 'Add task' });

    this.nextPageButton = page.getByRole('button', { name: 'Next page' });
  }

  /** Opens `/tasks` with the given URL filters, e.g. `{ priority: 'low' }`. */
  async goto(filters = {}) {
    await this.page.goto(`/tasks?${new URLSearchParams(filters)}`);
  }

  async openWizard() {
    await this.newTaskButton.click();
  }

  async openQuickAdd() {
    await this.quickAddToggle.click();
  }

  /**
   * Fills only the given Quick Add fields. `status`, `priority` and `assignee` are option labels
   * (e.g. 'To Do', 'Low').
   */
  async fillQuickAdd({ title, description, status, priority, dueDate, assignee } = {}) {
    if (title !== undefined) await this.quickAddTitle.fill(title);
    if (description !== undefined) await this.quickAddDescription.fill(description);
    if (status !== undefined) await this.quickAddStatus.selectOption({ label: status });
    if (priority !== undefined) await this.quickAddPriority.selectOption({ label: priority });
    if (dueDate !== undefined) await this.quickAddDueDate.fill(dueDate);
    if (assignee !== undefined) await this.quickAddAssignee.selectOption({ label: assignee });
  }

  async submitQuickAdd() {
    await this.quickAddSubmit.click();
  }

  /** A task card (article) whose heading is exactly this title. */
  taskCard(title) {
    return this.page.getByRole('article').filter({
      has: this.page.getByRole('heading', { name: title, exact: true }),
    });
  }

  /**
   * Opens the Active list with the given URL filters and walks the pages until a card with exactly
   * this title is on the current page, at most 20 pages. Returns the card locator; assertions on it
   * stay in the test.
   */
  async findTaskCard(title, filters = {}) {
    await this.goto(filters);

    const card = this.taskCard(title);
    for (let pageNumber = 1; pageNumber <= 20; pageNumber++) {
      // The page indicator is rendered only after GET /api/tasks succeeded, so the page's cards are complete.
      await this.page.getByText(new RegExp(`^Page ${pageNumber} of \\d+ \\(\\d+ tasks\\)$`)).waitFor();
      if ((await card.count()) > 0 || !(await this.nextPageButton.isEnabled())) break;
      await this.nextPageButton.click();
    }
    return card;
  }
}
