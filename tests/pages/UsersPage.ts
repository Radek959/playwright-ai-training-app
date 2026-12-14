import { expect, type Locator, type Page } from "@playwright/test";
import type { User } from "../fixtures/types";

export type NewUserInput = {
  name: string;
  email: string;
  role?: "Admin" | "Editor" | "Viewer";
  avatar?: string;
};

/** /users — the "Add user" form and the users table. */
export class UsersPage {
  readonly heading: Locator;

  readonly nameInput: Locator;
  readonly emailInput: Locator;
  readonly roleSelect: Locator;
  readonly avatarInput: Locator;
  readonly addUserButton: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { name: "Users", level: 1 });

    // Each <label> wraps its control, so the accessible name also contains the
    // control's current value ("Role Viewer") — match by the label text only.
    this.nameInput = page.getByLabel("Name");
    this.emailInput = page.getByLabel("Email");
    this.roleSelect = page.getByLabel("Role");
    this.avatarInput = page.getByLabel("Avatar URL");
    this.addUserButton = page.getByRole("button", { name: "Add user" });
  }

  async goto(): Promise<void> {
    await this.page.goto("/users");
  }

  /** The users table row (desktop layout) identified by the user's e-mail. */
  userRow(email: string): Locator {
    return this.page.getByRole("row").filter({ hasText: email });
  }

  async fillForm(input: NewUserInput): Promise<void> {
    await this.nameInput.fill(input.name);
    await this.emailInput.fill(input.email);
    if (input.role) await this.roleSelect.selectOption({ label: input.role });
    if (input.avatar !== undefined) await this.avatarInput.fill(input.avatar);
  }

  /**
   * Fills and submits the form and returns the user the API created, so the
   * test can register it for cleanup with `userApi.track(user.id)`.
   */
  async addUser(input: NewUserInput): Promise<User> {
    await this.fillForm(input);
    const createResponse = this.page.waitForResponse(
      (response) => response.url().endsWith("/api/users") && response.request().method() === "POST"
    );
    await this.addUserButton.click();
    const response = await createResponse;
    expect(response.status(), "POST /api/users from the Add user form").toBe(201);
    return (await response.json()) as User;
  }
}
