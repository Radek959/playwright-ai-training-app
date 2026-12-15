import { expect } from "@playwright/test";
import { uniqueSuffix } from "./testData.js";

/** Same idea as TaskApi: users created through the API are deleted after the test. */
export class UserApi {
  createdIds = new Set();

  constructor(request) {
    this.request = request;
  }

  async create(overrides = {}) {
    const suffix = uniqueSuffix();
    const response = await this.request.post("/api/users", {
      data: { name: `Test User ${suffix}`, email: `test.user.${suffix}@example.com`, ...overrides }
    });
    expect(response.status(), await response.text()).toBe(201);
    const user = await response.json();
    this.track(user.id);
    return user;
  }

  track(id) {
    this.createdIds.add(id);
  }

  async cleanup() {
    for (const id of this.createdIds) {
      const response = await this.request.delete(`/api/users/${id}`);
      expect([204, 404], `DELETE /api/users/${id}`).toContain(response.status());
    }
    this.createdIds.clear();
  }
}
