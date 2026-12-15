/** /users/:id — profile, Edit user and Delete user. */
export class UserDetailsPage {
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole("heading", { level: 1 });
  }

  async goto(userId) {
    await this.page.goto(`/users/${userId}`);
  }

  deleteButton(userName) {
    return this.page.getByRole("button", { name: `Delete user: ${userName}` });
  }

  deleteDialog(userName) {
    return this.page.getByRole("dialog", { name: `Delete ${userName}?` });
  }

  confirmDeleteButton(userName) {
    return this.deleteDialog(userName).getByRole("button", { name: "Delete user", exact: true });
  }
}
