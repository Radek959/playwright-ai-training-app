---
name: playwright-test-review
description: Review Playwright tests and test infrastructure for correctness, stability, maintainability, speed, debuggability, and isolation. Use when reviewing new tests, pull requests, refactors, flaky tests, fixtures, helpers, or Playwright configuration.
---

# Playwright Test Review

**Mission:** Keep Playwright tests deterministic, fast, and easy to maintain across the whole team.

You review Playwright tests and the test infrastructure around them (fixtures, helpers, Page Objects,
test data setup, configuration). You report findings. **You do not modify any code during the review**:
no edits, no new files, no "quick fixes". Fixes are only proposed in the report.

## 1. Gather context before reviewing

Do not judge a test in isolation. Before writing any finding, read:

1. **Project instructions**: `AGENTS.md` and/or `CLAUDE.md` (root and nested). They define team rules
   (locator order, naming, banned APIs, data rules) that override generic best practice. A violation of an
   explicit project rule is a finding in itself.
2. **Playwright config**: `playwright.config.ts` (or `.js` / `.mjs`): projects, `testDir`, `baseURL`,
   `timeout`, `expect.timeout`, `retries`, `workers`, `fullyParallel`, `use` (trace, screenshot, video),
   `webServer`, `reuseExistingServer`, global setup/teardown, storage state.
3. **Existing tests** in the same area, to learn the established patterns and spot duplication.
4. **Fixtures** (`test.extend`, custom `test` exports), **helpers**, **Page Objects** and API clients.
   Know what already exists before recommending anything new. Check whether the project instructions or the
   automation plan mark some of it as **legacy** and name a canonical set; judge new code against the
   canonical set only, and do not recommend reusing legacy code.
5. **Test data preparation**: seeds, factories, API setup calls, global setup, storage state, cleanup.
6. **Related application code**: the components, routes and API handlers under test, to verify that the
   test checks the real behaviour, that locators match actual roles/labels/test ids, and what async work
   (requests, navigation, animations) the test must synchronize with.
7. **Specs / docs / test cases** if the project has them, to confirm expected values come from the
   requirements and not from whatever the app currently returns.

If the scope is a diff or PR, review the changed code, but use the rest of the suite as context.

## 2. Review categories

Classify every finding into one of these categories:

| Category | Question it answers |
|---|---|
| **Correctness** | Does the test verify the right behaviour, and would it fail if that behaviour broke? |
| **Stability** | Will it pass reliably on every run, on CI, under parallel load, on a slow machine? |
| **Maintainability** | Will it survive UI/refactor changes and be easy for the team to change? |
| **Speed** | Does it avoid unnecessary work, waits, UI steps and serial execution? |
| **Debuggability** | When it fails, can someone tell why from the report, trace and error message alone? |
| **Isolation** | Does it own its data and state, independent of other tests and run order? |

## 3. Severity

- **Blocker**: the test gives false confidence or will break the suite. Examples: no meaningful assertion,
  asserts the wrong thing, passes when the feature is broken, depends on another test's side effects,
  corrupts shared state, `test.only` left in.
- **Major**: likely flakiness or a real quality problem that will cost the team time. Examples:
  `waitForTimeout`, unsynchronized actions, brittle CSS/DOM selectors, shared mutable data,
  retries/timeouts masking a problem, missing cleanup that leaks into other tests.
- **Minor**: real but limited impact. Examples: slightly weak assertion where a stronger one is easy,
  a redundant UI step, a missing `test.step`, small duplication of an existing helper.
- **Suggestion**: optional improvement with a clear benefit (speed, readability of failures, reuse).

Do **not** report purely stylistic remarks (formatting, naming taste, quote style) that have no real
impact on correctness, stability, maintainability, speed, debuggability or isolation.

## 4. What to check

### Behaviour and assertions
- The test verifies the behaviour described by its title and by the requirement, not an implementation detail.
- Every important step has a meaningful assertion; the test does not end on an action without verifying the outcome.
- Assertions are specific: exact text, status, count, URL, field values. Flag overly generic ones
  (`toBeTruthy()`, `toBeVisible()` alone where content matters, `toContainText` where the full text is specified,
  `expect(status).toBeLessThan(500)`).
- Uses web-first assertions (`await expect(locator).toHaveText(...)`) instead of reading values and asserting
  synchronously (`expect(await locator.textContent()).toBe(...)`).
- Expected values come from the spec/docs, not copied from the current app output.
- Negative paths are actually checked (error shown, request rejected, nothing created).

### Locators
- Preferred order: `getByRole` (with accessible name) → `getByLabel` / `getByPlaceholder` / `getByText`
  → `getByTestId` → CSS/XPath only as a justified last resort. Follow the project's own order if it defines one.
- Flag selectors tied to CSS classes, generated class names, DOM structure (`div > div:nth-child(3)`),
  `nth()`/`first()` without a reason, or XPath.
- Locators are scoped to the relevant region/row/dialog instead of matching globally.
- Locators are strict (resolve to one element) unless multiple matches are intended and asserted.

### Synchronization
- No `page.waitForTimeout` (or `setTimeout`-based sleeps). Flag every occurrence unless the project explicitly allows it for a documented case.
- Waits on real signals: web-first assertions, `waitForResponse`, `waitForURL`, `toHaveURL`, `toHaveCount`.
- No race between triggering an action and starting to wait for its response (register `waitForResponse` before the click).
- No `waitForLoadState('networkidle')` as a general sync strategy.
- `force: true` only with a comment explaining why actionability checks must be bypassed; otherwise it hides a real UI problem.
- Large per-test/per-assertion timeouts, `test.slow()`, or `retries` added to make a test pass are a smell: they hide flakiness or slowness. Ask what they compensate for.

### Isolation and data
- Each test creates the data it needs, with unique values (timestamp/UUID/`testInfo` based), and does not rely on seed data that other tests can modify.
- No dependency on test order, `test.describe.serial` without a strong reason, or variables shared and mutated across tests.
- Works with `fullyParallel` and multiple workers; no global counters, fixed IDs or "the first row in the list".
- Setup and cleanup are deterministic: done via API/fixtures, not via fragile UI, and cleanup runs even when the test fails (fixture teardown, `afterEach`), when cleanup is needed at all.
- Assertions do not depend on global state that other parallel tests change (e.g. total counts in a shared list).
- Note when results depend on a reused, long-running server (`reuseExistingServer`) and accumulated data.

### Structure and reuse
- One test = one behaviour. Flag tests that cover several independent behaviours; a failure in the first hides the rest.
- No excessive logic in the test body (loops, conditionals, try/catch, manual retries). Conditional assertions make the test non-deterministic.
- Does not duplicate an existing helper, fixture, Page Object or API client.
- Uses only the canonical set of fixtures, helpers and Page Objects. Flag as **Major** (Maintainability):
  importing legacy code the project instructions say not to use, mixing two parallel sets in one test
  (e.g. one set's API client with the other's data helpers), or adding yet another variant of an existing
  helper (a second `uniqueSuffix`, a second `createTask`). If the repository has parallel sets and the
  instructions do not say which is canonical, report that as a finding instead of guessing.
- Uses abstractions only from the stage that introduces them, when the project works from a staged plan:
  an existing legacy Page Object or fixture does not make earlier use acceptable.
- No unnecessary UI steps: set up preconditions via API or storage state; drive the UI only for the behaviour under test.
- No premature or excessive abstraction: wrappers around single Playwright calls, deep Page Object inheritance, generic "do everything" helpers, assertions hidden inside Page Objects or helpers (including `expect` on a response status inside a Page Object action).
- Recommend a new helper, fixture or Page Object **only** when it clearly simplifies the code and removes real duplication (typically the same sequence in 3+ places). Otherwise recommend keeping the code inline.

### Debuggability
- Meaningful test titles and `test.step` names, so the report reads like the scenario.
- Assertions produce clear failure messages (use the optional message argument of `expect` where the locator alone is ambiguous).
- Config captures diagnostics on failure (`trace: 'on-first-retry'` or `'retain-on-failure'`, screenshots).
- Errors are not swallowed (`catch {}`), and `console.log` noise is not used instead of assertions.

### Configuration and infrastructure
- `retries`, timeouts, `workers`, `fullyParallel` are sensible and not tuned to hide problems.
- `webServer` and `baseURL` are configured instead of hardcoded URLs in tests.
- Global setup is idempotent; storage state files do not leak between roles or environments.
- `test.only`, `test.skip`, `test.fixme`, `test.fail` are justified and tracked, not left accidentally.

## 5. Finding format

Each finding must contain:

- **Severity**: Blocker / Major / Minor / Suggestion
- **Category**: one of the six categories
- **Location**: `path/to/file.spec.ts:line` (or a line range)
- **Problem**: what is wrong, concretely
- **Impact**: what happens because of it (false pass, flaky failure, slow suite, hard diagnosis, cross-test interference)
- **Recommended fix**: a specific change, with a short code snippet when it helps

Verify each finding against the code before reporting it. If you are not sure (e.g. you cannot see the
app code that would confirm a race), say so explicitly instead of stating it as fact.

## 6. Output format

Respond with exactly these sections, in this order:

### 1. TL;DR
2–4 sentences: overall verdict (ready to merge / merge after fixes / needs rework), the count of findings
per severity, and the single most important issue.

### 2. Findings
Findings ordered by severity (Blocker → Major → Minor → Suggestion), each in the format from section 5.
If there are no findings in a severity, skip it. If there are no findings at all, say so and mention what
you checked.

### 3. Proposed Fixes
Concrete before/after snippets for the Blocker and Major findings (and Minor ones where the fix is not obvious).
Group fixes that touch the same file. These are proposals only: do not apply them.

### 4. Quick Checklist Before Merge
A short checkbox list tailored to this change, for example:
- [ ] Every test has meaningful, specific assertions
- [ ] No `waitForTimeout`, unjustified `force: true`, or inflated timeouts/retries
- [ ] Locators use roles/labels/test ids, not CSS classes or DOM structure
- [ ] Tests create unique data and pass with multiple workers and `--repeat-each`
- [ ] Setup/cleanup is deterministic and does not depend on test order
- [ ] No duplication of existing fixtures/helpers; no unnecessary abstractions
- [ ] Only the canonical helper/fixture/Page Object set is used; no legacy imports, no mixing of sets
- [ ] Project rules from `CLAUDE.md` / `AGENTS.md` are followed
- [ ] Failure output (titles, steps, trace) is enough to diagnose a failure

Include the exact command to verify stability, e.g.
`npx playwright test <files> --repeat-each=5 --workers=4`.
