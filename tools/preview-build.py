#!/usr/bin/env python3
"""Copy dist/ (the Astro build: `npm run build` first) into a preview folder for publishing as a claude.ai Artifact (multi-file):
short <title>, no placeholder canonical/hreflang links. Everything else is byte-identical.
Usage: python3 tools/preview-build.py <out_dir>"""
import re, shutil, sys, pathlib
src = pathlib.Path(__file__).resolve().parent.parent / "dist"
out = pathlib.Path(sys.argv[1]).resolve()
if out.exists(): shutil.rmtree(out)
shutil.copytree(src, out, ignore=shutil.ignore_patterns(".DS_Store", "README.md"))
p = out / "index.html"; h = p.read_text()
h = re.sub(r"<title>.*?</title>", "<title>Templar Protocol</title>", h, count=1, flags=re.S)
h = re.sub(r'<link rel="(canonical|alternate)"[^>]*SQUIDPROTOCOL-DOMAIN[^>]*>\n', "", h)
h = h.replace("<!-- TODO(dominio): sostituire SQUIDPROTOCOL-DOMAIN con il dominio reale -->\n", "")
p.write_text(h)
print(out)
