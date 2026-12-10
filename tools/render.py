"""Erzeugt die statischen Portfolio-Seiten. Benötigt nur Python 3."""
import json
import struct
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
projects = json.loads((ROOT / "daten/projekte.json").read_text())
esc = lambda t: escape(str(t), quote=True)

def icon(shape):
    paths = {'open': 'M5 15 15 5 M6 5h9v9', 'back': 'M16 10H4m6-6-6 6 6 6', 'zoom': 'M10 3v14M3 10h14'}
    return f'<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="{paths[shape]}"/></svg>'

def dimensions(name):
    data = (ROOT / f"assets/arbeiten/{name}.webp").read_bytes()
    codec = data[12:16]
    if codec == b'VP8X':
        return (int.from_bytes(data[24:27], 'little')+1, int.from_bytes(data[27:30], 'little')+1)
    if codec == b'VP8 ':
        return struct.unpack('<HH', data[26:30])
    if codec == b'VP8L':
        n = int.from_bytes(data[21:25], 'little')
        return (1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff))
    raise ValueError(f'Unbekanntes Bildformat für {name}')

def photo(prefix,name,alt,sizes,priority=False):
    base = f'{prefix}assets/arbeiten/{esc(name)}'
    w,h=dimensions(name)
    return (f'<img src="{base}.webp" srcset="{base}-klein.webp 720w, {base}.webp {w}w" sizes="{esc(sizes)}" '
            f'width="{w}" height="{h}" alt="{esc(alt)}" '+ ('fetchpriority="high"' if priority else 'loading="lazy"') + ' decoding="async">')

def header(prefix,home):
    base = prefix if not home else ''
    return f'''<a class="skip" href="#inhalt">Zum Inhalt</a>
<header><div class="wrap top"><a class="brand" href="{base or '#anfang'}" aria-label="Alexander Radke, Startseite"><img src="{prefix}assets/zeichen.svg" width="38" height="32" alt=""><span>Alexander Radke</span></a>
<nav aria-label="Hauptnavigation"><a href="{base}#industrial">Industrial Design</a><a href="{base}#privat">Private Projekte</a><a href="{base}#haltung">Zur Person</a></nav></div></header>'''

def doc(title,desc,body,prefix='',home=False,preview='transport-varianten'):
    meta=f'https://alexanderr1991.github.io/alexander-radke/assets/arbeiten/{preview}.webp'
    gallery='' if home else f'<link rel="stylesheet" href="{prefix}galerie.css"><script defer src="{prefix}galerie.js"></script>'
    return f'''<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#161c20">
<title>{esc(title)}</title><meta name="description" content="{esc(desc)}"><meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:type" content="website"><meta property="og:image" content="{meta}">
<link rel="icon" href="{prefix}assets/zeichen.svg" type="image/svg+xml"><link rel="stylesheet" href="{prefix}stil.css">{gallery}</head>
<body id="anfang">{header(prefix,home)}<main id="inhalt">{body}</main>
<footer><div class="wrap foot"><span>Alexander Radke <span class="slash">/</span> Portfolio</span><a href="#anfang">Zum Seitenanfang</a></div></footer></body></html>'''

def card(i,p):
    alt=next(x[2] for x in p['bilder'] if x[0]==p['karte'])
    n=len(p['bilder'])
    return f'''<article class="card"><a href="projekte/{p['slug']}/">
<div class="thumb {p['slug']}">{photo('',p['karte'],alt,'(max-width: 700px) 91vw, 45vw')}<span class="opencue" aria-hidden="true">{icon('open')}</span></div>
<div class="card-label meta"><span>{esc(p['fach'])}</span><span>{n:02d} {'Ansichten' if n!=1 else 'Ansicht'}</span></div>
<h3>{esc(p['titel'])}</h3><p>{esc(p['kurz'])}</p></a></article>'''

def home():
    heroalt=projects[1]['bilder'][0][2]
    cards=''.join(card(i,p) for i,p in enumerate(projects))
    body=f'''<section class="hero"><div class="wrap hero-grid">
<div class="hero-copy"><p class="meta eyebrow"><span class="stripe"></span> Portfolio</p><h1>Alexander<br>Radke<span class="dot">.</span></h1>
<p class="intro">Ich mache sichtbar, wie Technik funktioniert. Manchmal braucht es dafür einen Hallenplan, manchmal nur den Blick auf einen Greifer.</p>
<div class="hero-actions"><a class="solid" href="#industrial">Industrial Design</a><a class="under" href="#privat">Private Projekte</a></div></div>
<a class="hero-figure" href="projekte/transportfahrzeuge/" aria-label="Bildserie Transportfahrzeuge öffnen"><figure><div class="hero-img">{photo('','transport-varianten',heroalt,'(max-width: 820px) 100vw, 61vw',True)}</div>
<figcaption><span class="meta"><span class="tick"></span> Aus der Serie</span><span>Transportfahrzeuge <span aria-hidden="true">{icon('open')}</span></span></figcaption></figure></a></div></section>
<div id="werke"></div><section class="wrap work" id="industrial" aria-labelledby="industrial-title"><p class="meta brow"><span class="glyph"></span> Berufliche Arbeiten</p>
<div class="section-intro"><h2 id="industrial-title">Industrial Design<span>.</span></h2><p>Anlagenlayouts, Fahrzeugkonzepte und Maschinenstudien aus meiner Arbeit bei EBAWE Anlagentechnik und der PROGRESS GROUP.</p></div>
<div class="cards">{cards}</div></section>
<section class="private" id="privat" aria-labelledby="priv-title"><div class="wrap private-grid"><div><p class="meta eyebrow"><span class="stripe"></span> Freie Arbeiten</p><h2 id="priv-title">Private Projekte<span>.</span></h2>
<p>Hier bekommen meine eigenen Entwürfe und Experimente ihren Platz. Die erste Auswahl folgt.</p></div>
<div class="blank-sheet"><span class="register corner-a" aria-hidden="true"></span><span class="register corner-b" aria-hidden="true"></span><span class="register corner-c" aria-hidden="true"></span><span class="register corner-d" aria-hidden="true"></span><div class="sheet-symbol" aria-hidden="true"></div><span class="meta">Platz für die erste Arbeit</span></div></div></section>
<section class="wrap bio" id="haltung" aria-labelledby="bio-title"><div class="bio-label"><span class="glyph"></span><h2 id="bio-title" class="meta">Zur Person</h2></div>
<div><p class="motto">Strebe nach Vollkommenheit.</p><p class="bio-copy">Mich interessiert, was eine andere Ansicht verrät. Von oben sehe ich die Wege durch eine Halle. Gehe ich näher heran, sehe ich, wie ein Greifer einen Stab fasst. Die Wahl des Blickwinkels gehört für mich genauso zum Entwurf wie die Konstruktion selbst.</p>
<a class="bio-link" href="https://github.com/AlexanderR1991/Vera">Auch von mir <span aria-hidden="true">/</span> Vera auf GitHub</a></div></section>'''
    (ROOT/'index.html').write_text(doc('Alexander Radke · Industrial Design und private Projekte','Portfolio von Alexander Radke mit Anlagenvisualisierungen, Transportfahrzeugen, Maschinenstudien und freien Arbeiten.',body,home=True))

def case(i,p):
    prefix='../../'
    figs=[]
    for j,(im,caption,alt) in enumerate(p['bilder']):
        a=f'assets/arbeiten/{im}.webp'
        figs.append(f'''<figure class="project-fig"><a class="art-link" data-lightbox data-group="{p['slug']}" data-caption="{esc(caption)}" data-alt="{esc(alt)}" href="{prefix}{a}" aria-label="{esc(caption)} vergrößern">{photo(prefix,im,alt,'(max-width: 800px) 94vw, 80vw',j==0)}<span class="enlarge" aria-hidden="true">{icon('zoom')}</span></a>
<figcaption><span class="meta">{j+1:02d} / {len(p['bilder']):02d}</span> {esc(caption)}</figcaption></figure>''')
    nextp=projects[(i+1)%len(projects)]
    body=f'''<div class="wrap casehead"><a class="back" href="../../#industrial">{icon('back')} Alle beruflichen Arbeiten</a><p class="meta brow"><span class="glyph"></span> Industrial Design <span>/</span> {esc(p['fach'])}</p>
<h1>{esc(p['titel'])}<span>.</span></h1><p class="deck">{esc(p['intro'])}</p><p class="credit">Beruflicher Kontext · EBAWE Anlagentechnik / PROGRESS GROUP</p></div>
<section class="wrap gallery" aria-label="Bildserie {esc(p['titel'])}">{''.join(figs)}</section>
<div class="wrap next"><p class="meta">Nächste Bildserie</p><a href="../{nextp['slug']}/">{esc(nextp['titel'])} {icon('open')}</a></div>'''
    dest=ROOT/'projekte'/p['slug'];dest.mkdir(parents=True,exist_ok=True)
    (dest/'index.html').write_text(doc(p['titel']+' · Alexander Radke',p['kurz'],body,prefix,preview=p['karte']))

if __name__=='__main__':
    home()
    for i,p in enumerate(projects):
        case(i,p)
