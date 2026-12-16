---
name: playwright-test-writing
description: Write and improve robust Playwright end-to-end tests using repository conventions, stable selectors, deterministic data setup, isolation, and Playwright best practices. Use when creating, updating, or stabilizing Playwright tests. Also use when implementing a stage of a test automation plan (e.g. "wykonaj etap N" from docs/plan-automatyzacji.md), automating a test case (TC-xx), or adding or changing *.spec.js files, fixtures, helpers or Page Objects under tests/.
---

# Playwright Test Writing

**Mission:** Write Playwright tests that verify real behaviour, pass on every run, run in parallel,
and look like the rest of the suite.

Use **JavaScript** and **Playwright Test** (`@playwright/test`). Follow the module style the repository
already uses (ESM `import` vs CommonJS `require`, file naming, folder layout).

For side-by-side good and bad code for each rule below, see [examples.md](examples.md).

## 1. Analyze the repository before writing anything

Do not write a test from generic knowledge. Read first, then implement:

1. **Project instructions**: `AGENTS.md` and/or `CLAUDE.md` (root and nested). They define team rules
   (locator order, naming, language of titles, banned APIs, data rules, what may or may not be changed)
   that **override** anything in this skill.
2. **Playwright config**: `playwright.config.ts` (or `.js` / `.mjs`): `projects` and their `testDir`,
   `baseURL`, `timeout`, `expect.timeout`, `fullyParallel`, `workers`, `retries`, `use` (trace, screenshot),
   `webServer` and `reuseExistingServer`, global setup/teardown, storage state. Put the new test in the
   folder that matches the right project.
3. **Existing tests**, especially those near the area you are touching: structure, naming, use of
   `test.describe` / `test.step`, how they assert, how they handle data. Copy their shape.
4. **Fixtures**: `test.extend`, custom `test` / `expect` exports. If the suite has its own `test` **and the
   project instructions do not mark it as legacy**, import it instead of `@playwright/test`.
5. **Helpers**, Page Objects and API clients: know what exists and reuse it instead of writing a near-copy.
   - A repository can hold **two parallel sets** of these (e.g. an older framework with fixtures and Page Objects
     next to plain helpers written for a plan). Find which set the project instructions or the automation plan
     call canonical and use only that one. Code marked as legacy is not something to reuse, extend or imitate,
     even if it would save time.
   - Never mix the sets in one test (e.g. one set's API client with the other set's data helpers), and never
     add a third variant of a helper that already exists.
   - If the instructions do not say which set is canonical, stop and ask; do not pick one yourself.
6. **Test data preparation**: seeds, factories, unique-name helpers, API setup calls, cleanup,
   whether the server keeps state between runs.
7. **Requirements**: specs, product docs, test cases, API schema (e.g. OpenAPI/Swagger). Expected values
   (texts, HTTP codes, fields, statuses) come from them, **not** from whatever the app currently returns.
8. **Application code under test**: the components, routes and handlers, to find real roles, accessible
   names, labels and test ids, and to see which requests and async work the test must wait for.

If the sources contradict each other, or the app behaves differently from the requirements, stop and report
it. Never adjust an assertion to match a bug.

## 2. Locators: user-facing first

Use this order unless the project defines its own:

1. `page.getByRole(role, { name })`: buttons, links, headings, textboxes, checkboxes, rows, dialogs.
2. `page.getByLabel()`, `page.getByPlaceholder()`, `page.getByText()`, `page.getByAltText()`, `page.getByTitle()`.
3. `page.getByTestId()`: when there is no stable accessible name, or text is dynamic or ambiguous.
4. CSS / XPath: only as a last resort, with a short comment explaining why.

Rules:
- Never depend on generated class names, DOM depth (`div > div:nth-child(3)`) or layout.
- Avoid `.first()`, `.nth()`, `.last()` to resolve ambiguity. Scope instead:
  `page.getByRole('row').filter({ hasText: taskTitle }).getByRole('button', { name: 'Delete' })`.
- Prefer `exact: true` or a full name when a partial match could hit another element.
- Locators are lazy: define them once and reuse; do not call `$`/`$$` or `elementHandle` APIs.

## 3. Assertions: web-first and specific

- Use auto-retrying assertions on locators and pages:
  `toHaveText`, `toHaveValue`, `toBeVisible`, `toBeHidden`, `toBeEnabled`, `toBeChecked`, `toHaveCount`,
  `toHaveURL`, `toHaveAttribute`, `toHaveTitle`.
- Do **not** read a value and assert it synchronously:
  `expect(await locator.textContent()).toBe('x')` → `await expect(locator).toHaveText('x')`.
- Assert exactly what the requirement says: the full message text (`toHaveText`, not `toContainText`, when the
  whole text is specified), the exact HTTP status, specific field values, exact counts.
- Every step ends with a check of its outcome. A test must not end on an action.
- For negative paths, verify both sides: the error is shown or the request is rejected, **and** nothing was
  created or changed (e.g. a follow-up `GET` or a list count).
- For API responses: check `response.status()` against the documented code, then the body
  (`await response.json()`) field by field or with `toMatchObject` for the documented shape.
- Use `expect.poll()` or `expect(...).toPass()` for values that settle over time outside the DOM, never a sleep.
- Add a custom message (`expect(x, 'task should be created').toBe(...)`) when the failure would otherwise be unclear.

## 4. Synchronization: no sleeps

- Never use `page.waitForTimeout()` or `setTimeout` to wait for the app (unless the project explicitly allows
  it for a specific time-based case).
- Rely on actionability (auto-wait in `click`, `fill`) and web-first assertions.
- When an action triggers a request whose result you need, register the wait **before** the action:
  ```js
  const responsePromise = page.waitForResponse(
    (r) => r.url().includes('/api/tasks') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Save' }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(201);
  ```
- Avoid `waitForLoadState('networkidle')`; wait for the specific element or response that matters.

## 5. Data setup: API first, unique, isolated

- **Set up through the API** (`request` fixture or `page.request`) when the UI path is not what the test
  verifies. Use the UI only for the behaviour under test. It is faster and far less flaky.
- **Unique data per test**: build names from a unique suffix (`Date.now()`, `crypto.randomUUID()`,
  `testInfo.workerIndex`, `testInfo.testId`) or reuse the repository's helper for that. Never rely on seed
  records having a particular count or order, and never hard-code IDs that another test may also use.
- **Assert on your own data**: filter lists by the unique name/ID you created, not by position or total count,
  because the server may hold data from other tests or earlier runs.
- **Own the state**: each test creates what it needs and does not depend on another test or on run order.
  No shared mutable variables between tests.
- **Clean up** when the project expects it and the API allows it (in the test, in `afterEach`, or in a
  fixture teardown), so data does not leak into other tests.
- Authentication: reuse the project's storage state or login fixture/helper if it exists; otherwise log in
  through the API rather than the UI in tests that do not test login.

## 6. Parallel execution

- Assume `fullyParallel: true` and several workers even if the config is serial today.
- No `test.describe.serial` / `test.describe.configure({ mode: 'serial' })` unless the steps truly cannot be
  separated, and then say why.
- No global side effects that other tests can see (deleting "all tasks", changing shared settings, resetting
  the database) without isolating them.
- Each test gets its own `page` and `context` from the fixtures; do not share them across tests.

## 7. Structure and naming

- Follow the repository's naming for files and titles (e.g. `tcXX-short-name.spec.js`,
  `test('TC-06: bug task without severity is rejected', ...)`).
- Use `test.step('step N: ...', async () => { ... })` to map steps to the test case; it makes reports and
  traces readable.
- One behaviour per test. Parametrize variants with a `for` loop over a data array when the repository does so,
  giving each generated test a unique title.
- Keep the Arrange / Act / Assert flow visible in the test body.

## 8. Abstraction: just enough

- Use the patterns the repository already has. If it has **canonical** (not legacy) Page Objects, fixtures or
  helpers for this area, use them. If it does not, do **not** introduce them on your own initiative.
- If the project introduces abstractions in planned stages, follow the plan: an existing legacy Page Object or
  fixture for the same screen does not allow you to use one earlier. When the plan says to rewrite a legacy
  file, rewrite it in place to the project's rules instead of creating a parallel one next to it.
- Do not add a helper for something used once. Extract only real duplication that already exists, and only
  if the project's rules allow it at this point.
- Keep assertions in the test, not hidden in Page Objects or helpers (unless the project explicitly does
  otherwise). In a Page Object this includes `expect` inside an action, such as checking the response
  status of a submit: return nothing (or the locator) and let the test wait for and assert the response.
- Do not add new dependencies, global setup, custom reporters or config changes unless asked.

## 9. Never do this to get a green run

- Weaken, remove or comment out assertions; switch to "contains" checks to hide a mismatch.
- Add `test.skip`, `test.fixme`, `test.fail`, `test.only`, `retries`, longer timeouts or `waitForTimeout`
  without the user's approval.
- Change application code, the Playwright config or requirement documents without the user's approval.
- Adjust an expected value to match the app when it differs from the requirement: report a possible bug instead.

## 10. Workflow

1. Read the context from section 1 and the requirement/test case you are automating.
2. Map each step and expected result of the requirement to an action and an assertion.
3. Check real locators in the app code (roles, labels, names, test ids) before using them.
4. Write the test following sections 2–8 and the repository's conventions.
5. Run it in isolation, then repeatedly to catch flakiness, using the project's command, e.g.
   `npx playwright test <file> --repeat-each=3` (use the stricter parameters if the project defines them).
   Then run the whole suite to check for regressions.
6. If it fails, read the error, trace and screenshot. Fix the cause (locator, synchronization, data),
   not the symptom.
7. **Always run `npm run check`** after writing or changing tests (module-case check, lint, test listing,
   typecheck, unit tests, build). The work is not done until it passes. If it fails, fix the cause in the
   test code; do not disable lint rules, add ignores or skip any of its steps.
8. Report briefly:
   - files created and changed;
   - requirement step / expected result → assertion (file:line);
   - commands run and their results (including `npm run check`);
   - deviations, discrepancies with the docs, and open questions.

## 11. Stabilizing an existing flaky test

1. Reproduce: run it with `--repeat-each` (and more `--workers`) until it fails; read the trace.
2. Classify the cause: race with a request or render, ambiguous locator, shared or colliding data,
   order dependency, stale server state, real app bug.
3. Fix the cause: better locator, web-first assertion, waiting for the right response, unique data,
   API setup. Do not add retries, sleeps or longer timeouts.
4. Prove it: run again with repetitions and parallel workers, then the full suite, then `npm run check`.
