import { test as base } from "@playwright/test";
import { TasksPage } from "../pages/TasksPage.js";
import { TaskWizard } from "../pages/TaskWizard.js";
import { TaskDetailsPage } from "../pages/TaskDetailsPage.js";
import { UserDetailsPage } from "../pages/UserDetailsPage.js";
import { TaskApi } from "./TaskApi.js";
import { UserApi } from "./UserApi.js";

export const test = base.extend({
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

  taskApi: async ({ request }, use) => {
    const taskApi = new TaskApi(request);
    await use(taskApi);
    await taskApi.cleanup();
  },

  userApi: async ({ request }, use) => {
    const userApi = new UserApi(request);
    await use(userApi);
    await userApi.cleanup();
  }
});

export { expect } from "@playwright/test";
