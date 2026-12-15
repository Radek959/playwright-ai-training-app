import { test as base } from "@playwright/test";
import { TasksPage } from "../pages/TasksPage.js";
import { TaskWizard } from "../pages/TaskWizard.js";
import { TaskApi } from "./TaskApi.js";

export const test = base.extend({
  tasksPage: async ({ page }, use) => {
    await use(new TasksPage(page));
  },

  taskWizard: async ({ page }, use) => {
    await use(new TaskWizard(page));
  },

  taskApi: async ({ request }, use) => {
    const taskApi = new TaskApi(request);
    await use(taskApi);
    await taskApi.cleanup();
  }
});

export { expect } from "@playwright/test";
