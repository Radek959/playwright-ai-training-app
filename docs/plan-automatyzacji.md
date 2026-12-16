# Plan automatyzacji testów E2E i API (TC-01 – TC-09)

Źródła: [przypadki-testowe.md](przypadki-testowe.md), [dokumentacja-produktowa.md](dokumentacja-produktowa.md),
`server/src/swagger.json`.

## Stan wyjściowy repo

- `playwright.config.js` to domyślny szablon: bez `baseURL` i bez `webServer`. Jest tylko przykładowy `tests/example.spec.js`.
- Projekt używa JavaScript w trybie ESM (`"type": "module"`).
- Frontend działa na porcie 5173, API na 3001. Vite przekierowuje `/api` do API (proxy).
- W UI jest dużo `data-testid` (np. `open-wizard-btn`, `high-priority-warning`, `task-search-input`,
  `approve-task-btn`, `comment-author-select`).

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
- **Abstrakcje dopiero przy powtórzeniu.** Najpierw piszemy działający test płasko, a funkcję albo klasę
  wydzielamy dopiero wtedy, gdy ten sam kod jest potrzebny w kolejnym teście. Page Object Model
  wprowadzamy w etapach 8a i 12a, zawsze przepisując testy, które już przechodzą.
- **Page Object Model**: klasa zawiera lokatory i akcje, a asercje zostają w teście. Dzięki temu po teście
  nadal widać, co jest sprawdzane. Klasy trzymamy w `tests/pages/`.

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

## Etap 8a. Page Object dla kreatora zadania

1. **Co robimy:**
   - Tworzymy `tests/pages/TaskWizard.js` z klasą `TaskWizard`:
     - konstruktor przyjmuje `page`; pola z lokatorami: `dialog` (`page.getByRole('dialog')`),
       `titleInput`, `typeSelect`, `prioritySelect` (`getByTestId('task-priority-select')`),
       `highPriorityWarning` (`getByTestId('high-priority-warning')`), `severitySelect`
       (`getByTestId('task-severity-select')`), `hoursInput` (`getByTestId('task-hours-input')`),
       `assigneeSelect` (`getByTestId('task-assignee-select')`), przyciski `nextButton` i `createButton`;
       lokatory wewnątrz okna liczone od `dialog`;
     - metody akcji: `open()` (klik `open-wizard-btn`), `fillBasic({ title, type, priority })`
       (wypełnia tylko podane pola), `next()`, `create()`.
   - Klasa nie zawiera asercji ani `expect`. Wyjątek: `open()` może czekać, aż okno będzie widoczne
     (`await this.dialog.waitFor()`), bo to warunek wykonania akcji, a nie sprawdzenie wymagania.
   - Przepisujemy `tc01-wizard.spec.js` i `tc05-wizard-bug.spec.js` na `TaskWizard`. Asercje (ostrzeżenie,
     komunikaty walidacji, zamknięcie okna, sprawdzenia przez API, treść żądania) zostają w testach
     i korzystają z lokatorów udostępnionych przez klasę, np. `expect(wizard.highPriorityWarning).toHaveText(...)`.
   - Jeśli w etapie 8 pojawiła się funkcja `openWizard(page)` w `tests/support/ui.js`, usuwamy ją.
2. **Dlaczego teraz:** kreator jest pierwszym ekranem używanym w dwóch plikach testów (TC-01 i TC-05,
   razem z wariantami). Oba testy już przechodzą, więc służą jako zabezpieczenie przy przepisywaniu.
3. **Koniec, gdy:**
   - TC-01 i TC-05 przechodzą z `--repeat-each=3`, a liczba testów w raporcie jest taka sama jak przed zmianą;
   - w obu plikach testów nie ma już lokatorów pól kreatora (`getByTestId('task-...')`, „Next →”, „Create task”);
   - żadna asercja nie została usunięta ani osłabiona — porównujemy diff plików testów.

## Etap 9. TC-03, wyszukiwarka

1. **Co robimy:** tworzymy `tests/e2e/tc03-search.spec.js`:
   - `createTask` z tytułem z sufiksem;
   - wpisanie w `getByTestId('task-search-input')` zapytania `new api <sufiks>`;
   - wynik szukamy przez `page.getByRole('option', { name: /Migrate invoices to new API <sufiks>/ })`;
   - po kliknięciu ``expect(page).toHaveURL(`/tasks/${task.id}`)``, nagłówek z tytułem, pole puste;
   - warianty: strzałka w dół + Enter, Escape (`toHaveValue` z wpisanym tekstem, lista ukryta),
     brak wyników (`search-no-results`), zadanie `done` (tworzone przez API z `status: 'done'`),
     zakładka z filtrem (adres się nie zmienia).
2. **Dlaczego teraz:** wyszukiwarka to osobny element, a dane przygotowujemy już sprawdzonymi funkcjami.
3. **Koniec, gdy:** wszystkie warianty przechodzą z `--repeat-each=5`. Nie ma asercji na „Searching…”.

## Etap 10. TC-04, kontrola sieci

1. **Co robimy:** tworzymy `tests/e2e/tc04-search-min-length.spec.js`:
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

1. **Co robimy:** tworzymy `tests/e2e/tc07-approval.spec.js`. Kod piszemy płasko — Page Object dla
   szczegółów zadania powstanie w etapie 12a:
   - `createTask` z approvalem, potem `goto('/tasks/' + id)`;
   - asercje na `approval-status-badge`, `approval-comment-input`, `approve-task-btn`;
   - po kliknięciu: odznaka „Approved”, widoczny `approval-decided-at` i komentarz,
     przycisk Approve ma liczbę 0;
   - sprawdzenie przez API;
   - wariant z opóźnieniem:
     `page.route('**/api/tasks/*/approval', async r => { await new Promise(res => setTimeout(res, 1000)); await r.continue(); })`,
     potem asercja, że przyciski są zablokowane i widać „Approving…”;
   - warianty Reject, `requiresApproval: false` (`approval-not-required`) i reset po edycji priorytetu
     w oknie edycji (`open-edit-task-btn`).
2. **Dlaczego teraz:** API zatwierdzania jest już sprawdzone w etapie 5, więc test UI może skupić się
   na prezentacji. Dochodzi nowa technika: przechwytywanie żądań przez `page.route`.
3. **Koniec, gdy:** wszystkie warianty przechodzą z `--repeat-each=5`, w tym wariant z opóźnieniem.

## Etap 12. TC-08, komentarze w UI

1. **Co robimy:** tworzymy `tests/e2e/tc08-comments.spec.js`. Kod piszemy płasko, tak jak w TC-07:
   - `createUser` i `createTask`, potem `goto` na szczegóły zadania;
   - `expect(getByTestId('comment-author-select')).toBeEnabled()` przed jakąkolwiek akcją;
   - widoczne `comments-empty`, autor wybrany przez `selectOption({ label })`;
   - po dodaniu: komentarz w `comments-list`, pole treści puste, autor nadal wybrany, adres bez zmian;
   - sprawdzenie przez API;
   - warianty: treść z samych spacji (`comment-form-error`), `<b>bold</b>` (`toContainText('<b>bold</b>')`),
     1001 znaków (`toHaveValue` o długości 1000).
2. **Dlaczego teraz:** sekcja jest niezależna od pozostałych, a dane przygotowujemy gotowymi funkcjami.
3. **Koniec, gdy:** wszystkie warianty przechodzą z `--repeat-each=5`.

## Etap 12a. Page Object dla szczegółów zadania

1. **Co robimy:**
   - Tworzymy `tests/pages/TaskDetailsPage.js` z klasą `TaskDetailsPage`:
     - konstruktor przyjmuje `page`; metoda `goto(taskId)` otwiera `/tasks/<taskId>`;
     - pole `heading` (nagłówek z tytułem zadania) i przycisk `editButton` (`getByTestId('open-edit-task-btn')`);
     - grupa `approval` — zwykły obiekt z lokatorami liczonymi od `getByTestId('approval-section')`:
       `statusBadge`, `commentInput`, `approveButton`, `rejectButton`, `decidedAt`, `comment`, `notRequired`;
     - grupa `comments` — obiekt z lokatorami liczonymi od `getByTestId('comments-section')`:
       `authorSelect`, `contentInput`, `addButton`, `list`, `empty`, `formError`;
     - metody akcji: `approve(comment)`, `reject(comment)` (wpisanie komentarza, jeśli podany, i klik),
       `addComment({ authorName, content })` (czeka, aż `authorSelect` będzie aktywny, wybiera autora,
       wpisuje treść, klika „Add comment”).
   - Klasa nie zawiera asercji. Czekanie na aktywny formularz w `addComment` jest warunkiem wykonania akcji
     (formularz jest zablokowany do czasu wczytania komentarzy), więc może zostać w klasie.
   - Przepisujemy `tc07-approval.spec.js` i `tc08-comments.spec.js` na `TaskDetailsPage`. Asercje
     (odznaki, zablokowane przyciski w wariancie z opóźnieniem, treść listy, stan formularza, adres,
     sprawdzenia przez API) zostają w testach. Przechwytywanie żądań (`page.route`) też zostaje w teście,
     bo dotyczy tylko jednego wariantu.
   - W TC-03 asercję nagłówka po przejściu z wyszukiwarki zmieniamy na `TaskDetailsPage.heading`.
2. **Dlaczego teraz:** widok szczegółów zadania jest używany w trzech plikach testów (TC-03, TC-07, TC-08).
   Dwa z nich intensywnie z niego korzystają i już przechodzą, więc służą jako zabezpieczenie przy przepisywaniu.
3. **Koniec, gdy:**
   - TC-03, TC-07 i TC-08 przechodzą z `--repeat-each=3`, a liczba testów w raporcie jest taka sama jak przed zmianą;
   - w plikach TC-07 i TC-08 nie ma już bezpośrednich lokatorów sekcji „Approval” i „Comments”;
   - żadna asercja nie została usunięta ani osłabiona — porównujemy diff plików testów.

## Etap 13. TC-09, usuwanie użytkownika w UI

1. **Co robimy:** tworzymy `tests/e2e/tc09-delete-user.spec.js`. Bez Page Object, bo ekran szczegółów
   użytkownika jest używany tylko w tym przypadku:
   - `createUser` i `createTask` z `assigneeId`, potem `goto('/users/' + id)`;
   - zadanie widoczne w sekcji „Active tasks”;
   - kliknięcie przycisku „Delete user” na stronie, potem `const dialog = page.getByRole('dialog')`
     i `dialog.getByRole('button', { name: 'Delete user' })`;
   - po kliknięciu: okno widoczne, komunikat o aktywnych zadaniach, link „View details” z `href` do zadania;
   - Cancel, `page.reload()`, użytkownik widoczny, potem sprawdzenie przez API;
   - wariant sukcesu: zadanie przełączone przez API na `done`, usunięcie, adres `/users`,
     komunikat w `getByRole('status')`.
2. **Dlaczego teraz:** to ostatni przypadek. Korzysta z wszystkich wypracowanych wzorców (dane przez API,
   okno dialogowe, sprawdzenie przez API).
3. **Koniec, gdy:** test przechodzi z `--repeat-each=5`.

## Etap 14. Sprawdzenie stabilności całego zestawu

1. **Co robimy:**
   - Uruchamiamy `npx playwright test --repeat-each=5 --workers=4` i naprawiamy każdy niestabilny test:
     zmieniamy lokator lub asercję, nie dokładamy ponownych prób ani sztucznego czekania.
   - Sprawdzamy uruchomienie po świeżym restarcie backendu oraz dwa uruchomienia z rzędu bez restartu.
   - Dopisujemy krótką sekcję „Testy Playwright” do README (jak uruchamiać, struktura katalogów
     `tests/api`, `tests/e2e`, `tests/pages`, `tests/support`, zasady pisania, w tym zasada
     „Page Object bez asercji”).
2. **Dlaczego teraz:** problemy z równoległością i z danymi, które przybywają w pamięci serwera,
   wychodzą dopiero przy pełnym zestawie.
3. **Koniec, gdy:** pięć uruchomień z rzędu jest zielonych, a czas całego zestawu jest zanotowany
   jako punkt odniesienia.

## Etap 15 (opcjonalny). Fikstury i dalsze porządki

1. **Co robimy:** porządkujemy kod tylko tam, gdzie widać faktyczne powtórzenia:
   - fikstury `test.extend` dla danych, np. `taskWithApproval` lub `userWithActiveTask`, jeśli ten sam kod
     przygotowania pojawia się w co najmniej trzech plikach;
   - fikstury udostępniające Page Objecty (`wizard`, `taskDetails`), jeśli tworzenie
     `new TaskWizard(page)` / `new TaskDetailsPage(page)` powtarza się w wielu testach;
   - Page Object dla listy zadań (Quick Add, filtry, stronicowanie z `tests/support/ui.js`) dopiero wtedy,
     gdy kolejne przypadki będą korzystać z tego ekranu.
2. **Dlaczego teraz:** po 9 przypadkach widać, które powtórzenia są prawdziwe. Wcześniej abstrakcje
   byłyby zgadywaniem.
3. **Koniec, gdy:** liczba testów i wyniki są takie same jak przed zmianą, a duplikacja kodu przygotowania
   jest mniejsza.

---

**Kolejność w skrócie:** konfiguracja → testy dymne → wszystkie testy API (szybkie i stabilne) → testy E2E
od najprostszego (kreator) do tych z nowymi technikami (sieć, przechwytywanie żądań), z wydzieleniem
Page Objectów po zielonych testach (8a: kreator, 12a: szczegóły zadania) → stabilizacja → ewentualne porządki.
