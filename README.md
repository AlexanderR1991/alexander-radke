# Alexander Radke

[**3D-Netz**](https://alexanderr1991.github.io/alexander-radke/) · [**Projektlabor**](https://alexanderr1991.github.io/alexander-radke/labor.html) · [**Alle Repos**](https://alexanderr1991.github.io/alexander-radke/labor.html#repos) · [**Netz als JSON**](network.json) · [**Arbeitsweise für KI und Menschen**](AGENTS.md)

Sieben Projekte bilden das Netz. Das achte Repo ist diese Übersicht. Es sammelt die öffentlichen Projektstände, vergleicht Ergebnisse und macht Methoden für neue Versuche auffindbar.

## Im Labor

[**Verschiebe den Damm**](https://alexanderr1991.github.io/alexander-radke/labor.html#damm). TERRA liefert die Idee, das Raster zu verschieben. November liefert die Frage, welche Zellen das Wasser erreichen kann. Bei einer von acht Lagen zeigt das grobe Raster einen Durchgang, obwohl der konstruierte Damm geschlossen ist. Schalte die echte Lücke ein, um beide Auflösungen zu prüfen. [Versuchsaufbau](tools/learning.md)

- [Befunde](https://alexanderr1991.github.io/alexander-radke/labor.html#result) zeigen, wie sich doppelte Ergebnisse erkennen lassen und was beim Weglassen eines Tagespaars an der Mulde passiert. Die Belege verweisen auf feste Dateistände.
- [Ideen](https://alexanderr1991.github.io/alexander-radke/labor.html#idea) enthalten Fragen mit Versuch und Gegenprobe. Neben zwei ausgearbeiteten Vorschlägen verbindet ein Skript die Methoden und offenen Fragen aus [methods.json](methods.json) anhand gemeinsamer Typen. Die Vorschläge werden nicht als Befunde gewertet.
- [Repos](https://alexanderr1991.github.io/alexander-radke/labor.html#repos) zeigt den gespeicherten [Index](inventory.json). „Stände vergleichen“ fragt das öffentliche GitHub-Profil und bis zu 18 aktuelle Zweigstände ab. Der Vergleich bleibt im Browser. Der gespeicherte Verlauf wächst bei einem neuen geprüften Indexlauf. [Anleitung](AGENTS.md)

## Heute über Gizeh

[IRIS → GIZA](https://alexanderr1991.github.io/alexander-radke/#iris-giza) verwendet die Koordinaten von [Cheops](https://alexanderr1991.github.io/GIZA/#khufu). Beim Öffnen lädt der Browser das Ortsregister aus GIZA und die öffentlichen Rechen- und Lesemodule aus IRIS. Fällt das Ortsregister aus, kennzeichnet die Ansicht den gespeicherten Kartenstand. „Aktualisieren“ ruft die Beobachtungen erneut ab. „JSON laden“ sichert den Stand mit Quellen, Einheiten, Zeit und Verfügbarkeit.

| Kanal | Was lässt sich prüfen? |
| --- | --- |
| [IRIS](https://github.com/AlexanderR1991/IRIS/blob/main/docs/js/space.js) | Heutiger Sonnenstand nach Geräteuhr und geometrischer Schatten je Meter auf ebener Fläche |
| [Open-Meteo](https://open-meteo.com/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Regionaler Modellwert am IRIS-Stadtpunkt mit Abstand der Modellzelle zur Pyramide |
| [USGS](https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson) | Katalogeinträge ab Magnitude 2,5 innerhalb von 300 km in 24 Stunden |
| [IRIS Weltnews](https://github.com/AlexanderR1991/IRIS/tree/weltnews) | Hinweise auf Archäologie in Gizeh aus Titeln mit Orts- und Themenbezug |
| [NASA EOSDIS GIBS](https://worldview.earthdata.nasa.gov/) | MODIS Terra in natürlichen Farben für denselben Ausschnitt im Niltal. Zieltermine sind vor 32 und vor 2 Tagen. Bei Lücken kommen bis zu drei frühere Tage je Bild infrage. Bei nur einem Treffer suchen wir rund 62 Tage zurück nach einem Archivbild. Die Beschriftung nennt die verwendeten Tage. |

Die Anfragen laufen vom Browser zu den genannten Diensten einschließlich GitHub Pages und GitHub Raw. Das Fenster fragt keinen Nutzerstandort ab. Ein leerer Katalog und eine nicht erreichbare Quelle haben unterschiedliche Anzeigen. Momentaufnahmen bleiben getrennt von den archäologischen Messungen. Lufttrübung und Wolken können Unterschiede zwischen den Bildern erzeugen.

## Beispiele

Wie kommen die drei Pyramiden von Gizeh in einen Radarvergleich auf der Venus? [Die Verbindung zwischen GIZA und VENUS](https://alexanderr1991.github.io/alexander-radke/#venus-giza) erklärt den Versuch und führt zur Quelle.

## Das Netz lesen

Fahre mit der Maus über eine Form oder wähle sie mit Tab. Die Vorschau zeigt die Aufgabe des Projekts und den letzten öffentlichen Commit auf `main`. Bei einer Linie siehst du, wie die Projekte zusammenhängen. Klick, Antippen oder Enter öffnet die Details mit Links zu den Commits und zum jeweiligen Beleg. Escape schließt die Vorschau oder die Details.

Eine Pfeilspitze **→** zeigt, woher die Messwerte, die Methode oder die Referenz stammen und wo sie verwendet werden. Bei einem Direktlink folgt der Pfeil dem Weg des Besuchers. **↔** steht für einen gemeinsamen Vergleich oder eine Diskussion. Die Lichtpunkte folgen dieser Lesart. Die Bewegung ist eine Illustration. Der Zeitpunkt eines Commits bezieht sich auf das gesamte Projekt und sagt nichts über einen Datenaustausch aus.

| Projekt | Thema | Direkte Nachbarn |
| --- | --- | --- |
| [Vera](https://github.com/AlexanderR1991/Vera) | Offene KI | IRIS, November, VENUS, GIZA, SINGULARITY |
| [IRIS](https://github.com/AlexanderR1991/IRIS) | Weltbeobachtung | Vera, GIZA |
| [November](https://github.com/AlexanderR1991/November) | Zivile Rettung | Vera |
| [VENUS](https://github.com/AlexanderR1991/VENUS) | Planetenforschung | Vera, GIZA, TERRA |
| [GIZA](https://github.com/AlexanderR1991/GIZA) | Archäologie | Vera, IRIS, VENUS, TERRA |
| [TERRA](https://github.com/AlexanderR1991/TERRA) | Geländeanalyse | GIZA, VENUS |
| [SINGULARITY](https://github.com/AlexanderR1991/PROMETHEUS) | Linux-Spielplatz | Vera |

## Singularität

Vera steht ohne Winkelkreis im Zentrum der 3D-Ansicht. Feine Lichtfäden bilden eine Welle mit drei Bögen um den schwarzen Kern. Sie reagiert auf den Mauszeiger.

Der orange Punkt auf der Welle und die sechs anderen Skulpturen folgen einem **Zwölf-Sekunden-Zyklus**. Das [Instrument](instrument.js) am unteren Rand zeigt, wie sich der Radius des Punkts mit der Phase φ ändert. Bei 30° pro Sekunde durchläuft `r = 180 + 42 cos(φ)` Werte von 138 bis 222 in Modelleinheiten. Drehen und Zoomen ändern nur die Ansicht. Wo Platz ist, läuft die Markierung auf der Kosinuskurve mit.

Die geneigte Lichtscheibe in [horizon.js](horizon.js) besteht aus 94 Bahnen. Die inneren laufen schneller. Für den Abstand r vom Zentrum ändert sich die Winkelgeschwindigkeit proportional zu r⁻³ᐟ². Der Blickwinkel ergibt sich aus der Kameraposition und der festen Scheibenachse. Eine gezeichnete Krümmung am Kern und eine schwächere Spiegelung auf der Gegenseite erzeugen den Linseneindruck. Die Darstellung ist eine künstlerische Annäherung. Aus ihr lassen sich keine astrophysikalischen Messwerte ablesen.

Die Stärke der Lichtbahnen und die Neigung der Scheibe sind Gestaltungsmittel. Wenn du auf ein Projekt zeigst oder es mit Tab auswählst, treten seine Verbindungen farbig hervor. Die Bedeutung jeder Verbindung steht im jeweiligen Detailfenster.

## Im Raum navigieren

Das Netz öffnet sich in **3D**. Ziehe mit der Maus oder einem Finger, um die sieben Projekte zu drehen und zu kippen. Mit den Pfeiltasten drehst du die Kamera schrittweise. Halte die Umschalttaste für feinere Schritte gedrückt.

- Mit dem Mausrad, zwei Fingern oder **+** und **−** zoomst du. Mit Umschalt und Ziehen oder mit zwei Fingern verschiebst du den Ausschnitt.
- Das Orbit-Symbol neben der Pause startet eine automatische Umrundung. Beim Erkunden eines Knotens oder einer Linie wartet die Kamera. Sobald du selbst drehst, übernimmst du die Steuerung.
- Die Taste **Pos1** und der Rahmen zwischen den Zoomtasten holen alles wieder in die Ausgangslage. Das hilft auch, wenn aus einem Blickwinkel zwei Projekte hintereinanderstehen.
- **2D** öffnet die ebene Karte zum Verschieben. **Liste** zeigt alle sieben Projekte ohne Animation. Die Adresse im Browser verlinkt direkt auf das geöffnete Detail.

## Neun Verbindungen

| Richtung | Was beide Projekte verbindet |
| --- | --- |
| [GIZA → Vera](https://alexanderr1991.github.io/alexander-radke/#vera-giza) | Dachbalken der Königskammer als JSON-Messreihe |
| [VENUS → Vera](https://alexanderr1991.github.io/alexander-radke/#vera-venus) | Radardaten für neun Abbildungen |
| [Vera → IRIS](https://alexanderr1991.github.io/alexander-radke/#vera-iris) | Quellenprobe für Vera Weltnews |
| [IRIS → GIZA](https://alexanderr1991.github.io/alexander-radke/#iris-giza) | Aktuelle Ortsdaten beim Aufruf am Kartenpunkt Cheops |
| [GIZA → VENUS](https://alexanderr1991.github.io/alexander-radke/#venus-giza) | Die Lage der Pyramiden als Referenz für Radarbilder |
| [Vera ↔ November](https://alexanderr1991.github.io/alexander-radke/#vera-november) | Zwei Sichtweisen auf eine Einsatzentscheidung |
| [VENUS ↔ TERRA](https://alexanderr1991.github.io/alexander-radke/#venus-terra) | Derselbe Ausschnitt eines Höhenmodells in vier Rasterweiten |
| [GIZA ↔ TERRA](https://alexanderr1991.github.io/alexander-radke/#giza-terra) | Die Cheopspyramide mit veränderter Resthöhe |
| [Vera ┄ SINGULARITY](https://alexanderr1991.github.io/alexander-radke/#vera-prometheus) | Fortführung der Desktop-Versuche aus Vera im Linux-Labor |

Die gestrichelte Verbindung zeigt die Herkunft der Versuche. Für die anderen acht Verbindungen gibt es eine Rechnung.

## Woher kommt der Stand?

Die erste Vorschau oder Detailansicht eines Projekts ruft den öffentlichen GitHub-Endpunkt `https://api.github.com/repos/AlexanderR1991/{Repo}/commits/main` auf. Für **SINGULARITY** lautet der Repo-Name auf GitHub weiterhin `PROMETHEUS`. Die Abfrage sendet weder Anmeldedaten noch die Seitenadresse. GitHub erhält dabei die üblichen Verbindungsdaten. Verwendet werden nur die Commit-ID und das Datum des Commits in der Zeitzone Europe/Berlin. Ein Klick in der Detailansicht öffnet genau diesen Stand auf GitHub.

Der Browser merkt sich die Antwort bis zum Neuladen, auch wenn sie fehlschlägt. Bei fehlender Verbindung oder ausgeschöpftem GitHub-Kontingent bleibt ein Link zur Historie. Die Geometrie und die Projekttexte bleiben nach dem Laden auch ohne Netzverbindung lesbar.

## Mathematik auf den Lichtbahnen

Alle acht Sekunden erscheint eine andere Rechnung. Tippe auf die Rechnung oder die Linie, um die Zeichnung zu öffnen. Der Regler ändert die Eingabe, die Formel und das Bild zusammen. Die neue Wahl bleibt beim Schließen für den laufenden Besuch erhalten. Auf dem Desktop lassen sich die Verbindungen auch mit der Maus hervorheben. Ein Klick auf das Instrument oder **Mathematik** blendet die Anzeige aus. Die Pause hält auch die Wellen an. Reduzierte Bewegung wird berücksichtigt.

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

In [sculptures.js](sculptures.js) öffnet und schließt IRIS eine Blende mit neun Lamellen. Bei November läuft ein Wellenpaket über ein Gitter. Um die gewellten Breitenkreise von VENUS zieht ein Lichtpunkt seine Bahn. Bei SINGULARITY wandert ein Impuls durch drei übereinanderliegende Platten.

Der bewegliche Höhenschnitt bei GIZA verläuft parallel zur Grundfläche. Die Höhe `h` illustriert die Schnittlage im Pyramidenmodell mit 230,35 m Seitenlänge und 146,60 m Höhe. Sie ist kein archäologischer Befund. TERRA zeigt ein synthetisches Relief. Die Messdaten der Geländeversuche findest du in den verlinkten Quellen.

In **2D** bleibt das ursprüngliche Farbschema erhalten. Um Veras offenen Kreis überlagern sich Wellen mit 2, 3 und 5 Wellenbergen. Das Vorzeichen zeigt die Abweichung vom Grundradius. In beiden Ansichten breitet sich ein Impuls über 144 gekoppelte Punkte aus. [wave.js](wave.js) berechnet die Bewegung in Schritten von 1/120 Sekunde.

Im 3D-Modus zeichnet der Browser die Skulpturen aus einzelnen Raumpunkten und Kurven. Der Sternenhimmel bewegt sich in zwei Ebenen mit der Kamera. Die Startansicht ist für Hoch- und Querformat getrennt angeordnet. Größe, Abstand und Tiefe sind gestalterische Entscheidungen. Veras leuchtendes Zeichen bleibt auch dann lesbar, wenn du seitlich auf den Wellenring blickst.

Jede Verbindung folgt einer kubischen Bézierkurve. Im 3D-Modus werden die projizierten Kontrollpunkte mit ihrer Kameradistanz gewichtet. So liegen die Lichtpunkte, die Rechenzeichen und die anklickbare Linie auch beim Drehen auf derselben Raumkurve. Leicht versetzte Kontrollpunkte erzeugen ein Bündel aus feinen Lichtspuren. Dieselbe Mittellinie dient zur Auswahl mit Maus und Finger.

## Lokal prüfen und ergänzen

Starte einen statischen HTTP-Server im Ordner und öffne die Startseite über localhost. Es gibt keinen Build-Schritt. Schriften und Zeichenroutinen liegen lokal. Externe Abrufe sind für die Projektstände und das Beobachtungsfenster erforderlich.

```sh
node --test graph.test.cjs tools/*.test.mjs exchange/*.test.mjs
python3 -m http.server 8000 --bind 127.0.0.1
```

Die Auswahl ist redaktionell gepflegt. Neue öffentliche Projekte in `graph.js` mit zwei Positionen für Quer- und Hochformat ergänzen. Die 3D-Form in `sculptures.js` anlegen und Tiefe sowie Beschriftungsbreite in `space.js` ergänzen. In `art.js` die 2D-Form zeichnen und registrieren. Für eine neue quantitative Verbindung eine Berechnung in `math.js`, die passende Zeichnung in `figures.js` sowie Reihenfolge und Platz der Anzeige in `app.js` ergänzen. Für jede Verbindung beide Projekt-IDs, die Herkunft `from` (bei Vergleichen `null`), die Art `kind`, den Gegenstand `payload`, eine kurze Erklärung und den Beleg angeben. Anschließend die Übersicht oben, die Seitendaten und die Tests aktualisieren. Geplante Verknüpfungen erst aufnehmen, sobald sie tatsächlich bestehen.

GitHub Pages liefert `main` aus dem Stammverzeichnis aus. Die mitgelieferten Schriften DM Sans stehen unter der [SIL Open Font License](fonts/OFL.txt).

Die Wellenberechnung aus Vera und die Sonnenposition aus IRIS stehen unter der MIT-Lizenz. [Quellen und Lizenztexte](NOTICE.txt)
