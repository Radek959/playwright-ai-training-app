import { test, expect } from "../fixtures/test.js";
import { uniqueSuffix } from "../fixtures/testData.js";

test.describe("Add user form", () => {
  test("creates a user with an avatar and shows them on the list", async ({ usersPage, userApi }) => {
    const suffix = uniqueSuffix();
    const name = `Grace Hopper ${suffix}`;
    const email = `grace.${suffix}@example.com`;
    const avatar = "http://localhost:3001/images/avatar-2.jpg";

    await usersPage.goto();
    const created = await usersPage.addUser({ name, email, role: "Editor", avatar });
    userApi.track(created.id);

    const row = usersPage.userRow(email);
    await expect(row).toBeVisible();
    await expect(row).toContainText(name);
    await expect(row).toContainText("editor");
    await expect(row.getByRole("img", { name })).toHaveAttribute("src", avatar);
    await expect(usersPage.nameInput).toHaveValue("");
  });

  test("rejects an invalid avatar URL with a validation message", async ({ page, usersPage }) => {
    const suffix = uniqueSuffix();
    const email = `invalid.avatar.${suffix}@example.com`;

    await usersPage.goto();
    await usersPage.fillForm({ name: `Invalid Avatar ${suffix}`, email, avatar: "not-a-valid-url" });
    await usersPage.addUserButton.click();

    await expect(usersPage.avatarInput).toHaveJSProperty("validationMessage", "Please enter a URL.");
    await expect(usersPage.avatarInput).toHaveValue("not-a-valid-url");
    await expect(page.getByText(email)).toHaveCount(0);
  });
});
