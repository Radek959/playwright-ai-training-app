import type { Locator, Page } from "@playwright/test";

/** /users/:id — profile, Edit user and Delete user. */
export class UserDetailsPage {
  readonly heading: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { level: 1 });
  }

  async goto(userId: string): Promise<void> {
    await this.page.goto(`/users/${userId}`);
  }

  deleteButton(userName: string): Locator {
    return this.page.getByRole("button", { name: `Delete user: ${userName}` });
  }

  deleteDialog(userName: string): Locator {
    return this.page.getByRole("dialog", { name: `Delete ${userName}?` });
  }

  confirmDeleteButton(userName: string): Locator {
    return this.deleteDialog(userName).getByRole("button", { name: "Delete user", exact: true });
  }
}
