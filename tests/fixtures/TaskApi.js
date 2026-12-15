import { expect } from "@playwright/test";
import { uniqueTitle } from "./testData.js";

/**
 * Creates test data through the REST API (much faster and more reliable than
 * clicking through the UI) and remembers every task it is told about, so the
 * fixture can delete them after the test.
 */
export class TaskApi {
  createdIds = new Set();

  constructor(request) {
    this.request = request;
  }

  async create(overrides = {}) {
    const response = await this.request.post("/api/tasks", {
      data: { title: uniqueTitle("API task"), ...overrides }
    });
    expect(response.status(), await response.text()).toBe(201);
    const task = await response.json();
    this.track(task.id);
    return task;
  }

  /** Registers a task created some other way (e.g. through the UI) for cleanup. */
  track(id) {
    this.createdIds.add(id);
  }

  async cleanup() {
    for (const id of this.createdIds) {
      const response = await this.request.delete(`/api/tasks/${id}`);
      // 404 is fine: the test itself may already have deleted the task.
      expect([204, 404], `DELETE /api/tasks/${id}`).toContain(response.status());
    }
    this.createdIds.clear();
  }
}
