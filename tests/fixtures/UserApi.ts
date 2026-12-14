import { expect, type APIRequestContext } from "@playwright/test";
import { uniqueSuffix } from "./testData";
import type { User, UserCreateInput } from "./types";

/** Same idea as TaskApi: users created through the API are deleted after the test. */
export class UserApi {
  private readonly createdIds = new Set<string>();

  constructor(private readonly request: APIRequestContext) {}

  async create(overrides: UserCreateInput = {}): Promise<User> {
    const suffix = uniqueSuffix();
    const response = await this.request.post("/api/users", {
      data: { name: `Test User ${suffix}`, email: `test.user.${suffix}@example.com`, ...overrides }
    });
    expect(response.status(), await response.text()).toBe(201);
    const user = (await response.json()) as User;
    this.track(user.id);
    return user;
  }

  track(id: string): void {
    this.createdIds.add(id);
  }

  async cleanup(): Promise<void> {
    for (const id of this.createdIds) {
      const response = await this.request.delete(`/api/users/${id}`);
      expect([204, 404], `DELETE /api/users/${id}`).toContain(response.status());
    }
    this.createdIds.clear();
  }
}
