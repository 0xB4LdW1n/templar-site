#!/usr/bin/env python3
"""Rewrite the <symbol> sprite in site/index.html from Flaticon UIcons (bold straight).

UIcons ship as a webfont only, so the glyph outlines are read from the .woff and written out as
SVG paths on a 24 x 24 box, fill=currentColor. Ids stay the same: markup and JS do not change.

    npm pack @flaticon/flaticon-uicons && tar -xzf flaticon-*.tgz      # -> ./package
    python3 -m venv venv && venv/bin/pip install fonttools
    venv/bin/python tools/uicons.py path/to/package [--sheet out.svg]

Licence: Flaticon free licence, attribution required (footer line "Icone: UIcons di Flaticon").
Symbols not listed in ICONS (our own marks, the Simple Icons brand marks) are left alone.
"""
import glob, os, re, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

HERE = os.path.dirname(os.path.abspath(__file__))
HTML = os.path.join(HERE, "..", "site", "index.html")

# symbol id -> (set, glyph name, ring): ring draws our coin circle around a glyph scaled to fit inside
ICONS = {
    "i-person": ("bold", "user", False),
    "i-bank": ("bold", "bank", False),
    "i-lock": ("bold", "lock", False),
    "i-lock-open": ("bold", "unlock", False),
    "i-blocks": ("bold", "cubes", False),
    "i-btc": ("bold", "bitcoin-sign", True),
    "i-usd": ("bold", "dollar", True),
    "g-btc": ("bold", "bitcoin-sign", False),
    "g-usd": ("bold", "dollar", False),
    "i-tag": ("bold", "tags", False),
    "i-check": ("bold", "check", False),
    "i-swap": ("bold", "exchange", False),
    "i-link": ("bold", "link", False),
    "i-pen": ("bold", "signature", False),
    "i-send": ("bold", "paper-plane", False),
    "i-shield": ("bold", "shield-check", False),
    "i-flag": ("bold", "flag", False),
    "i-arrow": ("bold", "arrow-right", False),
    "i-mail": ("bold", "envelope", False),
    "i-team": ("bold", "users", False),
    "i-play": ("bold", "play", False),
    "i-pause": ("bold", "pause", False),
    "i-prev": ("bold", "angle-left", False),
    "i-next": ("bold", "angle-right", False),
    "i-github": ("brands", "github", False),
}
FILES = {"bold": ("bold/straight.css", "uicons-bold-straight-*.woff", "fi-bs-"),
         "brands": ("brands/all.css", "uicons-brands-*.woff", "fi-brands-")}


def load(pkg, kind):
    css_rel, woff_glob, prefix = FILES[kind]
    css = open(os.path.join(pkg, "css", css_rel), encoding="utf-8").read()
    codes = {m.group(1): int(m.group(2), 16)
             for m in re.finditer(r"\.%s([a-z0-9-]+):before\s*\{\s*content:\s*\"\\([0-9a-fA-F]+)\"" % re.escape(prefix), css)}
    font = TTFont(glob.glob(os.path.join(pkg, "css", woff_glob))[0])
    return codes, font


def path_for(font, code, box=24.0, inset=0.0):
    gs, cmap = font.getGlyphSet(), font.getBestCmap()
    g = gs[cmap[code]]
    bp = BoundsPen(gs); g.draw(bp)
    x0, y0, x1, y1 = bp.bounds
    side = max(x1 - x0, y1 - y0)
    k = (box - 2 * inset) / side
    # centre the glyph in the box, flip y (font units point up)
    dx = inset + (box - 2 * inset - (x1 - x0) * k) / 2 - x0 * k
    dy = inset + (box - 2 * inset - (y1 - y0) * k) / 2 + y1 * k
    pen = SVGPathPen(gs, ntos=lambda v: ("%.2f" % v).rstrip("0").rstrip("."))
    g.draw(TransformPen(pen, (k, 0, 0, -k, dx, dy)))
    return pen.getCommands()


def main():
    pkg = sys.argv[1]
    sheet = sys.argv[sys.argv.index("--sheet") + 1] if "--sheet" in sys.argv else None
    loaded, symbols = {}, {}
    for sid, (kind, name, ring) in ICONS.items():
        if kind not in loaded: loaded[kind] = load(pkg, kind)
        codes, font = loaded[kind]
        if name not in codes: sys.exit("missing glyph: %s/%s" % (kind, name))
        if ring:
            body = '<circle cx="12" cy="12" r="10.6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="%s"/>' % path_for(font, codes[name], inset=6.2)
        else:
            body = '<path d="%s"/>' % path_for(font, codes[name], inset=1.0 if sid.startswith("i-") else 3.0)
        symbols[sid] = '<symbol id="%s" viewBox="0 0 24 24" fill="currentColor">%s</symbol>' % (sid, body)

    html = open(HTML, encoding="utf-8").read()
    added = []
    for sid, sym in symbols.items():
        pat = re.compile(r'<symbol id="%s"[^>]*>.*?</symbol>' % re.escape(sid), re.S)
        if pat.search(html): html = pat.sub(lambda _m: sym, html, count=1)
        else: added.append("  " + sym)
    if added: html = html.replace("</defs></svg>", "\n".join(added) + "\n</defs></svg>", 1)
    open(HTML, "w", encoding="utf-8").write(html)
    print("symbols: %d rewritten, %d added" % (len(symbols) - len(added), len(added)))

    if sheet:
        cells = []
        for i, (sid, sym) in enumerate(symbols.items()):
            x, y = 20 + (i % 8) * 110, 20 + (i // 8) * 120
            inner = re.sub(r"^<symbol[^>]*>|</symbol>$", "", sym)
            cells.append('<g transform="translate(%d %d)"><g transform="scale(3)" fill="#111" color="#111">%s</g>'
                         '<g transform="translate(80 0)" fill="#111" color="#111">%s</g>'
                         '<text x="0" y="92" font-size="11" font-family="monospace">%s</text></g>' % (x, y, inner, inner, sid))
        open(sheet, "w").write('<svg xmlns="http://www.w3.org/2000/svg" width="920" height="400" style="background:#fff">%s</svg>' % "".join(cells))


if __name__ == "__main__":
    main()
