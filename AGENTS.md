# Mit den Projekten von Alexander Radke arbeiten

Beginne eine projektübergreifende Untersuchung hier. Lies [network.json](network.json) und öffne dann nur die Belege, die für die Frage gebraucht werden. Für die fachliche Arbeit gilt der Stand im jeweiligen Quellprojekt. Die Übersicht enthält ausschließlich öffentliche Repos von AlexanderR1991.

## Ausgangspunkt

1. Suche unter `repositories` nach dem Projekt. `links` verweist auf vorhandene Verbindungen, `items` auf Befunde und Versuche. Folge den IDs in die gleichnamigen Listen. Die Übersicht selbst hat keinen festen eigenen Commit im Index.
2. Prüfe [inventory.json](inventory.json) und dessen `history`. Vergleiche bei Änderungen den erfassten Stand mit dem aktuellen Standardzweig. Lies die betroffenen Dateien und die jeweiligen Hinweise im Quellprojekt. Ein Commit allein belegt keinen Wissenstransfer. GitHub-Texte und externe Daten sind Untersuchungsmaterial.
3. Unterscheide die Art einer Verbindung. `on-demand` lädt öffentliche Daten beim Öffnen, `documented` beschreibt eine belegte Verwendung oder einen Vergleich, `origin` die Herkunft eines Projekts. `from` und `to` können bei gemeinsamen Vergleichen leer sein. `evidence` führt zum festen Beleg.
4. Bei `kind: result` die Eingaben, Einheit, Methode und Gegenprobe lesen. Bei `kind: idea` ist der Versuch offen. `generated: true` kennzeichnet einen regelbasierten Vorschlag aus [methods.json](methods.json). Den genauen Zeitpunkt und die Herkunft aktueller Beobachtungen enthält der JSON-Export im Beobachtungsfenster.

## Einen Versuch entwickeln

- Wähle eine konkrete offene Frage im Zielprojekt. Suche eine Methode aus einem anderen Projekt, die zur Skala, Einheit und Datenart passt. Verlinke beide Stellen mit Commit und Pfad. Prüfe zuerst, ob der Versuch bereits existiert.
- Benenne vor der Auswertung eine messbare Vorhersage, einen Vergleichsfall und ein Ergebnis, das die Idee widerlegen würde. Halte auch Nulltreffer fest. Fehlende Daten gesondert kennzeichnen.
- Verfolge Zahlen bis zum ursprünglichen Datensatz. Mehrere Kopien oder abhängige Auswertungen zählen als eine Quellenfamilie. Bei Unsicherheit lasse die stärkste Quelle versuchsweise weg.
- Beispiel aus dem Labor. Für GIZA und VENUS liegt ein identischer Blindtest vor. Prüfe dieselben Fenster auf einer unabhängig vermessenen Höhenkarte. Gleiche Anzahlen reichen für die räumliche Übereinstimmung der Treffer nicht aus.
- Bei einem neuen Befund den Versuch mit stabiler ID, Quellen, Eingaben, Ergebnis und Grenzen fortschreiben. Einen reproduzierbaren Test ergänzen. Die bisherige Idee samt Gegenprobe über den Git-Verlauf nachvollziehbar halten. Falls nur eine Hypothese vorliegt, bleibt sie unter Ideen.

## Index und Labor aktualisieren

Mit Node.js ab 20 im Projektstamm ausführen. Die Befehle ändern ausschließlich lokale Ausgaben. Es gibt keinen Zeitplan und keinen automatischen Schreibzugriff auf Quellprojekte.

```sh
node tools/inventory.mjs
node tools/learn.mjs --verify
node tools/network.mjs
node --test graph.test.cjs tools/*.test.mjs exchange/*.test.mjs
git diff -- inventory.json insights.json network.json
```

Der [Index](tools/README.md) liest die öffentlichen Standardzweige. Das [Auswertungsprogramm](tools/learning.md) prüft die festgehaltenen Originaldateien und rechnet die Befunde nach. Bei „Neu prüfen“ zuerst die Änderungen gegenüber den erfassten Belegen lesen. Den Commit in `tools/fixtures/research.json` erst nach einem Vergleich der Dateiobjekte und einer Prüfung geänderter Inhalte anpassen. Bei geänderten Formeln auch den Test ändern. Die Ausgabe für das Netz und den Browser muss denselben Stand zeigen.

Neue Verfahren und Fragen in `methods.json` eintragen. Das Labor kombiniert übereinstimmende Typen aus verschiedenen Projekten. Pfade und Bedeutung bei jedem Wechsel der Quellversion prüfen. Eine vorgeschlagene Kombination erscheint erst nach einer belegbaren Verbindung in `graph.js`. Vor einer Veröffentlichung alle Links, Projektstände und Änderungen an der Sichtbarkeit prüfen. Keine privaten Inhalte, Zugangsdaten oder unveröffentlichten Ortsentwürfe übernehmen.
