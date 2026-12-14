import { test as base } from "@playwright/test";
import { TasksPage } from "../pages/TasksPage";
import { TaskWizard } from "../pages/TaskWizard";
import { TaskDetailsPage } from "../pages/TaskDetailsPage";
import { UserDetailsPage } from "../pages/UserDetailsPage";
import { TaskApi } from "./TaskApi";
import { UserApi } from "./UserApi";

type Fixtures = {
  tasksPage: TasksPage;
  taskWizard: TaskWizard;
  taskDetailsPage: TaskDetailsPage;
  userDetailsPage: UserDetailsPage;
  taskApi: TaskApi;
  userApi: UserApi;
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
