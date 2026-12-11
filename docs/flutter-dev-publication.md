# Flutter Web DEV

Branch `dev` przyjmuje gotowy klient z CI `PawelWielga/panstwa-miasta`
w katalogu `flutter-dev/`. Nie edytować tych plików ręcznie.
`source.json` wskazuje źródłowy commit, entrypoint i przebieg CI.

`npm run build:pages` używa `flutter-production/` dla produkcji, a bez tego
katalogu buduje TypeScript z `origin/main` i zachowuje produkcyjny
`online-service-status.json`. Dla `/dev/` wykorzystuje `flutter-dev/`, jeśli
katalog istnieje i ma poprawne metadane oraz bazę URL. Bez niego buduje
klienta TypeScript. Workflow Pages sprawdza SHA Fluttera i produkcyjny
status online po wdrożeniu.

Do cofnięcia DEV można przywrócić wcześniejszy commit artefaktów lub usunąć
`flutter-dev/` na `dev`, aby wrócić do TypeScript. Następny udany push
źródłowego `dev` ponownie dostarczy Fluttera. Produkcyjny `main` pozostaje
osobnym krokiem release.
