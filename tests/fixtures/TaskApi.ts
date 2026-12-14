import { expect, type APIRequestContext } from "@playwright/test";
import { uniqueTitle } from "./testData";
import type { Task, TaskCreateInput } from "./types";

/**
 * Creates test data through the REST API (much faster and more reliable than
 * clicking through the UI) and remembers every task it is told about, so the
 * fixture can delete them after the test.
 */
export class TaskApi {
  private readonly createdIds = new Set<string>();

  constructor(private readonly request: APIRequestContext) {}

  async create(overrides: Partial<TaskCreateInput> = {}): Promise<Task> {
    const response = await this.request.post("/api/tasks", {
      data: { title: uniqueTitle("API task"), ...overrides }
    });
    expect(response.status(), await response.text()).toBe(201);
    const task = (await response.json()) as Task;
    this.track(task.id);
    return task;
  }

  /** Registers a task created some other way (e.g. through the UI) for cleanup. */
  track(id: string): void {
    this.createdIds.add(id);
  }

  async cleanup(): Promise<void> {
    for (const id of this.createdIds) {
      const response = await this.request.delete(`/api/tasks/${id}`);
      // 404 is fine: the test itself may already have deleted the task.
      expect([204, 404], `DELETE /api/tasks/${id}`).toContain(response.status());
    }
    this.createdIds.clear();
  }
}
