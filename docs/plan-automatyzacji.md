# Plan automatyzacji testów E2E i API (TC-01 – TC-09)

Źródła: [przypadki-testowe.md](przypadki-testowe.md), [dokumentacja-produktowa.md](dokumentacja-produktowa.md),
`server/src/swagger.json`.

## Stan wyjściowy repo

- Projekt używa JavaScript w trybie ESM (`"type": "module"`).
- Frontend działa na porcie 5173, API na 3001. Vite przekierowuje `/api` do API (proxy).
- W UI jest dużo `data-testid` (np. `open-wizard-btn`, `high-priority-warning`, `task-search-input`,
  `approve-task-btn`, `comment-author-select`). Pola kreatora i wyszukiwarka mają też etykiety
  (`<label for>`), więc da się do nich dojść przez `getByLabel` / `getByRole`.
- Przed etapem 0 w repo był już przykładowy framework szkoleniowy, pisany niezależnie od tego planu
  (commity `08b48df`, `445d139`). Ten plan jest obowiązujący, a framework traktujemy jako **legacy**:

  | Plik legacy | Co z nim robimy |
  |---|---|
  | `tests/e2e/task-wizard.spec.js` | Dubluje główny scenariusz TC-01 (słabiej). Usuwamy w etapie 8a. |
  | `tests/fixtures/test.js`, `TaskApi.js`, `testData.js` | Fikstury, klient API ze sprzątaniem i drugi `uniqueSuffix`. Jedyny użytkownik to `task-wizard.spec.js`. Usuwamy w etapie 8a. Fikstury i ewentualne sprzątanie danych wracają (od nowa) dopiero w etapie 15. |
  | `tests/pages/TaskWizard.js` | Page Object kreatora z `expect` w `submit()`. Przepisujemy go w etapie 8a zgodnie z zasadami planu. |
  | `tests/pages/TasksPage.js` | Page Object listy zadań z `expect` w `quickAdd()` i bez obsługi stronicowania. Przepisujemy go w etapie 8a zgodnie z zasadami planu. |

## Docelowa struktura `tests/`

| Katalog | Zawartość | Od etapu |
|---|---|---|
| `tests/api/` | testy API (projekt `api`, bez przeglądarki) | 1 |
| `tests/e2e/` | testy E2E (projekt `e2e`, Chrome) | 1 |
| `tests/support/data.js` | jedyne funkcje do danych: `uniqueSuffix`, `createTask`, `createUser`, `findTaskByTitle` | 4 |
| `tests/support/ui.js` | `findTaskCard` (stronicowanie); w etapie 8a przenosimy go do `TasksPage` i plik usuwamy | 7–8a |
| `tests/pages/` | Page Objecty: `TasksPage` i `TaskWizard` (8a), `TaskDetailsPage` (9, rozbudowa w 11 i 12), `UserDetailsPage` (13) | 8a |
| `tests/fixtures/` | brak do etapu 15; fikstury `test.extend` tylko jeśli etap 15 je wprowadzi | 15 |

`test` i `expect` importujemy z `@playwright/test`, dopóki etap 15 nie wprowadzi własnych fikstur.
Nowe testy nie korzystają z plików legacy.

## Na jakim poziomie testujemy każdy przypadek

| TC | Poziom | Uzasadnienie |
|---|---|---|
| TC-01 kreator | E2E + sprawdzenie przez API | Testujemy przejście przez kreator w UI. Zapis sprawdzamy przez API, bo karta w UI zależy od stronicowania. |
| TC-02 Quick Add | E2E + sprawdzenie przez API | To samo co w TC-01. |
| TC-03 wyszukiwarka | E2E | Nawigacja, zamknięcie listy, Escape i klawiatura istnieją tylko w UI. Kolejność i limit wyników można później sprawdzić osobnym testem API. |
| TC-04 krótkie zapytanie | E2E z kontrolą sieci | Debounce i brak żądania to logika klienta. API dla krótkich zapytań i tak zwraca `[]`, więc test API niczego tu nie dowodzi. |
| TC-05 Bug wymaga severity | E2E + sprawdzenie przez API | Testujemy walidację w kreatorze. Regułę po stronie API pokrywa TC-06. |
| TC-06 walidacja bug | API | To czysto reguła biznesowa API. Test jest szybki, stabilny i łatwo go rozbudować o warianty. |
| TC-07 zatwierdzanie | API i E2E | Test API sprawdza kontrakt `PUT /approval`. Test E2E sprawdza sekcję „Approval” w UI. |
| TC-08 komentarze | E2E i API | E2E sprawdza formularz i listę. API sprawdza limit 1000 znaków i pustą treść. |
| TC-09 usuwanie użytkownika | API i E2E | API sprawdza odpowiedź 409 i `conflictingTasks`. E2E sprawdza zachowanie okna potwierdzenia. |

## Zasady na cały czas pracy

- **Lokatory**: najpierw `getByRole` z nazwą, potem `getByLabel`, a `getByTestId` tam, gdzie taki atrybut już jest.
  Bez CSS i XPath. Elementy w oknie szukamy wewnątrz `page.getByRole('dialog')`.
- **Czekanie**: tylko asercje, które same czekają (`await expect(...).toBeVisible()` itp.). `waitForTimeout`
  jest dozwolony wyłącznie w TC-04 i musi mieć komentarz z powodem.
- **Dane**: unikalny sufiks w każdym teście. Dane przygotowujemy przez API w samym teście.
  Na dane startowe nie liczymy.
- **Nazwy testów** zaczynają się od ID, np. `TC-06: ...`. Kroki opakowujemy w `test.step('step 2: ...')`,
  żeby raport dało się porównać z przypadkiem.
- **Abstrakcje dopiero przy powtórzeniu.** Funkcje pomocnicze (np. w `tests/support/data.js`) wydzielamy
  dopiero wtedy, gdy ten sam kod jest potrzebny w kolejnym teście. Fikstur nie wprowadzamy przed etapem 15.
- **Page Object Model od etapu 8a.** Etap 8a przepina wszystkie istniejące testy E2E na Page Objecty.
  Od tego momentu każdy test E2E korzysta z Page Objectów: ekran, który ma już klasę, obsługujemy przez nią
  (w razie potrzeby dopisujemy do niej lokatory i akcje), a etap, który jako pierwszy testuje nowy ekran,
  tworzy dla niego klasę z tym, czego ten etap potrzebuje. Testów E2E nie piszemy już „najpierw płasko”.
  Testy API nie mają Page Objectów.
- **Page Object Model**: klasa zawiera lokatory i akcje, a asercje zostają w teście. Dzięki temu po teście
  nadal widać, co jest sprawdzane. Klasy trzymamy w `tests/pages/`. W klasie nie ma `expect` także
  w metodach akcji: np. status odpowiedzi `POST` sprawdza test, a nie metoda `create()`. Czekanie w akcji
  (`locator.waitFor()`) jest dozwolone tylko wtedy, gdy jest warunkiem wykonania akcji (np. pętla
  stronicowania, formularz zablokowany do czasu wczytania danych), a nie sprawdzeniem wymagania.
  Nasłuchiwanie sieci (`waitForRequest`, `waitForResponse`, `page.on('request')`, `page.route`) zostaje w teście.
- **Jeden zestaw pomocników.** Dane przygotowujemy wyłącznie przez `tests/support/data.js`. Nie mieszamy
  go z plikami legacy z `tests/fixtures/` i nie tworzymy drugiej wersji tej samej funkcji.

---

## Etap 0. Konfiguracja Playwright ✅ wykonany

> Uwaga: automatyczny start aplikacji przez `webServer` sprawdzimy w etapie 1, bo bez testów Playwright go nie uruchamia.

1. **Co robimy:**
   - W `playwright.config.js` ustawiamy:
     - `use.baseURL: 'http://localhost:5173'`;
     - `trace: 'retain-on-failure'` i `screenshot: 'only-on-failure'`;
     - `webServer` z `command: 'npm run dev'`, `url: 'http://localhost:5173'`,
       `reuseExistingServer: !process.env.CI`, `timeout: 120_000`.
   - Zastępujemy jeden projekt dwoma:
     - `api`: `testDir: './tests/api'`, bez przeglądarki;
     - `e2e`: `testDir: './tests/e2e'`, `...devices['Desktop Chrome']`.
   - Usuwamy `tests/example.spec.js`.
   - Do `package.json` dodajemy skrypty `test:api` (`playwright test --project=api`),
     `test:e2e` (`--project=e2e`) i `test:pw` (wszystko).
2. **Dlaczego teraz:** bez `baseURL` i automatycznego startu aplikacji każdy test musiałby sam o to dbać.
   Podział na projekty pozwala uruchamiać szybkie testy API osobno.
3. **Koniec, gdy:** `npx playwright test --list` działa bez błędów, a `npm run test:pw` sam uruchamia
   aplikację. Przy braku testów komunikat „No tests found” jest w porządku.

## Etap 1. Testy dymne

1. **Co robimy:**
   - `tests/api/health.spec.js`: `request.get('/api/health')` zwraca 200 i `{ status: 'ok' }`.
   - `tests/e2e/smoke.spec.js`: `page.goto('/tasks')` i widoczny przycisk `getByTestId('open-wizard-btn')`.
2. **Dlaczego teraz:** potwierdzamy, że konfiguracja, proxy `/api` i start serwera działają, zanim zaczniemy
   pisać prawdziwe testy.
3. **Koniec, gdy:** `npx playwright test --repeat-each=3` przechodzi trzy razy z rzędu.

## Etap 2. TC-06, scenariusz główny (API) ✅ wykonany
> Done 2026-12-16. Run: npx playwright test tests/api/tc06-bug-validation.spec.js --project=api → 1 passed. Regression: npm run test:pw → 3 passed.

1. **Co robimy:** tworzymy `tests/api/tc06-bug-validation.spec.js`. Wszystko piszemy w jednym teście,
   bez funkcji pomocniczych:
   - sufiks `Date.now()`;
   - `request.post('/api/tasks', { data })` i sprawdzenie statusu 400;
   - `expect(body.details).toContainEqual({ field: 'severity', message: 'bug tasks require a severity' })`;
   - `GET /api/tasks` i `expect(tasks.find(t => t.title === title)).toBeUndefined()`.
2. **Dlaczego teraz:** to najprostszy i najstabilniejszy przypadek. Uczy wzorca: unikalne dane,
   sprawdzanie przez „zawiera” i pełna równość tytułu.
3. **Koniec, gdy:** test przechodzi. Gdy na próbę zmienimy oczekiwany komunikat, test się wysypuje.

## Etap 3. TC-06, warianty ✅ wykonany
> Done 2026-12-16. Run: npx playwright test tests/api/tc06-bug-validation.spec.js --project=api → 7 passed. Regression: npm run test:pw → 9 passed.

1. **Co robimy:** w tym samym pliku tworzymy tablicę `cases` (`name`, `body`, `field`, `message`) z pięcioma
   wariantami z dokumentu. Pętla ``for (const c of cases) test(`TC-06: ${c.name}`, ...)`` generuje osobny
   test dla każdego wariantu. Wariant pozytywny (201, `severity: 'major'`) to osobny test.
2. **Dlaczego teraz:** to ten sam wzorzec co w etapie 2, a nowy przypadek dodaje się jednym wpisem w tablicy.
3. **Koniec, gdy:** w raporcie jest 7 testów TC-06 i wszystkie przechodzą.

## Etap 4. Wspólne funkcje do przygotowania danych ✅ wykonany
> Done 2026-12-16. Run: npx playwright test tests/api/tc06-bug-validation.spec.js --project=api → 7 passed. Regression: npm run test:pw → 9 passed.

1. **Co robimy:** tworzymy `tests/support/data.js` ze zwykłymi eksportowanymi funkcjami, bez klas
   i bez fikstur:
   - `uniqueSuffix()` zwraca `${Date.now()}-${random}`;
   - `createTask(request, overrides)` wysyła POST i sprawdza 201, zwraca zadanie;
   - `createUser(request, overrides)` tworzy użytkownika z unikalnym e-mailem, zwraca go;
   - `findTaskByTitle(request, title)` używa pełnej równości tytułu.
2. **Dlaczego teraz:** TC-07, TC-08 i TC-09 przygotowują dane przez API. To pierwszy moment, w którym ten sam
   kod pojawi się w trzech miejscach.
3. **Koniec, gdy:** test z etapu 2 korzysta z `uniqueSuffix` i `findTaskByTitle` i nadal przechodzi.

## Etap 5. Część API dla TC-07, TC-08 i TC-09 ✅ wykonany
> Done 2026-12-16. Run: npm run test:api -- --repeat-each=3 → 48 passed (npm run test:api → 16 passed). Regression: npm run test:pw → 17 passed.

1. **Co robimy:**
   - `tests/api/tc07-approval.spec.js`:
     - `createTask` z `requiresApproval: true, approver: 'manager-a'` zwraca `approvalStatus: 'pending'`;
     - `PUT /api/tasks/:id/approval` z `{ decision: 'approved', comment }` zwraca 200;
     - `GET` pokazuje `approvalStatus`, `approvalComment` i `approvalDecidedAt`;
     - wariant reject.
   - `tests/api/tc08-comments.spec.js`:
     - komentarz z treści 1001 znaków zwraca 400 z błędem na polu `content`;
     - treść z samych spacji zwraca 400;
     - poprawny komentarz zwraca 201 i `authorName` jako migawkę nazwy autora.
   - `tests/api/tc09-delete-user.spec.js`:
     - użytkownik z zadaniem `todo` przy `DELETE` dostaje 409 z `conflictingTasks`,
       a ten zawiera `{ id, title, status: 'todo' }`;
     - wariant `in-progress`;
     - po zmianie zadania na `done` `DELETE` zwraca 204, potem `GET` użytkownika zwraca 404,
       a zadanie traci `assigneeId`.
2. **Dlaczego teraz:** reguły biznesowe sprawdzamy szybko i stabilnie, zanim dojdzie UI. Gdy później padnie
   test E2E, od razu wiemy, czy problem jest w UI, czy w API.
3. **Koniec, gdy:** `npm run test:api` przechodzi w całości, także z `--repeat-each=3`.

## Etap 6. TC-01, pierwszy test E2E ✅ wykonany
> Done 2026-12-16. Run: npx playwright test tests/e2e/tc01-wizard.spec.js --project=e2e --repeat-each=5 → 20 passed. Regression: npm run test:pw → 21 passed.

1. **Co robimy:** tworzymy `tests/e2e/tc01-wizard.spec.js`. Cały scenariusz piszemy w teście, bez POM:
   - kliknięcie `open-wizard-btn`, potem `const dialog = page.getByRole('dialog')`;
   - tytuł wpisujemy przez `getByLabel`, priorytet ustawiamy przez
     `getByTestId('task-priority-select').selectOption('high')`;
   - `expect(getByTestId('high-priority-warning')).toHaveText(...)`;
   - dwa razy „Next →”, potem „Create task”, potem `expect(dialog).toBeHidden()`;
   - stan sprawdzamy przez `findTaskByTitle` (`status`, `priority`, `taskType`, `tags`...);
   - wariant z tytułem `ab` i spacjami wokół: komunikat widoczny, nagłówek kroku 1 nadal widoczny.
   - Krok 7 (karta na liście) odkładamy do etapu 7.
2. **Dlaczego teraz:** to najprostszy przepływ w UI i wzorzec dla kolejnych testów E2E (okno dialogowe,
   lokatory, sprawdzenie przez API).
3. **Koniec, gdy:** test przechodzi z `--repeat-each=5`.

## Etap 7. TC-02 i obsługa stronicowania ✅ wykonany
> Done 2026-12-16. Run: npx playwright test tests/e2e/tc01-wizard.spec.js tests/e2e/tc02-quick-add.spec.js --project=e2e --repeat-each=5 --workers=4 → 35 passed. Regression: npm run test:pw → 24 passed.

1. **Co robimy:**
   - Tworzymy `tests/e2e/tc02-quick-add.spec.js`: Quick Add, „Add task”, pole Title puste, sprawdzenie
     przez API, wariant `in-progress`, wariant z pustym tytułem.
   - Do szukania karty piszemy lokalną funkcję w pliku testu: `goto('/tasks?priority=low')`, potem pętla
     szuka karty po tytule. Jeśli karty nie ma, a przycisk następnej strony jest aktywny, przechodzi
     na kolejną stronę, maksymalnie 20 razy.
   - Gdy działa, przenosimy funkcję do `tests/support/ui.js` i dopisujemy krok 7 do TC-01 (`?priority=high`).
2. **Dlaczego teraz:** stronicowanie było głównym ryzykiem z przeglądu. Rozwiązujemy je raz, w jednym miejscu.
3. **Koniec, gdy:** TC-01 i TC-02 przechodzą z `--repeat-each=5 --workers=4`. Przy wielu równoległych
   testach rośnie liczba zadań, więc to właściwy sprawdzian stronicowania.

## Etap 8. TC-05, kreator z typem Bug ✅ wykonany
> Done 2026-12-16. Run: npx playwright test tests/e2e/tc05-wizard-bug.spec.js --project=e2e --repeat-each=3 → 15 passed. Regression: npm run test:pw → 29 passed.

1. **Co robimy:**
   - Tworzymy `tests/e2e/tc05-wizard-bug.spec.js` według kroków z dokumentu. Kod kreatora piszemy płasko,
     tak jak w TC-01 — powtórzenie usuniemy w etapie 8a.
   - Wariant Bug→Feature:
     `const req = page.waitForRequest(r => r.url().includes('/api/tasks') && r.method() === 'POST')`,
     potem `expect(req.postDataJSON()).not.toHaveProperty('severity')`.
   - Warianty Research: 0.5 i brak estymaty dają komunikat, 1 przepuszcza dalej.
2. **Dlaczego teraz:** korzysta z wzorca kreatora z etapu 6. Dochodzi jedna nowa technika: sprawdzanie
   treści wysłanego żądania.
3. **Koniec, gdy:** wszystkie warianty przechodzą z `--repeat-each=3`.

## Etap 8a. Page Objecty dla wszystkich istniejących testów E2E ✅ wykonany
> Done 2026-12-16. Run: npm run test:e2e -- --repeat-each=3 --workers=4 → 39 passed. Regression: npm run test:pw → 29 passed.

> Zastępuje wcześniejszy etap 8a („Page Object dla kreatora zadania”) i rozszerza go na wszystkie testy E2E
> (`smoke`, TC-01, TC-02, TC-05). Testy API (`tests/api/`) zostają bez zmian, bo nie mają UI.

1. **Co robimy:**
   - Przed zmianą zapisujemy wynik `npx playwright test --project=e2e --list` (do porównania liczby testów).
   - **Przepisujemy istniejący** (legacy) `tests/pages/TasksPage.js` (ekran `/tasks`). Lokatory oparte
     na rolach i etykietach zostawiamy. Docelowo klasa `TasksPage`:
     - konstruktor przyjmuje `page`; `goto(filters = {})` otwiera ``/tasks?${new URLSearchParams(filters)}``;
     - `newTaskButton` (`getByRole('button', { name: 'New Task' })`) i akcja `openWizard()` (tylko klik);
     - Quick Add: `quickAddToggle` („Quick Add”), `quickAddHideButton` („Hide Add”), pola przez
       `getByLabel(..., { exact: true })`: `quickAddTitle`, `quickAddDescription`, `quickAddStatus`,
       `quickAddPriority`, `quickAddDueDate`, `quickAddAssignee`, przycisk `quickAddSubmit` („Add task”);
       akcje `openQuickAdd()`, `fillQuickAdd({ title, description, status, priority, dueDate, assignee })`
       (wypełnia tylko podane pola, `status` i `priority` po etykiecie opcji) i `submitQuickAdd()` (tylko klik);
     - karty: `taskCard(title)` (artykuł z nagłówkiem o dokładnie tym tytule) i akcja
       `findTaskCard(title, filters)` przeniesiona z `tests/support/ui.js` bez zmiany logiki (otwiera listę
       z filtrami, przechodzi po stronach, maksymalnie 20, i zwraca lokator karty);
     - usuwamy `expect` z `quickAdd()` (metodę zastępują `fillQuickAdd` i `submitQuickAdd`);
       pola wyszukiwarki i zakładek z legacy usuwamy, dopiszą je etapy 9 i 10, gdy będą potrzebne.
   - **Przepisujemy istniejący** (legacy) `tests/pages/TaskWizard.js`. Docelowo klasa `TaskWizard`:
     - pole `dialog` (`page.getByRole('dialog', { name: /^Create task/ })`); pozostałe lokatory liczone od `dialog`;
     - pola przez `getByLabel`: `typeSelect` („Task type”), `titleInput` („Task title”), `descriptionInput`,
       `prioritySelect` („Priority”), `assigneeSelect` („Assign to”), `hoursInput` („Estimated time (hours)”),
       `dueDateInput`, `severitySelect` („Severity”), `tagsInput`;
     - `highPriorityWarning` przez `getByTestId('high-priority-warning')` (zamiast obecnego `getByText`
       z oczekiwanym tekstem, bo taki lokator czyni asercję `toHaveText` pustą), `summary` przez
       `getByTestId('wizard-summary')`, `validationMessage` przez `getByRole('alert')`, nagłówki kroków
       `step1Heading`, `step2Heading`, `step3Heading`;
     - przyciski `backButton` („← Back”), `cancelButton`, `nextButton` („Next →”) i `createButton`
       („Create task”, `exact: true`; obecne `submitButton` zmieniamy na `createButton`);
     - metody akcji `fillBasicInfo({ type, title, description, priority })` i `fillDetails({ assignee,
       estimatedHours, dueDate, severity, tags })` (wypełniają tylko podane pola), `next()`, `back()`, `create()`;
     - usuwamy `expect` z obecnej metody `submit()`; nowa `create()` tylko klika.
   - Przepisujemy testy:
     - `smoke.spec.js`: `tasksPage.goto()` i `expect(tasksPage.newTaskButton).toBeVisible()`;
     - `tc01-wizard.spec.js` i `tc05-wizard-bug.spec.js` na `TasksPage.openWizard()` i `TaskWizard`;
     - `tc02-quick-add.spec.js` na `TasksPage` (Quick Add i `findTaskCard`).
   - Bez zmian zostaje w testach: asercje (ostrzeżenie, komunikaty walidacji, zamknięcie okna, wartości pól,
     zawartość kart, sprawdzenia przez API), nasłuchiwanie sieci (`waitForRequest`, `waitForResponse`,
     `page.on('request')` w TC-02) oraz sprawdzenia nieobecności pól w Quick Add (`page.getByLabel('Task type')`
     itd. z `toHaveCount(0)`), bo Page Object nie opisuje elementów, których na ekranie nie ma.
     Asercje korzystają z lokatorów klasy, np. `expect(wizard.highPriorityWarning).toHaveText(...)`.
   - Usuwamy: `tests/support/ui.js` (funkcja trafiła do `TasksPage`), `tests/e2e/task-wizard.spec.js`
     (jego scenariusz w pełni pokrywa TC-01) i cały katalog `tests/fixtures/` (`test.js`, `TaskApi.js`, `testData.js`).
2. **Dlaczego teraz:** wszystkie istniejące testy E2E przechodzą, więc służą jako zabezpieczenie przy
   przepisywaniu. Kolejne etapy (9–13) mają od razu korzystać z Page Objectów, więc wzorzec i klasy dla
   ekranów, które już testujemy, muszą powstać przed nimi. Zmiana API `TaskWizard` zepsułaby
   `task-wizard.spec.js`, więc legacy usuwamy w tym samym etapie.
3. **Koniec, gdy:**
   - `npm run test:e2e -- --repeat-each=3 --workers=4` przechodzi (`--workers=4` jak w etapie 7,
     bo TC-02 sprawdza stronicowanie);
   - liczba testów w każdym z plików `smoke`, `tc01`, `tc02`, `tc05` jest taka sama jak przed zmianą,
     a łączna liczba testów w `npx playwright test --list` spada dokładnie o 1 (usunięty `task-wizard.spec.js`);
   - w plikach `tests/e2e/*.spec.js` nie ma lokatorów liczonych od `page` (`page.getBy...`) poza sprawdzeniami
     nieobecności pól w TC-02; lokatory zawartości karty (`card.getByText(...)`) liczone od zwróconej karty są dozwolone;
   - w `tests/pages/` nie ma importu `expect`; `tests/fixtures/` i `tests/support/ui.js` nie istnieją
     i nic ich nie importuje;
   - żadna asercja nie została usunięta ani osłabiona — porównujemy diff plików testów.

## Etap 9. TC-03, wyszukiwarka

1. **Co robimy:** tworzymy `tests/e2e/tc03-search.spec.js` z Page Objectami:
   - do `TasksPage` dopisujemy wyszukiwarkę: `searchInput` (`getByRole('combobox', { name: 'Search tasks' })`;
     pole ma też `data-testid="task-search-input"`, ale rola z nazwą ma pierwszeństwo), `searchResults`
     (`getByRole('listbox', { name: 'Search tasks' })`), `searchResult(title)` (opcja, której nazwa zaczyna się
     od tytułu, np. `/^Migrate invoices to new API <sufiks>,/`), `searchNoResults` (`getByTestId('search-no-results')`),
     `tab(name)` i akcje `search(query)`, `openTab(name)`;
   - tworzymy `tests/pages/TaskDetailsPage.js` (pierwszy test, który trafia na szczegóły zadania):
     na razie konstruktor, `goto(taskId)` i `heading` (nagłówek z tytułem zadania); etapy 11 i 12 ją rozbudują;
   - `createTask` z tytułem z sufiksem;
   - wpisanie zapytania `new api <sufiks>` przez `tasksPage.search(...)`;
   - po kliknięciu wyniku ``expect(page).toHaveURL(`/tasks/${task.id}`)``, `taskDetails.heading` z tytułem, pole puste;
   - warianty: strzałka w dół + Enter, Escape (`toHaveValue` z wpisanym tekstem, lista ukryta),
     brak wyników (`search-no-results`), zadanie `done` (tworzone przez API z `status: 'done'`),
     zakładka z filtrem (adres się nie zmienia).
2. **Dlaczego teraz:** wyszukiwarka to osobny element, a dane przygotowujemy już sprawdzonymi funkcjami.
3. **Koniec, gdy:** wszystkie warianty przechodzą z `--repeat-each=5`. Nie ma asercji na „Searching…”.
   W teście nie ma lokatorów liczonych od `page`, a w `tests/pages/` nie ma `expect`.

## Etap 10. TC-04, kontrola sieci

1. **Co robimy:** tworzymy `tests/e2e/tc04-search-min-length.spec.js`. Pole wyszukiwania obsługujemy przez
   `TasksPage` (`searchInput`, `search(query)`), a do klasy dopisujemy lokator podpowiedzi o minimalnej długości
   zapytania. Nasłuchiwanie żądań i `waitForTimeout` zostają w teście:
   - przed wpisywaniem
     `const urls = []; page.on('request', r => { if (r.url().includes('/api/tasks/search')) urls.push(r.url()) })`;
   - `fill('a')`, potem `waitForTimeout(500)` z komentarzem „debounce 300 ms”, potem
     `expect(urls).toHaveLength(0)` i widoczna podpowiedź;
   - to samo dla pustego pola i dla ` a `;
   - na końcu `fill('ab')` i `waitForResponse` dla search, potem `expect(urls).toHaveLength(1)`
     i adres zawiera `q=ab`;
   - wariant: spacje dopisane do `ab`, odczekanie 500 ms, nadal jedno żądanie.
2. **Dlaczego teraz:** to jedyny test, który świadomie czeka stały czas. Dodajemy go po ustabilizowaniu
   reszty, żeby było jasne, skąd mogą się brać ewentualne niestabilności.
3. **Koniec, gdy:** test przechodzi z `--repeat-each=10`.

## Etap 11. TC-07, zatwierdzanie w UI

1. **Co robimy:** tworzymy `tests/e2e/tc07-approval.spec.js` na `TaskDetailsPage` (z etapu 9).
   Rozbudowujemy klasę (to, co wcześniej robił osobny etap 12a):
   - przycisk `editButton` (`getByTestId('open-edit-task-btn')`) oraz lokatory okna edycji i akcja zmiany
     priorytetu potrzebne w wariancie z resetem;
   - grupa `approval` — zwykły obiekt z lokatorami liczonymi od `getByTestId('approval-section')`:
     `statusBadge`, `commentInput`, `approveButton`, `rejectButton`, `decidedAt`, `comment`, `notRequired`;
   - metody akcji `approve(comment)` i `reject(comment)` (wpisanie komentarza, jeśli podany, i klik).

   Scenariusz:
   - `createTask` z approvalem, potem `taskDetails.goto(id)`;
   - asercje na `approval-status-badge`, `approval-comment-input`, `approve-task-btn`;
   - po kliknięciu: odznaka „Approved”, widoczny `approval-decided-at` i komentarz,
     przycisk Approve ma liczbę 0;
   - sprawdzenie przez API;
   - wariant z opóźnieniem:
     `page.route('**/api/tasks/*/approval', async r => { await new Promise(res => setTimeout(res, 1000)); await r.continue(); })`,
     potem asercja, że przyciski są zablokowane i widać „Approving…” (`page.route` zostaje w teście,
     bo dotyczy tylko tego wariantu);
   - warianty Reject, `requiresApproval: false` (`approval-not-required`) i reset po edycji priorytetu
     w oknie edycji (`open-edit-task-btn`).
2. **Dlaczego teraz:** API zatwierdzania jest już sprawdzone w etapie 5, więc test UI może skupić się
   na prezentacji. Dochodzi nowa technika: przechwytywanie żądań przez `page.route`.
3. **Koniec, gdy:** wszystkie warianty przechodzą z `--repeat-each=5`, w tym wariant z opóźnieniem.
   W teście nie ma bezpośrednich lokatorów sekcji „Approval”, a w klasie nie ma `expect`. TC-03 nadal przechodzi.

## Etap 12. TC-08, komentarze w UI

1. **Co robimy:** tworzymy `tests/e2e/tc08-comments.spec.js` na `TaskDetailsPage`. Do klasy dopisujemy:
   - grupę `comments` — obiekt z lokatorami liczonymi od `getByTestId('comments-section')`:
     `authorSelect`, `contentInput`, `addButton`, `list`, `empty`, `formError`;
   - akcję `addComment({ authorName, content })` (czeka, aż `authorSelect` będzie aktywny, wybiera autora,
     wpisuje treść, klika „Add comment”). Czekanie na aktywny formularz jest warunkiem wykonania akcji
     (formularz jest zablokowany do czasu wczytania komentarzy), więc może zostać w klasie; mimo to test
     sprawdza `toBeEnabled()` przed pierwszą akcją, bo to osobne wymaganie.

   Scenariusz:
   - `createUser` i `createTask`, potem `taskDetails.goto(id)`;
   - `expect(getByTestId('comment-author-select')).toBeEnabled()` przed jakąkolwiek akcją;
   - widoczne `comments-empty`, autor wybrany przez `selectOption({ label })`;
   - po dodaniu: komentarz w `comments-list`, pole treści puste, autor nadal wybrany, adres bez zmian;
   - sprawdzenie przez API;
   - warianty: treść z samych spacji (`comment-form-error`), `<b>bold</b>` (`toContainText('<b>bold</b>')`),
     1001 znaków (`toHaveValue` o długości 1000).
2. **Dlaczego teraz:** sekcja jest niezależna od pozostałych, a dane przygotowujemy gotowymi funkcjami.
3. **Koniec, gdy:** wszystkie warianty przechodzą z `--repeat-each=5`. W teście nie ma bezpośrednich
   lokatorów sekcji „Comments”, a w klasie nie ma `expect`. TC-03 i TC-07 nadal przechodzą.

> Dawny etap 12a („Page Object dla szczegółów zadania”) został włączony do etapów 9, 11 i 12:
> `TaskDetailsPage` powstaje w etapie 9 i jest rozbudowywana na bieżąco.

## Etap 13. TC-09, usuwanie użytkownika w UI

1. **Co robimy:** tworzymy `tests/e2e/tc09-delete-user.spec.js` i nowy Page Object
   `tests/pages/UserDetailsPage.js` (pierwszy test ekranu szczegółów użytkownika):
   - klasa: `goto(userId)` (`/users/<userId>`), `heading`, `activeTasks` (sekcja „Active tasks”),
     `deleteButton` („Delete user” na stronie), `deleteDialog` (`page.getByRole('dialog')`) z lokatorami
     liczonymi od niego: `confirmDeleteButton` (`getByRole('button', { name: 'Delete user' })`), `cancelButton`,
     `viewDetailsLink` („View details”); akcje `requestDelete()`, `confirmDelete()`, `cancelDelete()` (tylko kliki);
   - `createUser` i `createTask` z `assigneeId`, potem `userDetails.goto(id)`;
   - zadanie widoczne w sekcji „Active tasks”;
   - kliknięcie przycisku „Delete user” na stronie, potem „Delete user” w oknie dialogowym;
   - po kliknięciu: okno widoczne, komunikat o aktywnych zadaniach, link „View details” z `href` do zadania;
   - Cancel, `page.reload()`, użytkownik widoczny, potem sprawdzenie przez API;
   - wariant sukcesu: zadanie przełączone przez API na `done`, usunięcie, adres `/users`,
     komunikat w `getByRole('status')`.
2. **Dlaczego teraz:** to ostatni przypadek. Korzysta z wszystkich wypracowanych wzorców (dane przez API,
   Page Object, okno dialogowe, sprawdzenie przez API).
3. **Koniec, gdy:** test przechodzi z `--repeat-each=5`. W teście nie ma lokatorów liczonych od `page`
   poza komunikatem w `getByRole('status')` po przejściu na `/users`, a w klasie nie ma `expect`.

## Etap 14. Sprawdzenie stabilności całego zestawu

1. **Co robimy:**
   - Uruchamiamy `npx playwright test --repeat-each=5 --workers=4` i naprawiamy każdy niestabilny test:
     zmieniamy lokator lub asercję, nie dokładamy ponownych prób ani sztucznego czekania.
   - Sprawdzamy uruchomienie po świeżym restarcie backendu oraz dwa uruchomienia z rzędu bez restartu.
   - Dopisujemy krótką sekcję „Testy Playwright” do README (jak uruchamiać, struktura katalogów
     `tests/api`, `tests/e2e`, `tests/pages`, `tests/support` oraz informacja, że `tests/fixtures`
     pojawi się dopiero, jeśli wprowadzi go etap 15; zasady pisania, w tym zasada „Page Object bez asercji”).
2. **Dlaczego teraz:** problemy z równoległością i z danymi, które przybywają w pamięci serwera,
   wychodzą dopiero przy pełnym zestawie.
3. **Koniec, gdy:** pięć uruchomień z rzędu jest zielonych, a czas całego zestawu jest zanotowany
   jako punkt odniesienia.

## Etap 15 (opcjonalny). Fikstury i dalsze porządki

1. **Co robimy:** porządkujemy kod tylko tam, gdzie widać faktyczne powtórzenia:
   - fikstury `test.extend` dla danych, np. `taskWithApproval` lub `userWithActiveTask`, jeśli ten sam kod
     przygotowania pojawia się w co najmniej trzech plikach; trzymamy je w `tests/fixtures/test.js`
     (katalog tworzymy od nowa, legacy usunęliśmy w etapie 8a), a funkcje z `tests/support/data.js`
     zostają jedynym miejscem tworzenia danych;
   - sprzątanie danych (fikstura z teardownem usuwającym utworzone zadania, jak w usuniętym legacy
     `TaskApi`) tylko wtedy, gdy etap 14 pokazał, że przyrost danych w pamięci serwera spowalnia
     lub destabilizuje testy;
   - fikstury udostępniające Page Objecty (`tasksPage`, `wizard`, `taskDetails`, `userDetails`), jeśli
     tworzenie `new TasksPage(page)` / `new TaskWizard(page)` / `new TaskDetailsPage(page)` powtarza się
     w wielu testach.
2. **Dlaczego teraz:** po 9 przypadkach widać, które powtórzenia są prawdziwe. Wcześniej abstrakcje
   byłyby zgadywaniem.
3. **Koniec, gdy:** liczba testów i wyniki są takie same jak przed zmianą, a duplikacja kodu przygotowania
   jest mniejsza.

---

**Kolejność w skrócie:** konfiguracja → testy dymne → wszystkie testy API (szybkie i stabilne) → pierwsze
testy E2E płasko (kreator, Quick Add) → przepięcie wszystkich testów E2E na Page Objecty po zielonych testach (8a)
→ kolejne testy E2E od razu z Page Objectami, od wyszukiwarki do tych z nowymi technikami (sieć,
przechwytywanie żądań) → stabilizacja → ewentualne porządki.
