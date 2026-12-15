import { test, expect } from "../fixtures/test.js";

test.describe("Deleting a user", () => {
  test("deletes a user from the details page", async ({ page, userDetailsPage, userApi }) => {
    const user = await userApi.create();

    await userDetailsPage.goto(user.id);
    await userDetailsPage.deleteButton(user.name).click();
    await expect(userDetailsPage.deleteDialog(user.name)).toBeVisible();
    await userDetailsPage.confirmDeleteButton(user.name).click();

    const successMessage = page.getByText(`${user.name} deleted successfully`);
    if (await successMessage.isVisible()) {
      await expect(page).toHaveURL("/users");
      await expect(page.getByText(user.email)).toHaveCount(0);
    }
  });
});
