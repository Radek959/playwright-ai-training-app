import { expect } from "@playwright/test";

/**
 * The /tasks view: the header (New Task + search widget), the view tabs, the
 * Active list with Quick Add, and the Archive tab.
 *
 * Page Objects expose locators and user actions only — assertions belong in
 * the tests, so a reader sees what a test verifies without opening this file.
 */
export class TasksPage {
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole("heading", { name: "Tasks", level: 1 });
    this.newTaskButton = page.getByRole("button", { name: "New Task" });
    /** The tab panel that is currently shown (the others are `hidden`). */
    this.visiblePanel = page.getByRole("tabpanel");

    this.quickAddToggle = page.getByRole("button", { name: "Quick Add" });
    this.quickAddTitle = page.getByLabel("Title", { exact: true });
    this.quickAddDescription = page.getByLabel("Description", { exact: true });
    this.quickAddStatus = page.getByLabel("Status", { exact: true });
    this.quickAddPriority = page.getByLabel("Priority", { exact: true });
    /** yyyy-mm-dd */
    this.quickAddDueDate = page.getByLabel("Due date", { exact: true });
    this.quickAddAssignee = page.getByLabel("Assignee", { exact: true });
    this.quickAddSubmit = page.getByRole("button", { name: "Add task" });

    this.searchInput = page.getByRole("combobox", { name: "Search tasks" });
    this.searchResults = page.getByRole("listbox", { name: "Search tasks" });
    this.clearSearchButton = page.getByRole("button", { name: "Clear search" });

    this.archiveEmptyState = page.getByText("Archive is Empty");
  }

  async goto() {
    await this.page.goto("/tasks");
  }

  tab(name) {
    return this.page.getByRole("tab", { name, exact: true });
  }

  async openTab(name) {
    await this.tab(name).click();
  }

  /** A task card (Active / Archive tabs) identified by its exact title. */
  taskCard(title) {
    return this.visiblePanel
      .getByRole("article")
      .filter({ has: this.page.getByRole("heading", { name: title, exact: true }) });
  }

  /** The "P: <priority>" badge shown on a task card. */
  priorityBadge(card, priority) {
    return card.getByText(`P: ${priority}`, { exact: true });
  }

  async openQuickAdd() {
    await this.quickAddToggle.click();
  }

  /**
   * Fills and submits the Quick Add form and returns the task the API created,
   * so the test can register it for cleanup with `taskApi.track(task.id)`.
   */
  async quickAdd(input) {
    await this.quickAddTitle.fill(input.title);
    if (input.description !== undefined) await this.quickAddDescription.fill(input.description);
    if (input.status) await this.quickAddStatus.selectOption({ label: input.status });
    if (input.priority) await this.quickAddPriority.selectOption({ label: input.priority });
    if (input.dueDate) await this.quickAddDueDate.fill(input.dueDate);
    if (input.assignee) await this.quickAddAssignee.selectOption({ label: input.assignee });
    const createResponse = this.page.waitForResponse(
      (response) => response.url().endsWith("/api/tasks") && response.request().method() === "POST"
    );
    await this.quickAddSubmit.click();
    const response = await createResponse;
    expect(response.status(), "POST /api/tasks from Quick Add").toBe(201);
    return await response.json();
  }

  async search(query) {
    await this.searchInput.fill(query);
  }

  /**
   * A search result. Its accessible name is "<title>, status <s>, priority <p>",
   * so it is matched by the title followed by the comma.
   */
  searchResult(title) {
    return this.searchResults.getByRole("option", { name: `${title}, status` });
  }
}
