import { test as base } from "@playwright/test";
import { TasksPage } from "../pages/TasksPage";
import { TaskWizard } from "../pages/TaskWizard";
import { TaskDetailsPage } from "../pages/TaskDetailsPage";
import { UserDetailsPage } from "../pages/UserDetailsPage";
import { UsersPage } from "../pages/UsersPage";
import { TaskApi } from "./TaskApi";
import { UserApi } from "./UserApi";

type Fixtures = {
  tasksPage: TasksPage;
  taskWizard: TaskWizard;
  taskDetailsPage: TaskDetailsPage;
  userDetailsPage: UserDetailsPage;
  usersPage: UsersPage;
  taskApi: TaskApi;
  userApi: UserApi;
  /** Uncaught errors thrown in the browser; any of them fails the test (auto fixture). */
  pageErrors: Error[];
};

export const test = base.extend<Fixtures>({
  tasksPage: async ({ page }, use) => {
    await use(new TasksPage(page));
  },

  taskWizard: async ({ page }, use) => {
    await use(new TaskWizard(page));
  },

  taskDetailsPage: async ({ page }, use) => {
    await use(new TaskDetailsPage(page));
  },

  userDetailsPage: async ({ page }, use) => {
    await use(new UserDetailsPage(page));
  },

  usersPage: async ({ page }, use) => {
    await use(new UsersPage(page));
  },

  taskApi: async ({ request }, use) => {
    const taskApi = new TaskApi(request);
    await use(taskApi);
    await taskApi.cleanup();
  },

  userApi: async ({ request }, use) => {
    const userApi = new UserApi(request);
    await use(userApi);
    await userApi.cleanup();
  },

  // A runtime error in the page (an exception React does not catch, e.g. one
  // thrown from an event handler) can leave the UI looking fine while the
  // application is broken. Fail the test with a readable message instead.
  pageErrors: [
    async ({ page }, use) => {
      const errors: Error[] = [];
      page.on("pageerror", (error) => errors.push(error));
      await use(errors);
      if (errors.length > 0) {
        const details = errors.map((error, i) => `  ${i + 1}. ${error.stack ?? `${error.name}: ${error.message}`}`).join("\n");
        throw new Error(`Uncaught error in the browser (${errors.length}):\n${details}`);
      }
    },
    { auto: true }
  ]
});

export { expect } from "@playwright/test";
