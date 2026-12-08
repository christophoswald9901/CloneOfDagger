#!/usr/bin/env python3
"""Inline src/*.js into src/template.html, with the list of changes from docs/CHANGES.md.

Writes:
  index.html              full standalone page (double-click to play; needs internet for three.js + fonts)
  dist/aldhaven.html      body fragment for publishing as a claude.ai artifact
  dist/artifact/          the claude.ai artifact: index.html (a small page) and game.js (the game's code)
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"

MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()


def read_changes():
    """docs/CHANGES.md as [{n, date, text}], newest first. Its numbers must count down by one to 1 and its dates must not run backwards."""
    import datetime
    entries, cur = [], None
    for line in (ROOT / "docs" / "CHANGES.md").read_text(encoding="utf-8").splitlines():
        if line.startswith("## "):
            m = re.fullmatch(r"## (\d+) · (\d{4}-\d{2}-\d{2})\s*", line)
            if not m:
                raise SystemExit(f"docs/CHANGES.md: a heading must read '## number · YYYY-MM-DD': {line!r}")
            cur = {"n": int(m.group(1)), "day": datetime.date.fromisoformat(m.group(2)), "lines": []}
            entries.append(cur)
        elif cur is not None and line.strip():
            cur["lines"].append(line.strip())
    if not entries:
        raise SystemExit("docs/CHANGES.md has no entries")
    for i, e in enumerate(entries):
        if e["n"] != len(entries) - i:
            raise SystemExit(f"docs/CHANGES.md: entry {e['n']} should be {len(entries) - i} (newest first, counting down by one to 1)")
        if not e["lines"]:
            raise SystemExit(f"docs/CHANGES.md: entry {e['n']} has no text")
        if i and e["day"] > entries[i - 1]["day"]:
            raise SystemExit(f"docs/CHANGES.md: entry {e['n']} is dated after the entry above it")
    return [{"n": e["n"], "date": f"{e['day'].day} {MONTHS[e['day'].month - 1]} {e['day'].year}", "text": " ".join(e["lines"])} for e in entries]


# What's new: the list goes into the game as data, and its newest entry is the version. Nothing else (no build time, no
# git hash) goes in, so building the same sources twice gives the same files.
changes = read_changes()
changes_js = "[\n" + ",\n".join(json.dumps(c, ensure_ascii=False) for c in changes) + "\n]"
changes_js = changes_js.replace("<", "\\u003c")  # (never a closing script tag from the text)

js = "\n".join(p.read_text() for p in sorted(SRC.glob("[0-9][0-9]_*.js")))
if js.count("/*__CHANGES__*/[]") != 1:
    raise SystemExit("the JS should hold one /*__CHANGES__*/[] for the list of changes")
js = js.replace("/*__CHANGES__*/[]", changes_js)
if "</script" in js:
    raise SystemExit("JS contains a closing script tag")
template = (SRC / "template.html").read_text()
content = template.replace("/*__GAME_JS__*/", js)

m = re.search(r"<!--HEAD-->(.*?)<!--/HEAD-->", content, re.S)
head, body = m.group(1).strip(), content[m.end():].strip()

full = (
    "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n"
    "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n"
    f"{head}\n</head>\n<body>\n{body}\n</body>\n</html>\n"
)
(ROOT / "index.html").write_text(full)
(ROOT / "dist").mkdir(exist_ok=True)
(ROOT / "dist" / "aldhaven.html").write_text(f"{head}\n{body}\n")
# the claude.ai artifact: a small page with the game's code beside it as game.js, so a later session can update the code
# after reading only the page (the artifact service wants a page read in full before it is overwritten)
art = ROOT / "dist" / "artifact"
art.mkdir(exist_ok=True)
page = (head + "\n" + body).replace('<script type="module">\n' + js + '\n</script>', '<script type="module" src="game.js"></script>')
if js in page:
    raise SystemExit("could not take the game script out of the artifact page")
(art / "index.html").write_text(page + "\n")
(art / "game.js").write_text(js)
# the whole game must parse: one stray `//` inside a one-line statement breaks everything after it
import shutil, subprocess, tempfile
if shutil.which("node"):
    with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False) as f:
        f.write(js)
    r = subprocess.run(["node", "--check", f.name], capture_output=True, text=True)
    pathlib.Path(f.name).unlink()
    if r.returncode:
        raise SystemExit("the built JS does not parse:\n" + r.stderr.strip()[:1500])
print(f"built index.html ({len(full) // 1024} KB), {js.count(chr(10))} lines of JS, Version {changes[0]['n']} · {changes[0]['date']}")
