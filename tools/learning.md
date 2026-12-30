# Vom Projektstand zur prüfbaren Frage

Das Netz verwendet zwei berechnete Vergleiche, einen synthetischen Modellversuch und zwei daraus abgeleitete Testideen. Es speichert die Belege im Repo. Die Fragen und Gegenproben sind redaktionell formuliert. Der Code berechnet die Zahlen und markiert veränderte Quellenstände. Ein Eintrag belegt für sich keinen laufenden Datentransfer zwischen Repos.

## Nachrechnen

Ab Node.js 20 im Stammverzeichnis des Repos.

```sh
node --test tools/learn.test.mjs
node tools/learn.mjs
git diff -- insights.json
```

Der lokale Lauf liest `inventory.json` und `tools/fixtures/research.json`. Er ersetzt ausschließlich `insights.json`. Fehlt ein Projekt im Index oder weicht sein letzter Commit vom belegten Stand ab, erscheint beim betreffenden Eintrag **Neu prüfen**. Ein Commit kann auch eine ganz andere Datei betreffen. Alle Beleglinks bleiben auf den früheren Stand fixiert.

`node tools/learn.mjs --verify` lädt zusätzlich die neun öffentlichen Originaldateien von GitHub ohne Anmeldedaten. Das Skript berechnet die Git-Objekt-ID aus den Originalbytes jeder Datei und vergleicht die extrahierten Zahlen mit dem lokalen Auszug. Es führt keinen geladenen Code aus. Bei Abweichungen oder Abruffehlern bleibt die bisherige Ausgabe bestehen.

## Was die Ausgabe trägt

- **GIZA, VENUS und TERRA** · Die Git-Objekt-IDs von zwei Ergebnisdateien werden verglichen. Separat prüft das Skript für jede Suchbreite in TERRA, ob in GIZA Breite, Zahl der Prüfpunkte und Trefferzellen nach der Gegenprobe übereinstimmen. Mehrere Kopien zählen als ein Beleg. Veras Quellenprobe liefert die nächste Frage. Was bleibt ohne das gemeinsam genutzte Höhenraster?
- **Vera und November** · Veras Auslassungsfrage wird auf zehn Tagespaare eines einzigen Hochwassers übertragen. Für jeden Tag vom 21. bis 30. Dezember 2023 wird `0,75 × Q_oben + 0,25 × Q_unten` mit dem gemessenen Durchfluss am unteren Pegel am Folgetag verglichen. Die Referenz schreibt den unteren Wert unverändert fort. Gemittelt werden absolute Fehler. Ein Durchgang lässt jeweils ein ganzes Tagespaar aus der Auswertung. Der geringste Vorteil ist das Minimum der Differenz aus Referenzfehler und Modellfehler. Ein einzelner Messwert kann in zwei Paaren stecken. Das ist eine rückblickende Empfindlichkeitsprobe.
- **November und VENUS** · Die vier Paare in der Tabelle zum 310-m-Szenario sind Treffer und Feldzahl für Küste, Inland, Zwischenzone und Wasser. Der Vorschlag prüft eine alternative Definition der Küste. Die neue Zuordnung der Felder steht aus.
- **TERRA und November** · Aus der Lageverschiebung im Raster und der Prüfung verbundener Wasserzellen entsteht ein Vorschlag für eine künstliche Geländekontrolle. Die Zahl der Rasterverschiebungen ist eine gewählte Testbedingung.

## Ein Ergebnis fortschreiben

Zuerst die öffentlichen Änderungen im [Projektindex](README.md) prüfen. Geänderte Quellen inhaltlich vergleichen, danach Commit, Git-Objekt-ID und nötige Zahlen in der Belegdatei gemeinsam aktualisieren. Bei geänderten Formeln oder Bedeutungen auch Auswertung und Tests anpassen. Erst nach der Quellenprüfung die neue Ausgabe übernehmen. Auch ein Gegenbeispiel gehört mit seiner Quelle und den Grenzen des Versuchs in die nächste Version.

## Der erste gemeinsame Modellversuch

[Den Damm verschieben](https://alexanderr1991.github.io/alexander-radke/labor.html#damm). Das Skript [levee.mjs](../exchange/levee.mjs) kombiniert die Lageverschiebung von TERRA mit dem Verfahren für zusammenhängende Flächen aus November. Es erzeugt ein künstliches Gebiet der Größe 64 × 32. Der senkrecht verlaufende Damm ist sechs Einheiten breit und eine Einheit hoch. Die übrige Fläche hat Höhe null. Seine linke Kante beginnt bei 25 plus Versatz von 0 bis 7. Das Kontrollgebiet hat von Zeile 8 bis vor 16 eine echte Lücke.

Jede Zelle bekommt die mittlere Höhe ihrer Fläche. Vom linken Rand aus wird über vier Nachbarn geprüft, ob ein Pfad mit Höhen strikt unter 0,5 den rechten Rand erreicht. Bei Zellbreite 8 erzeugt Versatz 4 einen falschen Durchgang. Bei Zellbreite 4 bleiben alle acht Lagen geschlossen. Für das feinere Raster wiederholen sich dabei relative Lagen. Die Fälle sind keine Zufallsstichprobe. Die Lücke bleibt in allen Kontrollen durchgängig. Das Modell prüft die Rasterung, ohne Strömungen, Erosion oder reale Hochwasserlagen zu simulieren. Der Folgeversuch dreht die Barriere.
