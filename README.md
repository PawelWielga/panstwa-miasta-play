# Państwa Miasta Play

**[▶ Otwórz aplikację](https://pawelwielga.github.io/panstwa-miasta-play/)**

Statyczny klient przeglądarkowy gry **Państwa Miasta**. Gracz dołącza z telefonu, tabletu lub komputera do rozgrywki hostowanej przez aplikację Android.

## Wspólny Flutter Web na DEV

Aktualny DEV korzysta ze wspólnego klienta Flutter budowanego w
[`PawelWielga/panstwa-miasta`](https://github.com/PawelWielga/panstwa-miasta),
na branchu `dev`, z entrypointu `lib/main_web.dart`. Ekrany, ARB PL/EN, modele
i logika klienta są utrzymywane w tamtym repo. Nie rozwijamy ich równolegle
w TypeScript. Android pozostaje hostem i jedynym źródłem decyzji gry.

| Adres | Źródło publikacji |
| --- | --- |
| `/panstwa-miasta-play/dev/` | Kompletny artefakt Flutter w `flutter-dev/` na branchu `dev` tego repo |
| `/panstwa-miasta-play/` | Dotychczasowy klient TypeScript z `main`; produkcji nie przełączono |

Źródła TypeScript poniżej pozostają zachowane dla obecnej produkcji i
awaryjnego powrotu DEV. Sekcje dotyczące React, STUN-only i uruchamiania Vite
opisują właśnie ten starszy klient, nie bieżący build Flutter DEV.
Wspólna konfiguracja TURN DEV jest utrzymywana w repo Androida; dane konta
nie trafiają do tego repo ani artefaktu WWW.

### Publikacja, aktualizacja i dane

Po zmianie kodu w źródłowym `dev` workflow Flutter wykonuje analizę, testy,
build release i manifest SHA-256, następnie zapisuje gotowy katalog
`flutter-dev/` przez dedykowany deploy key tego repo. Pages kopiuje go pod
DEV bez ponownego budowania UI. Zmiany wyłącznie Markdown nie uruchamiają
tych buildów; ręczne workflow pozostają dostępne.

`/dev/source.json` wskazuje pełny source SHA, repo, przebieg źródłowego CI,
entrypoint i środowisko. `/deployment.json` opisuje rewizje repo
publikacyjnego i produkcji. SHA źródeł i publikacji to różne identyfikatory.
Manifest sprawdza kompletność plików, bazę URL DEV i publiczny status online;
nie jest dowodem zachowania istniejącego cache przeglądarki.

Flutter izoluje dane po ścieżce i środowisku. Nie importuje sesji ani draftów
TypeScript i nie usuwa jego starych danych. Zmiana aplikacji nie zachowuje
aktywnego WebRTC: zakończ starą grę i dołącz ponownie. Przy znanych dawnych
zapisach Flutter pokazuje informację PL/EN. TypeScript nie odczytuje zapisów
Fluttera; powrót do niego również wymaga świadomego ponownego dołączenia.

### Odzyskiwanie DEV

1. Wybierz wcześniej zaakceptowany commit artefaktów i jego source SHA.
   Sprawdź kompletny katalog narzędziem `tool/ci/web_artifact.py verify`
   z repo źródłowego, podając wybrany pełny source SHA.
2. Na `dev` tego repo odtwórz **cały** `flutter-dev/` z tego commita,
   zapisz osobny commit i wykonaj push. Nie mieszaj plików różnych buildów,
   nie cofaj źródłowego brancha i nie zmieniaj main.
3. Sprawdź start Pages i zakończ turę agenta. Wynik sprawdzaj dopiero po
   wiadomości właściciela. Następnie porównaj publiczne source.json i działanie
   DEV w dotychczasowym profilu z cache. Powrót do nowszego zestawu wykonuje
   się analogicznie, odtwarzając cały wybrany katalog.

Usunięcie `flutter-dev/` włącza fallback TypeScript DEV przy kolejnym Pages.
Przed takim krokiem trzeba zachować `/dev/online-service-status.json`, którego
obecny APK DEV wymaga do nowych włączeń online; dawny build TS sam go nie
dostarcza. Status jest publiczną flagą, nigdy magazynem poświadczeń TURN.
Kolejny push kodu źródłowego może ponownie opublikować Fluttera — dłuższe
wycofanie wymaga osobnej decyzji o zatrzymaniu joba publikacji źródeł.

### Polityka TypeScript i produkcji

Do przyjęcia migracji pozostawiamy źródła i historię TS. Pages nadal buduje
produkcję z main; brak artefaktu Flutter uruchamia TS tylko jako fallback DEV.
Po osobnej decyzji release należy przygotować produkcyjny artefakt Flutter
z właściwą bazą URL i środowiskiem, zachować ostatni działający artefakt TS
do rollbacku, a dopiero po przyjęciu zastępstwa zarchiwizować aktywny kod
TS i wyłączyć jego build w flow Pages. Nie utrzymywać drugich tłumaczeń WWW.
Nie wykonano tu merge do main, archiwizacji TS ani przełączenia produkcji.

Szczegółowa [procedura publikacji i plan przełączenia](https://github.com/PawelWielga/panstwa-miasta/blob/dev/docs/flutter-web-dev-publication.md)
oraz [raport migracji DEV](https://github.com/PawelWielga/panstwa-miasta/blob/dev/docs/release-qa/2026-10-16-web-dev-migration-gate.md)
są utrzymywane w repo źródłowym.

## Architektura

```text
przeglądarka (React + PeerJS)
        ⇅ WebRTC DataChannel
telefon Android (host i źródło prawdy)
```

Publiczny PeerJS Cloud służy wyłącznie do rejestracji identyfikatorów i sygnalizacji potrzebnej do zestawienia WebRTC. Po otwarciu DataChannel komunikaty gry są przesyłane bezpośrednio między urządzeniami. Klient przekazuje PeerJS jawną konfigurację STUN-only i nie używa publicznego ani własnego TURN, relaya WebSocket, backendu, bazy danych ani Workera Cloudflare.

Host Android pozostaje autorytatywny dla faz gry, czasu, odpowiedzi, ocen i punktów. Klient WWW odtwarza ekran z `game:snapshot` i nie oblicza samodzielnie wyników.

## Wymagania

- Node.js 22 lub nowszy,
- npm,
- nowoczesna przeglądarka z WebRTC, Web Crypto i `localStorage`,
- HTTPS w środowisku produkcyjnym.

## Uruchomienie lokalne

```bash
npm ci
npm run dev
```

Domyślny adres Vite zostanie wyświetlony w terminalu. Do testu na drugim urządzeniu uruchom Vite z dostępem w sieci lokalnej i pamiętaj, że część funkcji przeglądarki wymaga bezpiecznego kontekstu HTTPS.

## Kontrole jakości

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Testy PeerJS korzystają z interfejsu transportu i mocków. Nie łączą się z publicznym PeerJS Cloud.

## Dołączanie online

Ręczne dołączenie używa wyłącznie **6-znakowego kodu**, np.:

```text
ABC234
```

Kod korzysta z alfabetu `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`. Formularz normalizuje wielkość liter i usuwa separatory. Użytkownik nie wpisuje Peer ID, wersji protokołu, dodatkowego PIN-u ani pełnego kodu `PM4-...`.

Link lub QR używa parametru `code`. Może przenosić krótki kod albo pełne wewnętrzne credentials v4 dla zgodności ze starszymi zaproszeniami, np.:

```text
https://gra.dihor.pl/?code=ABC234
```

lub kompatybilnościowo:

```text
https://gra.dihor.pl/?code=PM4-ABC234-<hostSessionId>-<secret>&protocol=4
```

Pełny `PM4-...` pozostaje formatem technicznym i kompatybilnościowym. Nie jest ręcznym fallbackiem dla użytkownika. Starszy parametr `room` jest odrzucany czytelnym komunikatem zamiast uruchamiać przewidywalny transport v3.

## Uwierzytelniony kontrakt PeerJS v4

Dla 6-znakowego kodu obie strony deterministycznie wyprowadzają identyczne wewnętrzne credentials v4. Następnie Peer ID hosta jest liczony z SHA-256 pełnego wewnętrznego kodu:

```text
panstwa-miasta-room-v4-{pierwsze 32 znaki hex SHA-256(wewnętrznego pełnego kodu)}
```

Wspólny wektor regresyjny Android ↔ WWW:

```text
ABC234 -> panstwa-miasta-room-v4-d7fee74e05cf19a0c1b97b4486a7b738
```

`DataConnection` używa etykiety `panstwa-miasta-game-v4` oraz metadata zawierającej `hostSessionId` i wersję kontraktu.

Po otwarciu kanału host i klient wykonują wzajemny handshake HMAC-SHA-256:

1. host wysyła jednorazowy `bridge:challenge`,
2. klient weryfikuje hosta i odsyła `bridge:authenticate`,
3. host weryfikuje klienta i dopiero wtedy otwiera most do silnika gry,
4. host wysyła `bridge:ready`,
5. dopiero wtedy klient wysyła `player:hello` i ewentualny `client:rejoin`.

Profil, `playerId` i `reconnectToken` nie są wysyłane przed potwierdzeniem hosta. Powtórzone lub spóźnione komunikaty handshake, zły HMAC, niezgodna sesja i timeout kończą próbę. Sekrety, nonce i pełne dowody są wykluczone z diagnostyki.

Model bezpieczeństwa jest świadomie ograniczony entropią 6-znakowego kodu. Deterministyczne wyprowadzenie credentials nie zwiększa siły sekretu: osoba, która poprawnie odgadnie kod, może próbować dołączyć. Warstwa v4 nadal chroni kolejność handshake, integralność, replay i przedwczesne ujawnienie danych gracza.

Pełny kontrakt, canonicalizację HMAC, limity i wspólne wektory testowe opisuje `docs/protocol-contract.md`.

## Zgodność wersji hosta

Klient WWW wspiera kontrakt PeerJS v4 i minimalny build ustawiony w `src/config/hostCompatibility.ts`. Nie ma cichego downgrade'u do v3 ani nieuwierzytelnionego transportu.

Krótki kod oraz zgodne pełne credentials `PM4-...` prowadzą do tego samego kontraktu v4. LAN/hotspot aplikacji Android pozostaje niezależnym transportem.

## Reconnect i Safari

Tożsamość gracza jest zachowywana w `localStorage`:

- `playerId`,
- osobny `reconnectToken`,
- nazwa,
- emoji,
- kolor.

Po utracie połączenia klient tworzy nowy obiekt PeerJS, wysyła ponownie `player:hello`, a następnie `client:rejoin` z ostatnim numerem sekwencji. Automatyczne próby mają ograniczony backoff i dziesięciosekundowe okno zgodne z ustawieniami hosta Flutter. Powrót karty Safari, zdarzenie `pageshow` oraz odzyskanie sieci uruchamiają kontrolowaną próbę ponownego połączenia. Użytkownik może też ponowić ręcznie.

Heartbeat klienta jest wysyłany co 2 sekundy po otwarciu połączenia i otrzymaniu identyfikatora gry. Brak aktywności hosta przez 6 sekund uruchamia reconnect.

## Przebieg gry

Klient obsługuje:

1. formularz gracza i link zaproszenia,
2. połączenie i akceptację przez hosta,
3. poczekalnię oraz `game:ready`,
4. ustawienia i kategorie,
5. losowanie oraz ujawnienie litery,
6. odpowiadanie, Enter między polami i wysyłkę,
7. dozwoloną przez hosta edycję odpowiedzi,
8. ocenianie tylko do odczytu,
9. odsłonięcie punktów kategorii,
10. podsumowanie rundy i ranking końcowy,
11. reset do kolejnej gry,
12. odtworzenie właściwego ekranu z `game:snapshot` po reconnect.

W aktualnym protokole wyłącznie host Android może oceniać odpowiedzi oraz kończyć etap oceny. Klient WWW nie wysyła `countries-cities:vote` ani nie duplikuje silnika gry.

## GitHub Pages

Workflow `.github/workflows/pages.yml` po pushu do `dev` lub `main`:

1. pobiera źródła `main` i `dev`,
2. używa `flutter-production/` dla produkcji albo buduje TypeScript z `main`
   i kopiuje gotowy Flutter DEV z `flutter-dev/` do `dist-pages`, jeśli istnieje,
3. publikuje artefakt przez oficjalne GitHub Pages Actions,
4. sprawdza HTML i JavaScript produkcji i DEV oraz produkcyjny status online.

### Wersja testowa `/dev/`

Paczka Pages zawiera dwie niezależne wersje klienta:

- `/panstwa-miasta-play/` — gotowy Flutter z `flutter-production/`, a bez
  tego katalogu TypeScript z `main`,
- `/panstwa-miasta-play/dev/` — gotowy artefakt Flutter z `flutter-dev/`
  na `dev`, a bez niego fallback TypeScript z `dev`.

Dla własnej domeny z `VITE_BASE_PATH=/` są to odpowiednio `/` i `/dev/`.
Artefakty Fluttera dla produkcji i DEV mają osobne katalogi, bazy URL i metadane.
Workflow `pages.yml` publikuje obie wersje po pushu zmieniającym pliki poza
Markdown. CI TypeScript kontroluje zachowany kod TS; testy i build wspólnego
klienta Flutter należą do CI repo źródłowego. Pages sprawdza dostępność obu
adresów i zgodność source SHA opublikowanego Flutter DEV.
Reguła środowiska GitHub `github-pages` musi dopuszczać branch `dev`.
Po przyszłym scaleniu do `main` ten sam workflow zachowa `/dev/` także przy
publikacji z `main`; starszy workflow na `main` nie zawiera jeszcze tej obsługi.

Lokalne przygotowanie identycznej paczki (na branchu `dev`):

```bash
git fetch origin main:refs/remotes/origin/main
npm run build:pages
```

Wynik znajduje się w `dist-pages/`, a `deployment.json` zapisuje rewizje obu
branchy i informację o lokalnych zmianach. Na Windows wymagany jest Docker
Desktop z kontenerami Linux: obecny `main` ma nazwy plików różniące się tylko
wielkością liter, dlatego produkcja buduje się wewnątrz kontenera Node 22.
Źródła `main` pozostają niezmienione.

### Status online podczas rollbacku produkcji

Plik `online-service-status.json` w katalogu głównym repozytorium pozostaje
na `dev` również przy usunięciu `flutter-production/`. Build TypeScript
kopiuje go do głównego katalogu pakietu Pages. Gdy budowany jest Flutter,
wartość `onlineAvailable` w tym pliku i w artefakcie Fluttera musi być taka
sama. Planowaną zmianę wartości wykonaj w obu miejscach i zweryfikuj manifest
artefaktu Fluttera. Dotyczy to również `onlineAvailable: false`.

Po publikacji workflow wymaga HTTP 200 bez przekierowania pod
`/panstwa-miasta-play/online-service-status.json`. Sprawdza schemat i porównuje
opublikowaną wartość z pakietem wdrożenia w obu wariantach klienta.

Android debug domyślnie generuje zaproszenia i QR do `/dev/`.
Release do testów wymaga `--dart-define=APP_ENVIRONMENT=dev`.
`ONLINE_WEB_CLIENT_URL` nadpisuje cały adres, razem ze ścieżką.

### Zwykły build jednej wersji

Dla własnej domeny:

```bash
VITE_BASE_PATH=/ npm run build
```

Dla `https://USERNAME.github.io/REPOSITORY/`:

```bash
VITE_BASE_PATH=/REPOSITORY/ npm run build
```

Bez dodatkowej konfiguracji workflow automatycznie używa `/<nazwa-repozytorium>/`. Po ustawieniu własnej domeny należy dodać w **Settings → Secrets and variables → Actions → Variables** zmienną `VITE_BASE_PATH` o wartości `/`.

## Własna domena i Cloudflare

1. W GitHub otwórz **Settings → Pages** i ustaw publikację przez GitHub Actions.
2. Po pierwszym udanym wdrożeniu wpisz prawdziwą nazwę w polu **Custom domain**.
3. W Cloudflare dodaj rekord `CNAME` dla wybranej subdomeny wskazujący na `USERNAME.github.io`.
4. W GitHub włącz **Enforce HTTPS**, gdy certyfikat będzie gotowy.
5. W Cloudflare ustaw SSL/TLS na **Full** lub **Full (strict)**, gdy origin i konfiguracja domeny na to pozwalają.
6. Plik `public/CNAME.example` jest wyłącznie wzorem na przyszłość.

Cloudflare pełni tu wyłącznie rolę DNS/proxy/HTTPS. Nie przechowuje stanu gry i nie uruchamia logiki multiplayer.

## Test z fizycznym telefonem Android

Zbuduj aplikację Flutter z właściwym adresem klienta:

```bash
flutter build apk \
  --dart-define=ONLINE_WEB_CLIENT_URL=https://twoja-domena.example
```

Następnie:

1. uruchom aplikację Android,
2. utwórz pokój online,
3. odczytaj 6-znakowy kod albo zeskanuj QR drugim urządzeniem,
4. wpisz nazwę i dołącz,
5. ustaw gotowość,
6. rozpocznij rundę na hoście,
7. wpisz i wyślij odpowiedzi w przeglądarce,
8. przejdź ocenianie i wyniki,
9. na chwilę wyłącz internet albo uśpij Safari,
10. przywróć sieć i sprawdź reconnect oraz odtworzenie ekranu ze snapshotu.

## Ograniczenia P2P

Projekt używa jawnej polityki ICE STUN-only i nie konfiguruje żadnego publicznego ani własnego TURN. Publiczny PeerJS Cloud realizuje wyłącznie sygnalizację. CGNAT, symetryczny NAT, VPN, sieci firmowe, szkolne, część sieci komórkowych, publiczne Wi-Fi i restrykcyjne routery mogą blokować bezpośredni WebRTC DataChannel. W takim przypadku klient pokazuje komunikat o blokadzie połączenia bezpośredniego; należy zmienić sieć lub wyłączyć VPN. Nie można zagwarantować działania online w każdej sieci bez kontrolowanej infrastruktury TURN.
