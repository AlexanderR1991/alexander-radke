# Öffentlichen Projektindex aktualisieren

Mit Node.js ab Version 20 im Stammverzeichnis des Repos ausführen.

```sh
node --test tools/inventory.test.mjs
node tools/inventory.mjs
git diff -- inventory.json
```

Der zweite Befehl liest die öffentlichen Repositories von `AlexanderR1991` seitenweise über die GitHub-API. Für jedes Projekt mit Standardzweig liest er den jüngsten Commit dieses Zweigs. Die Abfragen verwenden keine Zugangsdaten. Das Skript führt keinen fremden Projektcode aus. Es schreibt nur die lokale Datei `inventory.json`. Für die Veröffentlichung den geprüften Unterschied ins Repo übernehmen.

## Was hat sich geändert?

- `repositories` enthält Namen, Links, Beschreibung, Standardzweig und Archivstatus der Projekte. `head`, `date` und `subject` zeigen die Commit-ID, den Zeitpunkt in UTC und die erste Zeile der Commit-Nachricht mit maximal 240 Zeichen.
- Bei leeren Repositories und ohne Standardzweig bleiben die drei Commit-Felder leer. Das gilt auch für `alexander-radke` selbst, damit ein Commit des Index keine weitere Aktualisierung auslöst.
- `updatedAt` bezeichnet den letzten Zeitpunkt, zu dem sich der Index geändert hat. Bei unveränderten Daten bleibt die Datei unverändert. Ein Fehler beim Abruf oder bei der Prüfung stoppt den Lauf, bevor das Skript die alte Datei ersetzt.
- Der erste Lauf liefert den Ausgangsstand. Danach speichert `history` bis zu 24 Änderungsstände, den jüngsten zuerst. `added` bedeutet neu erfasst, `revised` einen anderen Commit und `metadata` geänderte Projektangaben. Fehlt ein zuvor sichtbares Repo, verschwindet sein Name aus dem aktuellen Index und dessen Verlauf. Ein anonymes `removed` bleibt als Zählhilfe. Frühere Git-Commits bleiben unverändert.

Um eine neue Verbindung zu prüfen, vergleiche zuerst die beiden Stände `before` und `after`. Suche dann die konkrete Datei, die ein anderes Projekt nutzen könnte. Halte Quelle, Empfänger und überprüfbares Ergebnis fest. Ein neuer Commit allein belegt keinen Austausch.

## Bereits abgerufene öffentliche Daten verwenden

```sh
node tools/inventory.mjs --input ../public-heads.json
```

Die Eingabe muss die vollständige Liste einschließlich `alexander-radke` enthalten. Ein fehlender Eintrag zählt als Wegfall. Nur verifizierte öffentliche Metadaten verwenden. Das Skript kann die Sichtbarkeit im Offline-Modus ausschließlich anhand der mitgelieferten Felder prüfen.

Erwartet wird ein JSON-Array. Pro Projekt sind die GitHub-Felder `name`, `full_name`, `html_url`, `visibility` (public), `private` (false), `archived`, `default_branch` und `description` vorgesehen. Ergänze `head` als vollständige Commit-ID, `date` als ISO-Zeitpunkt mit Zeitzone und `subject` als Titel. Für einen leeren Zweig setze alle drei Felder auf `null`. Mit `--output DATEI` lässt sich ein getrennter Teststand anlegen.
