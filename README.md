# Alexander Radke · Portfolio

[Öffentliche Website](https://alexanderr1991.github.io/alexander-radke/)

Die Startseite führt in **Industrial Design** und **Private Projekte**. Vier berufliche Bildserien zeigen Anlagenlayouts, Transportfahrzeuge, Maschinenstudien und einen Interface-Entwurf aus dem Umfeld von EBAWE Anlagentechnik und der PROGRESS GROUP. Die privaten Arbeiten folgen. Die beruflichen Ansichten zeigen auch Konzept- und Arbeitsstände.

## Pflege

- Inhalte und Reihenfolge der beruflichen Serien stehen in `daten/projekte.json`. Jedes Bild hat einen Dateinamen, eine Bildunterschrift und einen Alternativtext.
- Unter `assets/arbeiten/` liegen ausschließlich die für das Web aufbereiteten Abbildungen. Pro Motiv gibt es eine große WebP-Datei und eine 720 Pixel breite Fassung mit `-klein` im Namen.
- Der Text der Startseite und die Seitenvorlagen stehen in `tools/render.py`. Nach einer Änderung `python3 tools/render.py` und `python3 tests/check.py` ausführen und die erzeugten HTML-Seiten mit einchecken.
- Für lokale Vorschauen `python3 -m http.server 8000` im Projektordner starten. GitHub Pages veröffentlicht die fertigen Seiten aus `main`, Ordner `/ (root)`.
- Die Bilder sind auch bei deaktiviertem JavaScript erreichbar. Mit JavaScript bietet die Galerie Vergrößerung und Navigation innerhalb einer Serie.

## Gestaltung und Bildmaterial

Die Website ist das persönliche Portfolio von Alexander Radke. Firmenzeichen und Projektbezeichnungen in den eingereichten Arbeiten gehören zu deren beruflichem Kontext. Die Darstellung im Portfolio erteilt keine pauschale Lizenz zur Weiterverwendung der Abbildungen.
