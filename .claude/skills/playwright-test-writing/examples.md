# Playwright Test Writing: Good vs Bad Examples

Each section shows a common mistake (**Bad**) and the preferred approach (**Good**), with a short reason.
The app, routes, labels and helper names are illustrative (a simple task manager). Always use the real names
from the repository you work in, and reuse its existing helpers instead of the ones shown here.

---

## 1. Locators

**Bad**: tied to CSS classes, DOM structure and position.

```js
await page.locator('.btn.btn-primary').click();
await page.locator('div.modal > div:nth-child(2) input').fill('Fix login');
await page.locator('table tr').nth(3).locator('button').first().click();
```

**Good**: user-facing locators, scoped to the right container.

```js
const dialog = page.getByRole('dialog');

await page.getByRole('button', { name: 'New task' }).click();
await dialog.getByLabel('Task title').fill(title);

await page
  .getByRole('row')
  .filter({ hasText: title })
  .getByRole('button', { name: 'Delete' })
  .click();
```

**Why:** roles, labels and accessible names follow what the user sees. They survive restyling and
markup changes. Position-based locators break when data or layout changes.

---

## 2. Assertions

**Bad**: synchronous reads, weak or generic checks.

```js
const text = await page.locator('#message').textContent();
expect(text).toContain('created');          // partial match hides a wrong message

expect(await page.locator('.task').count()).toBeGreaterThan(0); // "something exists"
expect(response.ok()).toBeTruthy();         // any 2xx passes
```

**Good**: web-first assertions with exact, documented values.

```js
await expect(page.getByRole('status')).toHaveText('Task created successfully');
await expect(page.getByRole('row').filter({ hasText: title })).toHaveCount(1);
expect(response.status()).toBe(201);
```

**Why:** web-first assertions retry until the UI settles, so there is no race. Exact values make the
test fail when the behaviour changes, which is the whole point of the test.

---

## 3. Waiting

**Bad**: fixed sleeps and generic load states.

```js
await page.getByRole('button', { name: 'Save' }).click();
await page.waitForTimeout(2000);
await page.waitForLoadState('networkidle');
expect(await page.getByText(title).isVisible()).toBe(true);
```

**Good**: wait for the specific response or UI state that matters.

```js
const createResponse = page.waitForResponse(
  (r) => r.url().endsWith('/api/tasks') && r.request().method() === 'POST',
);
await page.getByRole('button', { name: 'Save' }).click();
expect((await createResponse).status()).toBe(201);

await expect(page.getByRole('row').filter({ hasText: title })).toBeVisible();
```

**Why:** a sleep is too long on a fast machine and too short on a slow CI. Register `waitForResponse`
**before** the click, or the response may arrive before you start listening.

---

## 4. Data setup

**Bad**: preparing data through the UI when the UI is not what the test checks.

```js
test('task can be deleted', async ({ page }) => {
  await page.goto('/tasks');
  await page.getByRole('button', { name: 'New task' }).click();
  await page.getByLabel('Task title').fill('Task to delete');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Create task' }).click();
  // ...only now the actual test starts
});
```

**Good**: create data through the API, test the behaviour through the UI.

```js
test('task can be deleted', async ({ page, request }) => {
  const title = `Task to delete ${uniqueSuffix()}`;
  const created = await request.post('/api/tasks', { data: { title } });
  expect(created.status()).toBe(201);

  await page.goto('/tasks');
  await page.getByRole('row').filter({ hasText: title })
    .getByRole('button', { name: 'Delete' }).click();

  await expect(page.getByRole('row').filter({ hasText: title })).toHaveCount(0);
});
```

**Why:** API setup is faster and has fewer moving parts. A failure then points at the feature under test,
not at the wizard used to prepare data. Keep UI setup only when the setup itself is being tested.

---

## 5. Unique data and isolation

**Bad**: fixed names, seed-dependent counts, state shared between tests.

```js
let taskId; // shared between tests

test('create task', async ({ request }) => {
  const res = await request.post('/api/tasks', { data: { title: 'My task' } });
  taskId = (await res.json()).id;
});

test('task list shows 5 tasks', async ({ page }) => {
  await page.goto('/tasks');
  await expect(page.getByRole('row')).toHaveCount(6); // header + 5 seed tasks
});

test('delete task', async ({ request }) => {
  await request.delete(`/api/tasks/${taskId}`); // depends on the first test
});
```

**Good**: every test creates its own unique data and checks only that data.

```js
test('created task is listed', async ({ page, request }) => {
  const title = `Release notes ${uniqueSuffix()}`;
  await createTask(request, { title });

  await page.goto('/tasks');

  await expect(page.getByRole('row').filter({ hasText: title })).toHaveCount(1);
});

test('task can be deleted via API', async ({ request }) => {
  const task = await createTask(request);

  const res = await request.delete(`/api/tasks/${task.id}`);

  expect(res.status()).toBe(204);
  expect((await request.get(`/api/tasks/${task.id}`)).status()).toBe(404);
});
```

**Why:** with parallel workers and a server that keeps state between runs, fixed names collide and totals
change. A test that needs another test to run first fails on its own, with `--grep`, or in another order.

---

## 6. Parallel execution

**Bad**: forcing serial mode and changing global state.

```js
test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ request }) => {
  await request.post('/api/reset'); // wipes data that other workers are using
});
```

**Good**: independent tests that touch only their own records.

```js
test.describe('task comments', () => {
  test('comment is added to a task', async ({ request }) => {
    const task = await createTask(request);
    // ...works only with `task`
  });

  test('empty comment is rejected', async ({ request }) => {
    const task = await createTask(request);
    // ...works only with `task`
  });
});
```

**Why:** global resets and serial chains make the suite slow and turn one failure into many.
Isolated tests can run in any order, on any number of workers.

---

## 7. Negative paths

**Bad**: only checking that an error happened.

```js
const res = await request.post('/api/tasks', { data: { title: 'Bug', taskType: 'bug' } });
expect(res.status()).not.toBe(201);
```

**Good**: exact status, exact message from the docs, and proof that nothing was created.

```js
const title = `Bug without severity ${uniqueSuffix()}`;

await test.step('step 1: request without severity returns 400', async () => {
  const res = await request.post('/api/tasks', { data: { title, taskType: 'bug' } });

  expect(res.status()).toBe(400);
  const body = await res.json();
  expect(body.details).toContainEqual({
    field: 'severity',
    message: 'bug tasks require a severity',
  });
});

await test.step('step 2: no task with this title was created', async () => {
  expect(await findTaskByTitle(request, title)).toBeUndefined();
});
```

**Why:** `not.toBe(201)` also passes on a 500 crash. A rejection test must also prove the side effect did
not happen.

---

## 8. Test structure

**Bad**: one long test that checks many unrelated things, with no steps.

```js
test('tasks', async ({ page }) => {
  await page.goto('/tasks');
  // creates a task, edits it, comments it, filters the list, deletes it...
  // 80 lines, no test.step, a failure on line 63 says only "tasks failed"
});
```

**Good**: one behaviour per test, with steps that match the test case.

```js
test('TC-01: task is created through the wizard', async ({ page, request }) => {
  const title = `Prepare release notes ${uniqueSuffix()}`;
  const dialog = page.getByRole('dialog');

  await page.goto('/tasks');

  await test.step('step 1: New task opens the wizard', async () => {
    await page.getByRole('button', { name: 'New task' }).click();
    await expect(dialog).toBeVisible();
  });

  await test.step('step 2: Create task closes the wizard', async () => {
    await dialog.getByLabel('Task title').fill(title);
    await dialog.getByRole('button', { name: 'Create task' }).click();
    await expect(dialog).toBeHidden();
  });

  await test.step('step 3: the task exists in the API', async () => {
    expect(await findTaskByTitle(request, title)).toBeDefined();
  });
});
```

**Why:** a clear title and named steps tell you what broke from the report alone, without opening the code.

---

## 9. Abstraction

**Bad**: a Page Object that hides assertions and adds layers the repository does not use yet.

```js
class TasksPage {
  constructor(page) { this.page = page; }
  async createTaskAndVerify(title) {
    await this.page.getByRole('button', { name: 'New task' }).click();
    // ...
    await expect(this.page.getByText(title)).toBeVisible(); // assertion hidden here
  }
}
```

**Good**: follow what the repository already has. Without Page Objects, write plain readable tests and
reuse existing helpers. With Page Objects, they expose locators and actions, and the test does the asserting.

```js
// Repository has canonical Page Objects: use them, keep the assertion in the test.
// (Illustrative API: use the real class and method names from the repository.)
await tasksPage.openWizard();
await tasksPage.fillTitle(title);

const createResponse = page.waitForResponse(
  (r) => r.url().endsWith('/api/tasks') && r.request().method() === 'POST',
);
await tasksPage.submit(); // only clicks: no expect inside the Page Object
expect((await createResponse).status()).toBe(201);
await expect(tasksPage.rowFor(title)).toBeVisible();
```

**Bad**: picking whichever helper set is closer at hand when the repository has two.

```js
import { test } from '../fixtures/test.js';            // legacy fixtures
import { createTask } from '../support/data.js';       // canonical helpers

test('...', async ({ taskApi, request }) => {
  await taskApi.create({ title });                     // legacy way
  await createTask(request, { title: other });         // canonical way, same test
});
```

**Good**: only the set the project instructions call canonical.

```js
import { test, expect } from '@playwright/test';
import { createTask } from '../support/data.js';
```

**Why:** extra layers added too early make tests harder to read and change. Hidden assertions make it
unclear what a test actually checks. Mixing two parallel helper sets doubles what a reader must know and
lets the sets drift apart (different unique suffixes, cleanup in one set only).

---

## 10. Fixing a flaky test

**Bad**: hiding the problem.

```js
test.describe.configure({ retries: 3 });
test.setTimeout(120_000);
await page.waitForTimeout(3000);
await expect(page.getByText('Saved')).toBeVisible({ timeout: 30_000 });
```

**Good**: find the cause, then fix the cause.

```js
// Cause found in the trace: the click happened before the list reloaded,
// and getByText('Saved') also matched an older toast from another task.
const saveResponse = page.waitForResponse(
  (r) => r.url().includes(`/api/tasks/${task.id}`) && r.request().method() === 'PUT',
);
await page.getByRole('button', { name: 'Save' }).click();
expect((await saveResponse).status()).toBe(200);

await expect(page.getByRole('status')).toHaveText(`Task "${task.title}" saved`);
```

Then prove the fix: `npx playwright test <file> --repeat-each=10 --workers=4`.

**Why:** retries, sleeps and longer timeouts only make the failure rarer and slower to show up. A precise
wait and a precise locator remove it.
