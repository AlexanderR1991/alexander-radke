"""Prüft die grundlegenden Inhalte und lokalen Verweise der statischen Website."""
import re
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


class Document(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = []

    def handle_starttag(self, name, attrs):
        self.tags.append((name, dict(attrs)))


html = (ROOT / "index.html").read_text()
doc = Document()
doc.feed(html)
ids = Counter(attrs["id"] for _, attrs in doc.tags if "id" in attrs)
assert all(n == 1 for n in ids.values())
assert sum(name == "h1" for name, _ in doc.tags) == 1
assert '<p class="motto">Strebe nach Vollkommenheit.</p>' in html
for name, attrs in doc.tags:
    if name == "img":
        assert "alt" in attrs
    for attr in ("src", "href"):
        if attr not in attrs:
            continue
        dest = urlsplit(attrs[attr])
        if dest.scheme or dest.netloc:
            continue
        if dest.fragment:
            assert dest.fragment in ids, dest.fragment
        if dest.path:
            assert (ROOT / dest.path).is_file(), dest.path
for asset in re.findall(r"url\(['\"]?([^'\")]+)", (ROOT / "stil.css").read_text()):
    assert (ROOT / asset).is_file(), asset
for svg in (ROOT / "assets").glob("*.svg"):
    ElementTree.parse(svg)
print("OK: HTML-Ziele, lokale Medien, Schriftdateien, SVG und Leitsatz.")
