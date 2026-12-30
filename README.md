# Alexander Radke

[**Projektnetz öffnen**](https://alexanderr1991.github.io/alexander-radke/)

Wie kommen die drei Pyramiden von Gizeh in einen Radarvergleich auf der Venus? [Die Verbindung zwischen GIZA und VENUS](https://alexanderr1991.github.io/alexander-radke/#venus-giza) erklärt den Versuch und führt zur Quelle.

## Das Netz lesen

Wähle eine Form, um zum Projekt zu gelangen. Eine Linie öffnet den gemeinsamen Gedanken und seinen Beleg. Die leuchtenden Punkte bewegen sich in beide Richtungen. Sie dienen der Orientierung und zeigen weder aktuellen Datenaustausch noch Commit-Aktivität. Größe, Abstand und Farbe sind gestalterische Entscheidungen.

| Projekt | Thema | Direkte Nachbarn |
| --- | --- | --- |
| [Vera](https://github.com/AlexanderR1991/Vera) | Offene KI | IRIS, November, VENUS, GIZA |
| [IRIS](https://github.com/AlexanderR1991/IRIS) | Weltbeobachtung | Vera, GIZA |
| [November](https://github.com/AlexanderR1991/November) | Zivile Rettung | Vera |
| [VENUS](https://github.com/AlexanderR1991/VENUS) | Planetenforschung | Vera, GIZA, TERRA |
| [GIZA](https://github.com/AlexanderR1991/GIZA) | Archäologie | Vera, IRIS, VENUS, TERRA |
| [TERRA](https://github.com/AlexanderR1991/TERRA) | Geländeanalyse | GIZA, VENUS |

Die Liste zeigt dieselben Projekte ohne Animation. Das Netz lässt sich mit der Maus oder einem Finger verschieben. Über die Tasten für Zoom und Gesamtansicht passt du den Ausschnitt an. Mit Tab und Enter erreichst du alle Projekte und Verbindungen. Escape schließt die Detailansicht. Die Adresse im Browser verlinkt direkt auf das geöffnete Detail.

## Mathematik auf den Lichtbahnen

Alle acht Sekunden erscheint eine andere Rechnung. Bei Berührung einer Linie öffnet sich die zugehörige Zeichnung. Der Regler ändert die Eingabe, die Formel und das Bild zusammen. Die neue Wahl bleibt beim Schließen für den laufenden Besuch erhalten. Auf dem Desktop lassen sich die Verbindungen auch mit der Maus hervorheben. Über **Mathematik** lässt sich die Anzeige ausblenden. Die Pause hält auch die Wellen an. Reduzierte Bewegung wird berücksichtigt.

| Verbindung | Was sich ausprobieren lässt |
| --- | --- |
| [Vera und IRIS](https://alexanderr1991.github.io/alexander-radke/#vera-iris) | Sonnenhöhe in Gizeh für jede volle UTC-Stunde des Tages |
| [Vera und November](https://alexanderr1991.github.io/alexander-radke/#vera-november) | Mögliche Ergänzungen der fünf offenen Stimmen im Gedankenexperiment |
| [Vera und VENUS](https://alexanderr1991.github.io/alexander-radke/#vera-venus) | Gemeinsame Fläche zweier horizontal versetzter Radarfenster |
| [Vera und GIZA](https://alexanderr1991.github.io/alexander-radke/#vera-giza) | Breitenunterschiede an neun Dachbalken der Königskammer |
| [IRIS und GIZA](https://alexanderr1991.github.io/alexander-radke/#iris-giza) | Abstand der beiden Kartenpunkte mit lokaler Dreiecksrechnung und Großkreisformel |
| [VENUS und GIZA](https://alexanderr1991.github.io/alexander-radke/#venus-giza) | Abstände der Pyramidenmitten in Einheiten der Grundseiten |
| [VENUS und TERRA](https://alexanderr1991.github.io/alexander-radke/#venus-terra) | Verschiebung des höchsten Zellenmittels in vier Geländeauflösungen |
| [GIZA und TERRA](https://alexanderr1991.github.io/alexander-radke/#giza-terra) | Trefferanteile im Modellversuch bei fünf verschiedenen Resthöhen |

Die Rechnungen laufen im Browser. Die Links unter den Zeichnungen verweisen auf feste Quellstände. Das Sonnenmodell verwendet das aktuelle UTC-Datum der Geräteuhr. Die Geländeversuche nutzen gespeicherte Ergebnisse. Der Browser führt keine neue Radarsuche oder Geländesimulation aus.

## Mathematik und Darstellung

Die sechs Formen entstehen beim Laden aus parametrischen Kurven, Punkten und Flächen. Veras offener Kreis ist von drei überlagerten Wellen mit 2, 3 und 5 Wellenbergen umgeben. Auf dem Ring breitet sich ein Impuls über 144 gekoppelte Punkte aus. Das Vorzeichen zeigt, wie der aktuelle Radius vom Grundradius abweicht. Die Integration erfolgt in Schritten von 1/120 Sekunde. IRIS kombiniert radiale Strahlen mit Ringen. November zeigt ein Signal über mehrere Ebenen. VENUS verformt Breitenkreise, GIZA interpoliert zwischen Spitze und Grundkanten, TERRA verformt ein Kugelgitter mit einem synthetischen Relief. Alle Formen sind Symbole. Sie enthalten keine Messdaten der Projekte.

Jede Verbindung folgt einer kubischen Bézierkurve. Leicht versetzte Kontrollpunkte erzeugen ein Bündel aus feinen Lichtspuren. Dieselbe Mittellinie dient zur Auswahl mit Maus und Finger.

## Lokal prüfen und ergänzen

Öffne `index.html` direkt im Browser oder starte einen statischen Server im Ordner. Es gibt keinen Build-Schritt. Alle Ressourcen liegen lokal. Der Browser fragt keine GitHub-API ab.

```sh
node --test graph.test.cjs
python3 -m http.server 8000 --bind 127.0.0.1
```

Die Auswahl ist redaktionell gepflegt. Neue öffentliche Projekte in `graph.js` mit zwei Positionen für Quer- und Hochformat ergänzen. In `art.js` die Form zeichnen und registrieren. Zu jeder neuen Verbindung eine Berechnung in `math.js`, die passende Zeichnung in `figures.js` sowie Reihenfolge und Platz der Anzeige in `app.js` ergänzen. Für jede Verbindung beide Projekt-IDs, eine kurze Erklärung und den Beleg angeben. Anschließend die Übersicht oben, die Seitendaten und die Tests aktualisieren. Geplante Verknüpfungen erst aufnehmen, sobald sie tatsächlich bestehen.

GitHub Pages liefert `main` aus dem Stammverzeichnis aus. Die mitgelieferten Schriften DM Sans stehen unter der [SIL Open Font License](fonts/OFL.txt).

Die Wellenberechnung aus Vera und die Sonnenposition aus IRIS stehen unter der MIT-Lizenz. [Quellen und Lizenztexte](NOTICE.txt)
