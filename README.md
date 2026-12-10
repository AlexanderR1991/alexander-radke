# Alexander Radke

Persönliches Atelier von Alexander Radke. „Strebe nach Vollkommenheit.“

## GitHub Pages

Die Website liegt direkt im Hauptverzeichnis. In **Settings → Pages** unter **Build and deployment** die Quelle **Deploy from a branch** wählen, anschließend **main** und **/(root)** speichern. Änderungen auf `main` werden dann über GitHub Pages veröffentlicht. Alle lokalen Verweise sind relativ, damit sie unter dem Projektpfad funktionieren.

## Lokal ansehen und prüfen

`index.html` lässt sich direkt im Browser öffnen. Mit `python3 tests/check.py` lassen sich Verweise, Schriftdateien und SVGs prüfen.

## Eigene Werke ergänzen

Den Abschnitt `id="werke"` in `index.html` mit der ersten Auswahl ergänzen. Bilder unter `assets/werke/` ablegen, mit Titel und Alternativtext versehen und gegebenenfalls Entstehungsjahr und Medium ergänzen.

## Gestaltung

Die Nautilusschale wurde als Illustration für diese Website generiert. Die geometrische Ansicht veranschaulicht eine logarithmische Spirale. Latin Modern Roman von Bogusław Jackowski und Janusz M. Nowacki wird lokal ausgeliefert. Die Lizenzinformationen stehen in [assets/fonts/LICENSE.txt](assets/fonts/LICENSE.txt).
