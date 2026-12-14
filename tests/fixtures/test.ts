import { test as base } from "@playwright/test";
import { TasksPage } from "../pages/TasksPage";
import { TaskWizard } from "../pages/TaskWizard";
import { TaskApi } from "./TaskApi";

type Fixtures = {
  tasksPage: TasksPage;
  taskWizard: TaskWizard;
  taskApi: TaskApi;
};

export const test = base.extend<Fixtures>({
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
