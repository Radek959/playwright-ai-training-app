# Przypadki testowe — wersja poprawiona (TC-01 – TC-09)

Źródło: przypadki od zespołu testów manualnych (`przypadki_testowe.pdf`), poprawione po przeglądzie
zgodności z [dokumentacja-produktowa.md](dokumentacja-produktowa.md) i pod kątem stabilnej automatyzacji.
Każdy przypadek kończy się sekcją „Zmiany względem wersji pierwotnej”.

TC-10 i TC-11 nie są tu ujęte: TC-10 wymaga wyjaśnienia z zespołem lub autorem dokumentacji,
a TC-11 trzeba najpierw doprecyzować.

## Lista

| ID | Tytuł | Poziom | Priorytet |
|---|---|---|---|
| TC-01 | Utworzenie zadania przez kreator | E2E + API | wysoki |
| TC-02 | Szybkie dodawanie zadania | E2E + API | wysoki |
| TC-03 | Wyszukiwanie zadania i przejście do szczegółów | E2E | wysoki |
| TC-04 | Zbyt krótkie zapytanie w wyszukiwarce | E2E (sieć) | średni |
| TC-05 | Kreator — zadanie typu Bug wymaga severity | E2E + API | średni |
| TC-06 | Walidacja zadania typu bug | API | wysoki |
| TC-07 | Zatwierdzenie zadania w widoku szczegółów | E2E + API | wysoki |
| TC-08 | Dodanie komentarza do zadania | E2E + API | średni |
| TC-09 | Usunięcie użytkownika z aktywnym zadaniem | E2E + API | wysoki |

## Zasady wspólne

- **Dane w pamięci.** Aplikacja nie ma bazy danych. Restart backendu przywraca dane startowe (sekcja 9).
  Testy nie mogą zakładać pustego stanu ani polegać na kolejności uruchomienia.
- **Unikalne dane.** Każdy tytuł zadania, nazwa i e-mail użytkownika dostają unikalny sufiks,
  np. `Prepare release notes <sufiks>`, gdzie `<sufiks>` to znacznik czasu lub losowy identyfikator.
  Dzięki temu testy nie kolidują przy ponownym uruchomieniu ani między sobą
  (np. TC-05 i TC-06 używają podobnych tytułów).
- **Porównywanie tytułów.** Zadanie wyszukane w `GET /api/tasks` sprawdzamy przez **pełną równość**
  tytułu, nigdy przez „zawiera”.
- **Przygotowanie danych przez API.** Warunki wstępne (zadania, użytkownicy, proces zatwierdzania)
  tworzymy przez `POST /api/tasks` / `POST /api/users` przed testem, osobno dla każdego testu.
  Nie korzystamy z rekordów z danych startowych, bo inne testy mogą je zmieniać.
- **Stany przejściowe** („Searching…”, „Approving…”, „Adding…”) sprawdzamy tylko wtedy, gdy test
  celowo opóźnia odpowiedź API (przechwycenie żądania). W pozostałych przypadkach ich nie sprawdzamy.
- **Paginacja zakładki Active** — 5 zadań na stronę (sekcja 6.1). Nowe zadanie nie musi być na
  pierwszej stronie. Zapis zawsze potwierdzamy przez API; obecność karty w UI — po zawężeniu filtrów
  i, w razie potrzeby, przejściu przez kolejne strony.
- **Komunikaty UI spoza dokumentacji.** Część komunikatów (oznaczonych w przypadkach) nie występuje
  w dokumentacji produktowej, tylko w kodzie klienta. Należy je potwierdzić z zespołem i dopisać
  do dokumentacji.

---

## TC-01: Utworzenie zadania przez kreator

- **Obszar:** zadania / kreator (New Task)
- **Poziom:** E2E (akcja w UI) + API (sprawdzenie zapisu)
- **Priorytet:** wysoki
- **Źródło:** dokumentacja-produktowa.md, sekcje 1.1, 6.1, 7.1

### Warunki wstępne

- Aplikacja (frontend i backend) uruchomiona.
- Otwarty widok `/tasks`, zakładka Active.

### Dane testowe

| Pole | Wartość |
|---|---|
| Tytuł | `Prepare release notes <sufiks>` |
| Typ | Feature (domyślny) |
| Priorytet | High |
| Osoba przypisana | brak („-- unassigned --”) |
| Termin, estymata, tagi, zależności, approval | brak |

### Kroki i oczekiwany rezultat

| # | Krok | Oczekiwany rezultat |
|---|---|---|
| 1 | Kliknij „New Task”. | Otwiera się okno „Create task” na kroku 1 (Basic information). Typ zadania ma domyślnie wartość Feature. |
| 2 | Wpisz tytuł, w polu Priority wybierz High. | Pod priorytetem widoczne ostrzeżenie „High priority tasks should be completed within 24h”. |
| 3 | Kliknij „Next →”. | Krok 2 (Assignment and details). Osoba przypisana: „-- unassigned --”. |
| 4 | Nie zmieniaj pól, kliknij „Next →”. | Krok 3 (Summary) pokazuje wpisany tytuł i priorytet high. |
| 5 | Kliknij „Create task”. | Okno się zamyka (zamyka się tylko przy sukcesie zapisu). |
| 6 | Wywołaj `GET /api/tasks` i znajdź zadanie o dokładnie tym tytule. | Dokładnie jedno takie zadanie: `status: "todo"`, `priority: "high"`, `taskType: "feature"`, brak `assigneeId` i `dueDate`, `tags: []`, `dependencies: []`, `requiresApproval: false`. |
| 7 | Na zakładce Active ustaw filtr Priority: High; jeśli karty nie ma na bieżącej stronie, przechodź na kolejne strony. | Karta zadania z tytułem i znacznikiem „P: high”. |

### Oczekiwany rezultat końcowy

- Zadanie zapisane w systemie z `status: "todo"` i `priority: "high"`, bez osoby przypisanej.
- Zadanie widoczne na liście Active.

### Warianty

| Wariant | Oczekiwany rezultat |
|---|---|
| Tytuł `ab` (2 znaki) | Komunikat „Title must be at least 3 characters”, kreator nie przechodzi do kroku 2. |
| Tytuł `   ab   ` (spacje wokół) | Ten sam komunikat — liczy się długość po przycięciu spacji. |
| Priorytet Medium | Brak ostrzeżenia o 24h. |

### Poza zakresem

Zależności, tagi, approval — osobne przypadki.

### Uwagi dla automatyzacji

- Tekst ostrzeżenia sprawdzamy dokładnie: „within 24h” (bez spacji przed „h”).
- Znacznik „P: high” i komunikat „Title must be at least 3 characters” nie są opisane w dokumentacji
  (pochodzą z UI) — do potwierdzenia.

### Zmiany względem wersji pierwotnej

- Dodano krok weryfikacji przez API (wcześniej tylko w rezultacie końcowym) z pełnym oczekiwanym stanem pól.
- Krok sprawdzenia karty uwzględnia paginację Active (5 na stronę) — zawężenie filtrem i przejście po stronach.
- Poprawiono tekst ostrzeżenia na „within 24h” (zgodnie z sekcją 7.1).

---

## TC-02: Szybkie dodawanie zadania

- **Obszar:** zadania / Quick Add
- **Poziom:** E2E (akcja w UI) + API (sprawdzenie zapisu)
- **Priorytet:** wysoki
- **Źródło:** dokumentacja-produktowa.md, sekcje 2.1, 6.1, 7.2

### Warunki wstępne

- Otwarty widok `/tasks`, zakładka Active.

### Dane testowe

| Pole | Wartość |
|---|---|
| Tytuł | `Book a meeting room <sufiks>` |
| Opis | `Room for the sprint review` |
| Status | To Do |
| Priorytet | Low |
| Termin, osoba przypisana | brak |

### Kroki i oczekiwany rezultat

| # | Krok | Oczekiwany rezultat |
|---|---|---|
| 1 | Kliknij „Quick Add”. | Pojawia się formularz z polami: Title, Description, Status, Priority, Due date, Assignee. Brak pól typu, severity, estymaty, tagów, zależności i approval. |
| 2 | Wpisz tytuł i opis, ustaw status To Do i priorytet Low. | Pola mają wpisane wartości. |
| 3 | Kliknij „Add task”. | Formularz jest gotowy do kolejnego zadania: pole Title jest puste. |
| 4 | Wywołaj `GET /api/tasks` i znajdź zadanie o dokładnie tym tytule. | Dokładnie jedno takie zadanie: `description` = podany opis, `status: "todo"`, `priority: "low"`, brak `taskType`, `severity`, `estimatedHours`, `approver`; `tags: []`, `dependencies: []`, `requiresApproval: false` (wartości domyślne backendu). |
| 5 | Na zakładce Active ustaw filtr Priority: Low; jeśli karty nie ma na bieżącej stronie, przechodź na kolejne strony. | Karta ma tytuł, opis i znacznik „P: low”. |

### Oczekiwany rezultat końcowy

- Zadanie zapisane z polami z formularza Quick Add.
- Pola, których Quick Add nie obsługuje, są nieustawione albo mają wartości domyślne backendu (sekcja 2.1).

### Warianty

| Wariant | Oczekiwany rezultat |
|---|---|
| Status In Progress | Zadanie zapisane z `status: "in-progress"`, widoczne na liście Active (Active pokazuje wszystko poza `done`). |
| Pusty tytuł | Zadanie nie powstaje — brak nowego zadania w `GET /api/tasks`; widoczny komunikat walidacji. Dokładna treść komunikatu do ustalenia (brak w dokumentacji). |

### Uwagi dla automatyzacji

- Czyszczenie pola Title po zapisie (krok 3) nie jest opisane w dokumentacji — do potwierdzenia z zespołem.
- Nie zakładamy, że nowa karta jest na pierwszej stronie Active.

### Zmiany względem wersji pierwotnej

- Unikalny sufiks w tytule wprost w danych testowych.
- Rezultat „bez tagów i zależności” zastąpiony precyzyjnym stanem: `tags: []`, `dependencies: []`, `requiresApproval: false`.
- Dodano weryfikację zapisu przez API (status, priorytet, opis).
- Paginację przeniesiono z „poza zakresem” do kroków (filtr + przejście po stronach).
- W wariancie „pusty tytuł” dopisano sposób sprawdzenia i brakujący komunikat jako otwartą kwestię.

---

## TC-03: Wyszukiwanie zadania i przejście do szczegółów

- **Obszar:** zadania / wyszukiwarka
- **Poziom:** E2E
- **Priorytet:** wysoki
- **Źródło:** dokumentacja-produktowa.md, sekcja 4 (w tym „Zachowanie widgetu wyszukiwania w UI”), 6.6

### Warunki wstępne

- Przez `POST /api/tasks` utworzone zadanie: `title: "Migrate invoices to new API <sufiks>"`, `status: "todo"`.
  Zadania nie ma w danych startowych.
- Otwarty widok `/tasks`.

### Dane testowe

- Zapytanie: `new api <sufiks>` — ciągły fragment tytułu zapisany małymi literami.
  Sufiks sprawia, że dopasowanie jest jednoznaczne (wynik jest ograniczony do 10 zadań),
  a małe litery sprawdzają brak rozróżniania wielkości liter.

### Kroki i oczekiwany rezultat

| # | Krok | Oczekiwany rezultat |
|---|---|---|
| 1 | Wpisz zapytanie w pole „Search tasks”. | Po chwili rozwija się lista wyników. |
| 2 | Sprawdź listę wyników. | Zadanie „Migrate invoices to new API <sufiks>” jest na liście. |
| 3 | Kliknij ten wynik. | Otwiera się widok szczegółów `/tasks/<id utworzonego zadania>`. Nie otwiera się modal edycji. |
| 4 | Sprawdź nagłówek i wyszukiwarkę. | Nagłówek pokazuje tytuł zadania. Lista wyników zamknięta, pole wyszukiwania puste. |

### Oczekiwany rezultat końcowy

- Użytkownik trafia do szczegółów właściwego zadania.
- Wyszukiwarka nie filtruje listy zadań na stronie ani nie zmienia adresu `/tasks` (sekcja 6.9).

### Warianty

| Wariant | Oczekiwany rezultat |
|---|---|
| Nawigacja klawiaturą: strzałka w dół + Enter | Ten sam rezultat co kliknięcie. |
| Escape przy otwartej liście | Lista się zamyka, wpisany tekst zostaje. |
| Zapytanie bez wyników (np. unikalny losowy ciąg) | Komunikat „No results for …”. |
| Zadanie ze statusem `done` | Też jest wyszukiwane. |
| Wpisanie zapytania na zakładce Active z ustawionym filtrem | Filtry i lista pozostają bez zmian. |

### Poza zakresem

Kolejność wyników i limit 10 — testowane na poziomie API.

### Uwagi dla automatyzacji

- Stan „Searching…” jest przejściowy — nie sprawdzamy go w tym przypadku.
- Wyniki wybieramy po roli `option` i pełnym tytule (nazwa dostępna wyniku zawiera tytuł, status i priorytet).

### Zmiany względem wersji pierwotnej

- Warunek wstępny mówi wprost, jak przygotować zadanie (przez API, z sufiksem) — nie ma go w danych startowych.
- Zapytanie zawiera sufiks, żeby wynik był jednoznaczny przy limicie 10.
- Usunięto oczekiwanie „może być widoczne Searching…” (niedeterministyczne).
- Dodano wariant potwierdzający, że wyszukiwarka nie zmienia filtrów listy.

---

## TC-04: Zbyt krótkie zapytanie w wyszukiwarce

- **Obszar:** zadania / wyszukiwarka
- **Poziom:** E2E z kontrolą ruchu sieciowego
- **Priorytet:** średni
- **Źródło:** dokumentacja-produktowa.md, sekcja 4

### Warunki wstępne

- Otwarty widok `/tasks`.
- Włączone nasłuchiwanie żądań do `/api/tasks/search` (licznik żądań).

### Dane testowe

- Zapytania: `a`, ` a ` (spacja, litera, spacja), `ab`.

### Kroki i oczekiwany rezultat

| # | Krok | Oczekiwany rezultat |
|---|---|---|
| 1 | Wpisz `a` w pole „Search tasks”. | Widoczna podpowiedź „Type at least 2 characters to start searching”. |
| 2 | Odczekaj co najmniej 500 ms (więcej niż debounce 300 ms). | Licznik żądań do `/api/tasks/search` = 0. |
| 3 | Wyczyść pole i odczekaj co najmniej 500 ms. | Licznik = 0 (puste zapytanie nie wysyła żądania). |
| 4 | Wpisz ` a ` i odczekaj co najmniej 500 ms. | Ta sama podpowiedź, licznik = 0 (liczy się długość po przycięciu). |
| 5 | Wyczyść pole, wpisz `ab` i poczekaj na odpowiedź wyszukiwania. | Podpowiedź znika, wysłane dokładnie jedno żądanie z `q=ab`. |

### Oczekiwany rezultat końcowy

- Dla zapytań krótszych niż 2 znaki po przycięciu UI nie odpytuje API i pokazuje podpowiedź.

### Warianty

| Wariant | Oczekiwany rezultat |
|---|---|
| Do wpisanego `ab` dopisz spacje na końcu | Brak kolejnego żądania (sekcja 4: skrajne spacje nie wysyłają nowego zapytania). |

### Uwagi dla automatyzacji

- „Nie wysłano żądania” sprawdzamy na poziomie sieci, nie tylko na ekranie.
- Kroki 2–4 wymagają stałego odczekania — test jest z natury wolniejszy; 500 ms daje zapas nad 300 ms debounce.
- W kroku 5 „dokładnie jedno żądanie” zależy od debounce: przy wpisywaniu znak po znaku pierwszy znak
  `a` nie wysyła żądania, więc powstaje tylko żądanie dla `ab`.

### Zmiany względem wersji pierwotnej

- Wydzielono dane testowe.
- Dodano jawne czyszczenie pola przed kolejnymi zapytaniami (wcześniej pole zawierało ` a ` przed wpisaniem `ab`).
- Dodano krok z pustym polem i wariant ze skrajnymi spacjami (oba opisane w sekcji 4).
- Ustalono konkretny czas oczekiwania (500 ms).

---

## TC-05: Kreator — zadanie typu Bug wymaga severity

- **Obszar:** zadania / kreator
- **Poziom:** E2E (akcja w UI) + API (sprawdzenie zapisu)
- **Priorytet:** średni
- **Źródło:** dokumentacja-produktowa.md, sekcje 3 i 7.1

### Warunki wstępne

- Otwarty widok `/tasks`.

### Dane testowe

| Pole | Wartość |
|---|---|
| Typ | Bug |
| Tytuł | `Checkout crashes on save <sufiks>` |
| Priorytet | Medium |
| Severity | Major |

### Kroki i oczekiwany rezultat

| # | Krok | Oczekiwany rezultat |
|---|---|---|
| 1 | Kliknij „New Task”, wybierz typ Bug, wpisz tytuł, wybierz priorytet Medium. | Krok 1 wypełniony. |
| 2 | Kliknij „Next →”. | Krok 2 zawiera pole Severity (pojawia się tylko dla typu Bug). |
| 3 | Nie wybieraj severity, kliknij „Next →”. | Kreator zostaje na kroku 2, komunikat „Bugs require a severity level”. |
| 4 | Wybierz severity Major, kliknij „Next →”. | Podsumowanie pokazuje typ bug i severity major. |
| 5 | Kliknij „Create task”. | Okno się zamyka. |
| 6 | Wywołaj `GET /api/tasks` i znajdź zadanie o dokładnie tym tytule. | `taskType: "bug"`, `severity: "major"`, `priority: "medium"`, `status: "todo"`. |

### Oczekiwany rezultat końcowy

- Kreator nie pozwala przejść dalej bez severity dla typu Bug.
- Zadanie zapisane z `taskType: "bug"` i `severity: "major"`.

### Warianty

| Wariant | Oczekiwany rezultat |
|---|---|
| Typ Bug, wybór severity, potem zmiana typu na Feature i utworzenie zadania | Treść żądania `POST /api/tasks` nie zawiera `severity`; zapisane zadanie nie ma `severity` (sekcja 7.1). |
| Typ Research bez estymaty | Kreator zostaje na kroku 2, komunikat „Research tasks require a time estimate of at least 1 hour”. |
| Typ Research z estymatą 0.5 | Ten sam komunikat. |
| Typ Research z estymatą 1 | Przejście do podsumowania. |

### Uwagi dla automatyzacji

- Komunikaty „Bugs require a severity level” i „Research tasks require a time estimate of at least 1 hour”
  nie są opisane w dokumentacji (sekcja 3 podaje tylko komunikaty API) — do potwierdzenia i dopisania.
- Pierwszy wariant wymaga przechwycenia żądania `POST /api/tasks` i sprawdzenia jego treści.

### Zmiany względem wersji pierwotnej

- Dodano unikalny sufiks do tytułu (tytuł kolidował z TC-06).
- Dodano krok 6 i rezultat końcowy — wcześniej nie było wiadomo, jak sprawdzić „zapisane z severity major”.
- Doprecyzowano wariant Bug→Feature (sprawdzenie treści żądania) i dodano wariant graniczny Research = 1.

---

## TC-06: Walidacja zadania typu bug (API)

- **Obszar:** API / tworzenie zadania
- **Poziom:** API
- **Priorytet:** wysoki
- **Źródło:** dokumentacja-produktowa.md, sekcje 2.1 i 3; `server/src/swagger.json`, `TaskCreateInput`

### Warunki wstępne

- API dostępne pod `/api`.

### Dane testowe

- Tytuł: `Checkout crashes <sufiks>`.
- Treść żądania: `{ "title": "Checkout crashes <sufiks>", "taskType": "bug" }` (bez `severity`).

### Kroki i oczekiwany rezultat

| # | Krok | Oczekiwany rezultat |
|---|---|---|
| 1 | `POST /api/tasks` z treścią z danych testowych. | Status `400`. |
| 2 | Sprawdź treść odpowiedzi. | `error: "Validation failed"`; tablica `details` **zawiera** wpis `{ "field": "severity", "message": "bug tasks require a severity" }`. |
| 3 | `GET /api/tasks` i znajdź zadanie o dokładnie tym tytule. | Brak takiego zadania — nie zostało utworzone. |

### Oczekiwany rezultat końcowy

- API odrzuca zadanie typu bug bez severity i niczego nie zapisuje.

### Warianty

Każdy wariant: `POST /api/tasks`, oczekiwany status `400`, `details` zawiera wskazany wpis, zadanie nie powstaje.

| Treść żądania (oprócz unikalnego tytułu) | Pole | Komunikat |
|---|---|---|
| `"taskType": "bug", "severity": null` | `severity` | `bug tasks require a severity` |
| `"taskType": "research", "estimatedHours": 0.5` | `estimatedHours` | `research tasks require estimatedHours >= 1` |
| `"priority": "high", "estimatedHours": 30` | `estimatedHours` | `high priority tasks cannot exceed 24 estimated hours` |
| `"requiresApproval": true` (bez `approver`) | `approver` | `requiresApproval requires an approver` |
| `"title": "ab"` | `title` | `title must be at least 3 characters` |

Wariant pozytywny: `"taskType": "bug", "severity": "major"` → `201`, odpowiedź zawiera `id` i `severity: "major"`.

### Uwagi dla automatyzacji

- `details` może zawierać kilka błędów naraz (sekcja 2.1) — sprawdzamy „zawiera”, nie „równa się”.
- Komunikaty dla `approver` i `title` nie są podane w dokumentacji (są w backendzie,
  `server/src/validation.ts`) — do dopisania w dokumentacji.

### Zmiany względem wersji pierwotnej

- Unikalny tytuł i sprawdzanie pełnej równości tytułu (wcześniej „Checkout crashes” pasowało też do zadania z TC-05).
- Doprecyzowano, że `details` ma **zawierać** wpis.
- Warianty zebrane w tabelę z jednolitym oczekiwanym rezultatem; dodano wariant `severity: null` (sekcja 2.4) i wariant pozytywny.

---

## TC-07: Zatwierdzenie zadania w widoku szczegółów

- **Obszar:** zadania / proces zatwierdzania
- **Poziom:** E2E (akcja w UI) + API (sprawdzenie stanu)
- **Priorytet:** wysoki
- **Źródło:** dokumentacja-produktowa.md, sekcje 2.7 i 6.6 (podsekcja „Approval”)

### Warunki wstępne

- Przez `POST /api/tasks` utworzone zadanie:
  `{ "title": "Approval flow <sufiks>", "requiresApproval": true, "approver": "manager-a" }`.
  Odpowiedź zawiera `approvalStatus: "pending"`.
- Zadanie tworzone osobno dla każdego testu — decyzji nie da się cofnąć bez edycji zadania.

### Dane testowe

- Komentarz decyzji: `Scope agreed with the team`.

### Kroki i oczekiwany rezultat

| # | Krok | Oczekiwany rezultat |
|---|---|---|
| 1 | Otwórz `/tasks/<id>`. | Sekcja „Approval”: odznaka „Pending approval”, approver „Manager A (manager-a)”, pole komentarza, przyciski „Approve” i „Reject”. |
| 2 | Wpisz komentarz. | Pole komentarza ma wpisany tekst. |
| 3 | Kliknij „Approve”. | Wysłane żądanie `PUT /api/tasks/<id>/approval` z `decision: "approved"` i komentarzem; odpowiedź `200`. |
| 4 | Sprawdź sekcję po zapisie. | Odznaka „Approved” (`role="status"`), widoczne „Decided at” i komentarz. Brak przycisków „Approve” i „Reject”. |
| 5 | `GET /api/tasks/<id>`. | `approvalStatus: "approved"`, ustawione `approvalDecidedAt`, `approvalComment: "Scope agreed with the team"`. |

### Oczekiwany rezultat końcowy

- Decyzja zapisana w API i odzwierciedlona w UI; decyzji końcowej nie da się zmienić z poziomu sekcji „Approval”.

### Warianty

| Wariant | Oczekiwany rezultat |
|---|---|
| „Reject” zamiast „Approve” | Odznaka „Rejected”; w API `approvalStatus: "rejected"`. |
| Zadanie z `requiresApproval: false` | Sekcja pokazuje tylko „Approval not required”, brak przycisków. |
| Po zatwierdzeniu zmiana priorytetu w modalu edycji („Edit task”) | Sekcja od razu pokazuje „Pending approval”, adres bez zmian; w API `approvalStatus: "pending"`, brak `approvalComment` i `approvalDecidedAt` (sekcja 2.7). |
| Opóźniona odpowiedź API (przechwycenie żądania) | W trakcie zapisu oba przyciski zablokowane, „Approve” pokazuje „Approving…”, komentarz nie jest czyszczony. |

### Uwagi dla automatyzacji

- Stan „Approving…” jest przejściowy — sprawdzamy go tylko w wariancie z opóźnioną odpowiedzią.
- Dokładny format „Manager A (manager-a)” nie jest opisany w dokumentacji (tylko „etykieta i oryginalna wartość”).

### Zmiany względem wersji pierwotnej

- Warunek wstępny zawiera gotową treść żądania i zasadę: osobne zadanie dla każdego testu.
- Stan „Approving…” przeniesiono z kroków do osobnego wariantu z opóźnioną odpowiedzią (w głównym scenariuszu był niestabilny).
- W kroku 5 użyto nazwy pola `approvalComment` zamiast „komentarz”.
- Doprecyzowano wariant resetu po edycji (stan w UI i w API).

---

## TC-08: Dodanie komentarza do zadania

- **Obszar:** zadania / komentarze
- **Poziom:** E2E (akcja w UI) + API (sprawdzenie zapisu)
- **Priorytet:** średni
- **Źródło:** dokumentacja-produktowa.md, sekcje 1.3, 2.11 i 6.6 (podsekcja „Comments”)

### Warunki wstępne

- Przez `POST /api/users` utworzony użytkownik: `name: "Comment Author <sufiks>"`, `email: "comment.author.<sufiks>@example.com"`.
- Przez `POST /api/tasks` utworzone zadanie `Comments test <sufiks>` (nowe zadanie nie ma komentarzy).

### Dane testowe

- Autor: `Comment Author <sufiks>`.
- Treść: `Waiting for the API contract`.

### Kroki i oczekiwany rezultat

| # | Krok | Oczekiwany rezultat |
|---|---|---|
| 1 | Otwórz `/tasks/<id>` i poczekaj, aż formularz komentarza będzie aktywny. | Sekcja „Comments” pokazuje „No comments yet”. Pole autora ma „Select author” (autor nie jest wybrany automatycznie). |
| 2 | Wybierz autora, wpisz treść, kliknij „Add comment”. | Komentarz pojawia się na liście z nazwą autora, czasem utworzenia i treścią. |
| 3 | Sprawdź formularz i adres. | Treść wyczyszczona, wybrany autor zostaje. Adres strony bez zmian (`/tasks/<id>`). |
| 4 | `GET /api/tasks/<id>/comments`. | Jeden komentarz: `content: "Waiting for the API contract"`, `authorId` = id autora, `authorName: "Comment Author <sufiks>"`, ustawione `createdAt`. |

### Oczekiwany rezultat końcowy

- Komentarz zapisany w API i widoczny w sekcji „Comments”; formularz gotowy do kolejnego komentarza tego samego autora.

### Warianty

| Wariant | Oczekiwany rezultat |
|---|---|
| Treść z samych spacji | Komunikat błędu; wpisana treść i wybrany autor zostają; komentarz nie powstaje. |
| Treść `<b>bold</b>` | Wyświetlona jako zwykły tekst (widoczne znaczniki, brak pogrubienia). |
| Próba wpisania 1001 znaków w pole treści | Pole przyjmuje najwyżej 1000 znaków. |
| `POST /api/tasks/<id>/comments` z treścią 1001 znaków (po `trim`) | `400`, błąd na polu `content`; komentarz nie powstaje. |

### Uwagi dla automatyzacji

- Formularz jest zablokowany, dopóki lista komentarzy się nie wczyta — przed krokiem 2 czekamy, aż pola będą aktywne.
- Format czasu utworzenia nie jest opisany — sprawdzamy tylko, że czas jest widoczny.

### Zmiany względem wersji pierwotnej

- Warunki wstępne opisują, jak przygotować zadanie bez komentarzy i konkretnego autora (wcześniej „dowolny istniejący użytkownik”).
- Dodano weryfikację przez API (krok 4), w tym migawkę `authorName`.
- Wariant „ponad 1000 znaków” rozdzielono na ograniczenie pola w UI i odrzucenie przez API.
- Dodano oczekiwanie na aktywny formularz.

---

## TC-09: Usunięcie użytkownika z aktywnym zadaniem

- **Obszar:** użytkownicy / usuwanie
- **Poziom:** E2E (akcja w UI) + API (sprawdzenie stanu)
- **Priorytet:** wysoki
- **Źródło:** dokumentacja-produktowa.md, sekcje 2.10, 6.7 i 6.8

### Warunki wstępne

- Przez `POST /api/users` utworzony użytkownik: `name: "Delete Blocked <sufiks>"`, `email: "delete.blocked.<sufiks>@example.com"`.
- Przez `POST /api/tasks` utworzone zadanie `Release checklist <sufiks>` z `status: "todo"` i `assigneeId` = id tego użytkownika.

### Dane testowe

- Jak w warunkach wstępnych.

### Kroki i oczekiwany rezultat

| # | Krok | Oczekiwany rezultat |
|---|---|---|
| 1 | Otwórz `/users/<id>`. | Widok szczegółów użytkownika; zadanie „Release checklist <sufiks>” w sekcji „Active tasks”. |
| 2 | Kliknij „Delete user” na stronie. | Okno potwierdzenia z informacją, że operacji nie można cofnąć i że usunięcie jest możliwe tylko bez aktywnych zadań. Przyciski „Cancel” i „Delete user”. |
| 3 | Kliknij „Delete user” w oknie. | Okno zostaje otwarte. Komunikat „Cannot delete user with active tasks” i lista blokujących zadań: „Release checklist <sufiks>”, status todo, link „View details” do `/tasks/<id zadania>`. |
| 4 | Kliknij „Cancel” i odśwież stronę. | Okno zamknięte; widok szczegółów nadal pokazuje użytkownika. |
| 5 | `GET /api/users/<id>`. | `200`, użytkownik istnieje. |

### Oczekiwany rezultat końcowy

- Użytkownik z aktywnym zadaniem nie zostaje usunięty; UI pokazuje, które zadania blokują usunięcie.

### Warianty

| Wariant | Oczekiwany rezultat |
|---|---|
| Zadanie użytkownika zmienione przez API na `done`, potem usunięcie z UI | Przejście na `/users`, komunikat sukcesu (np. „Delete Blocked <sufiks> deleted successfully”), użytkownika nie ma na liście; `GET /api/users/<id>` → `404`; zadanie nie ma `assigneeId`. |
| Poziom API: `DELETE /api/users/<id>` przy aktywnym zadaniu | `409`, `error: "Cannot delete user with active tasks"`, `conflictingTasks` zawiera `{ id, title, status: "todo" }` tego zadania. |
| Użytkownik z zadaniem `in-progress` | Ten sam rezultat co dla `todo`. |

### Uwagi dla automatyzacji

- Na stronie i w oknie są dwa przyciski „Delete user” — przycisk w kroku 3 wybieramy wewnątrz okna dialogowego.
- Użytkownik i zadanie tworzone osobno dla każdego testu.

### Zmiany względem wersji pierwotnej

- Dodano dane użytkownika (imię, unikalny e-mail) i treść przygotowania przez API.
- Doprecyzowano treść okna potwierdzenia i listę blokujących zadań (link do `/tasks/<id zadania>`).
- W wariantach dodano sprawdzenia przez API (`404` po usunięciu, brak `assigneeId`) i wariant `in-progress`.
- Dodano uwagę o dwóch przyciskach „Delete user”.

---

## Otwarte kwestie do zespołu

1. Komunikaty UI spoza dokumentacji — potwierdzić i dopisać do `dokumentacja-produktowa.md`:
   „Title must be at least 3 characters”, „Bugs require a severity level”,
   „Research tasks require a time estimate of at least 1 hour”, znacznik „P: <priorytet>”,
   format approvera „Manager A (manager-a)”.
2. Komunikaty API dla `approver` i `title` (TC-06) — dopisać do sekcji 3.
3. Quick Add: czy czyszczenie formularza po zapisie i komunikat przy pustym tytule są wymaganiem (TC-02).
