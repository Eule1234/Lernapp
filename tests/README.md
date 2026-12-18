# Tests für Entdeckerland

Die Tests verwenden nur Node.js und seine eingebauten Module. Geprüft mit Node.js 26.13.1. Die Befehle laufen im Projektordner `Lernapp`. Es ist keine Paketinstallation nötig.

## Alle Tests starten

```sh
node --test
```

Eine einzelne Datei lässt sich gezielt ausführen, etwa mit `node --test tests/level.test.js`.

## Abdeckung messen

```sh
node tests/abdeckung.js
```

Die Tabelle zeigt Zeilen, Verzweigungen und Funktionen der von Node erfassten Dateien. Die letzte Zeile „Gesamte App“ berücksichtigt alle JavaScript-Dateien unter `js/` sowie `sw.js` und `server.js`. Nicht geladene Dateien zählen dort mit null abgedeckten Zeilen. Tests, HTML und CSS fliessen nicht in die Quote ein. Wenn ein Test fehlschlägt, endet der Befehl mit einem Fehlercode.

## Aufbau

- `app.js` lädt die unveränderten Browser-Skripte in getrennten JavaScript-Kontexten. Testprofile, PINs und Spielstände bleiben im Arbeitsspeicher. Die PIN-Tests nutzen Web Crypto.
- `element.js` bildet die für die Tests benötigten DOM-Methoden nach. Einige Tests prüfen das Zusammenspiel mehrerer Module, zum Beispiel Antworten, Sterne und Elternberichte.
- `*.test.js` enthält die nach Funktionen gruppierten Tests. Neue Testdateien bitte direkt in diesen Ordner legen.

## Grenzen

Die Abdeckung beschreibt ausgeführte Codezeilen. Sie sagt nicht, wie viele mögliche Eingaben oder Geräte geprüft wurden. Installation, Layout, Gesten, Bilddarstellung, Sprachausgabe und flüssige Animationen müssen zusätzlich auf echten Geräten geprüft werden. Die Offline-Tests prüfen unter anderem, ob die Dateien aus der Cache-Liste vorhanden sind. Sie führen keine Netzwerkanfragen aus.
