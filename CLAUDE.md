# CLAUDE.md

## Project at a glance

- Training app: React/Vite frontend (port 5173) and Express API (port 3001). Vite proxies `/api` to the API.
- Data lives in memory. Restarting the backend restores the seed data; there is no database.
- Playwright tests are written in JavaScript (ESM, `"type": "module"`). Do not change application code in `client/` or `server/`.
- Playwright test names (`test(...)`, `test.describe(...)` and `test.step(...)` titles) are always in English,
  e.g. `TC-06: bug task without severity is rejected`, `step 1: POST /api/tasks without severity returns 400`,
  even though the docs in `docs/` are in Polish.
- OS: Windows. Give commands that work in PowerShell.

## Commands

- `npm run test:api`: the `api` project, i.e. `tests/api`, no browser.
- `npm run test:e2e`: the `e2e` project, i.e. `tests/e2e`, Chrome.
- `npm run test:pw`: all Playwright tests. `webServer` starts `npm run dev` on its own.
- A single file: `npx playwright test tests/api/tc06-bug-validation.spec.js --repeat-each=3`.
- List tests without running them: `npx playwright test --list`.
- `npm test` runs the app's unit tests (Vitest), not Playwright.

## Sources of truth (most important first)

1. `docs/dokumentacja-produktowa.md` (product documentation): how the app should behave (messages, statuses, rules).
2. `docs/przypadki-testowe.md` (test cases): what we verify (steps, expected results, variants, automation notes).
3. `docs/plan-automatyzacji.md` (automation plan): how and in what order we automate (stages, test-writing rules).
4. `server/src/swagger.json`: the shape of API requests and responses.

If the sources contradict each other, stop and ask; do not pick one yourself.
Take expected values for assertions (texts, HTTP codes, fields) from the documents, not from what the app
happens to return. A message that is missing from the documentation (listed under „Otwarte kwestie do zespołu”
in the test cases) may be taken from the client code, but say in the stage report where it came from.

## Working with the automation plan

### Skill
- Before writing or changing any Playwright test (including every stage of the plan), load the
  `playwright-test-writing` skill. The rules in this file and in the plan take precedence over the skill.

### One stage at a time
- Work on exactly one stage of `docs/plan-automatyzacji.md`: the first one not marked as done,
  or the one I point to.
- Before starting, read the whole stage, the plan's „Zasady na cały czas pracy” section (rules for the whole work),
  the test case (TC) in `przypadki-testowe.md` and the documentation sections that the test case refers to.
- Do only what the stage's „Co robimy” (what we do) section says. Do not get ahead of the plan: no abstractions,
  Page Objects or fixtures before the stage that introduces them.
- After a stage, stop and send a report. Move on to the next stage only when I tell you to.

### Running tests after a stage
1. Run the tests added or changed in this stage with exactly the parameters given in the stage's
   „Koniec, gdy” (done when) section (`--repeat-each`, `--workers`). Do not lower them.
2. Run a regression of earlier stages in a single pass: `npm run test:pw`.
3. Run `npm run check` (module-case check, lint, test listing, typecheck, unit tests, build). It must pass.
   Fix failures in the test code; do not disable lint rules, add ignores or skip its steps.
4. If „Koniec, gdy” requires an extra check, do it and describe it in the report. Examples:
   the negative check in stage 2 (deliberately change the message, then restore it), the number of tests
   in the report in stage 3, the diff comparison in stages 8a and 12a.
5. In refactoring stages (8a, 12a, 15), save the output of `npx playwright test --list` for the files
   being rewritten before the change, and compare the number of tests after it.

### When a stage is done
A stage is done only when **all** of these hold:
- the stage's tests pass with the parameters from „Koniec, gdy”, and the regression run is green too;
- `npm run check` passes;
- every step and every expected result of the TC covered by this stage has an assertion in the test;
- expected values in assertions match the documentation and the test case (message text,
  HTTP status, field names, UI state);
- the plan's rules are followed: locator order, no `waitForTimeout` outside TC-04, unique data,
  test names `TC-xx: ...` in English, steps in `test.step`, no assertions in Page Objects;
- every other item in the stage's „Koniec, gdy” is met.

Then mark the stage in the plan the same way as stage 0 (the plan is in Polish, keep its wording):
`## Etap N. <title> ✅ wykonany`, and add one line under the heading:
`> Done YYYY-MM-DD. Run: <command> → <X passed>. Regression: npm run test:pw → <Y passed>.`

### When NOT to mark a stage
- Tests are red or flaky: they pass in only some of the repetitions.
- A test passes, but the app behaves differently from the documentation. In that case **do not adjust
  the assertion to the app**. Report a possible bug: expected and actual behaviour, plus the documentation source.
- Some requirement of the stage was skipped or only partly done.
Say in the report what blocks the stage. Do not mark it as partly done.

### Not allowed just to get a green run
- weakening assertions (e.g. `toContainText` instead of `toHaveText`, "contains" instead of full title equality),
  removing them or commenting them out;
- adding `test.skip`, `test.fixme`, `test.fail`, `retries` or `waitForTimeout` without my approval;
- changing application code, `playwright.config.js` or the documents in `docs/` (apart from marking the stage)
  without my approval.

### Stage report (short)
- files created and changed;
- a table: TC step or expected result → assertion in the test (file:line);
- commands run and their results;
- deviations from the plan, discrepancies with the documentation and open questions.

## Stability and environment

- `reuseExistingServer` is on, so tests may run against a server that is already up and holds a lot of data
  from earlier runs. If a result depends on server state, say so in the report.
  Do not kill processes you did not start.
- Fix a flaky test with a better locator or assertion. Do not add retries or artificial waits.
- Do not commit until I ask you to.
