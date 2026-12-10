"""Prüft die statische Website ohne zusätzliche Pakete oder Netzwerkzugriff."""

from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
IMAGE_TYPES = {".avif", ".gif", ".jpeg", ".jpg", ".png", ".svg", ".webp"}


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.ids = Counter()
        self.headings = 0
        self.lang = ""
        self.links = []
        self.problems = []

    def issue(self, line, msg):
        self.problems.append(f"{self.path.relative_to(ROOT)}:{line}: {msg}")

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        line = self.getpos()[0]
        if values.get("id"):
            self.ids[values["id"]] += 1
        if tag == "h1":
            self.headings += 1
        if tag == "html":
            self.lang = values.get("lang", "") or ""
        if tag == "base" and "href" in values:
            self.issue(line, "<base href> überschreibt den relativen Projektpfad.")
        if tag == "img" and values.get("alt") is None:
            self.issue(line, "Bild ohne alt-Attribut.")
        gallery = "data-lightbox" in values
        if gallery and (tag != "a" or not values.get("href")):
            self.issue(line, "Eine Galerieansicht braucht einen funktionierenden <a href>-Link.")
        for attr in ("src", "href", "poster", "srcset"):
            if attr not in values:
                continue
            value = (values[attr] or "").strip()
            if not value:
                self.issue(line, f"Leeres Attribut {attr}.")
                continue
            urls = srcset_urls(value) if attr == "srcset" else [value]
            for url in urls:
                self.links.append((line, url, gallery and attr == "href"))


def srcset_urls(value):
    """Erfasst URL-Kandidaten, einschließlich des Kommas einer data:-URL."""
    token = re.compile(r"(?:data:[^\s]+|[^,\s]+)(?=[\s,]|$)", re.I)
    pos = 0
    while pos < len(value):
        if value[pos].isspace() or value[pos] == ",":
            pos += 1
            continue
        match = token.match(value, pos)
        if not match:
            break
        url = match.group()
        yield url.rstrip(",")
        pos = match.end()
        if not url.endswith(","):
            comma = value.find(",", pos)
            pos = len(value) if comma == -1 else comma + 1


def check_url(page, line, value, gallery, pages):
    url = urlsplit(value)
    if gallery and (url.scheme or url.netloc or Path(url.path).suffix.lower() not in IMAGE_TYPES):
        page.issue(line, f"Galerie-Link führt ohne JavaScript nicht direkt zu einer lokalen Bilddatei: {value}")
    if url.scheme == "javascript":
        page.issue(line, f"Link benötigt JavaScript: {value}")
    if url.scheme or url.netloc:
        return
    path = unquote(url.path)
    if path.startswith("/") or "\\" in path:
        page.issue(line, f"Pfad ist nicht relativ zum GitHub-Pages-Projekt: {value}")
        return
    target = (page.path.parent / path).resolve() if path else page.path
    if not target.is_relative_to(ROOT):
        page.issue(line, f"Pfad verlässt das Website-Verzeichnis: {value}")
        return
    if target.is_dir():
        target = target / "index.html"
    if not target.is_file():
        page.issue(line, f"Ziel fehlt: {value}")
        return
    anchor = unquote(url.fragment)
    if anchor and target in pages and anchor not in pages[target].ids:
        page.issue(line, f"Sprungziel fehlt: {value}")


def main():
    pages = {}
    if not (ROOT / "index.html").is_file():
        print("index.html fehlt.", file=sys.stderr)
        return 1
    for path in sorted(ROOT.rglob("*.html")):
        if any(part.startswith(".") for part in path.relative_to(ROOT).parts):
            continue
        page = Page(path)
        page.feed(path.read_text(encoding="utf-8"))
        page.close()
        if page.headings != 1:
            page.issue(1, f"Erwartet genau eine h1, gefunden: {page.headings}.")
        if page.lang.lower().split("-")[0] != "de":
            page.issue(1, 'Deutsch als Dokumentsprache fehlt.')
        for name, count in page.ids.items():
            if count > 1:
                page.issue(1, f'ID „{name}“ mehrfach vergeben.')
        pages[path] = page
    for page in pages.values():
        for line, url, gallery in page.links:
            check_url(page, line, url, gallery, pages)
    problems = [problem for page in pages.values() for problem in page.problems]
    if problems:
        print("\n".join(problems), file=sys.stderr)
        return 1
    links = sum(len(page.links) for page in pages.values())
    images = sum(gallery for page in pages.values() for _, _, gallery in page.links)
    print(f"OK: {len(pages)} HTML-Seiten, {links} Verweise, {images} Direktlinks zu Galeriebildern.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
