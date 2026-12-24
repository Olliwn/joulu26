"""Build the self-contained Ylläs game and a static GitHub Pages archive."""
from base64 import b64encode
from html import escape
import json
from pathlib import Path
import re
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "exports"


def data(mime, contents):
    return f"data:{mime};base64," + b64encode(contents).decode("ascii")


def module(path):
    # A stable import-map key preserves module identity across the embedded URLs.
    def resolve(match):
        target = (path.parent / match[2]).resolve().relative_to(ROOT)
        return f'{match[1]}"yllas/{target.as_posix()}"'

    source = re.sub(r"""(\b(?:from|import)\s*(?:\(\s*)?)['"](\.{1,2}/[^'"]+\.js)['"]""",
                    resolve, path.read_text(encoding="utf-8"))
    return data("text/javascript", source.encode())


def stylesheet(path):
    css = path.read_text(encoding="utf-8")
    for font in (ROOT / "fonts").glob("*.woff2"):
        css = css.replace("./fonts/" + font.name, data("font/woff2", font.read_bytes()))
    return f"<style>{css}</style>"


def credits(files):
    # Browsers can block navigation to data: text URLs. Show the notices in
    # the same document so even a local file works without a second window.
    notices = "\n\n".join(p.read_text(encoding="utf-8") for p in files if p.suffix == ".txt")
    return """
<dialog id="offline-notices" aria-label="Map credits and licences"
 style="width:min(90vw,740px);max-height:80dvh;border:1px solid #ffdb84;border-radius:16px;
 color:#fff7db;background:#102a4b;touch-action:pan-y;overscroll-behavior:contain">
 <form method="dialog"><button style="background:#ffdb84;color:#102a4b;padding:8px 16px;border-radius:9px">Close</button></form>
 <pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:15px/1.5 Nunito,sans-serif;user-select:text">""" + escape(notices) + """</pre>
</dialog>
<script>
const notices = document.getElementById('offline-notices')
notices.addEventListener('keydown', event => event.stopPropagation())
for (const link of document.querySelectorAll('a[href="#offline-notices"]')) {
  link.addEventListener('click', event => {
    event.preventDefault()
    notices.showModal()
  })
}
</script>
"""


def build():
    OUT.mkdir(exist_ok=True)
    files = [ROOT / f for f in ("index.html", "gift.svg", "style.css", ".nojekyll", "CREDITS.txt")]
    for folder in ("fonts", "vendor", "src", "data"):
        files.extend(p for p in sorted((ROOT / folder).iterdir())
                     if p.suffix in (".css", ".js", ".txt", ".woff2") and not p.name.startswith("."))

    with ZipFile(OUT / "github-pages.zip", "w", ZIP_DEFLATED) as archive:
        for path in files:
            archive.write(path, path.relative_to(ROOT))

    imports = {"yllas/" + p.relative_to(ROOT).as_posix(): module(p)
               for p in files if p.suffix == ".js"}
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    html = html.replace("./gift.svg", data("image/svg+xml", (ROOT / "gift.svg").read_bytes()))
    html = re.sub(r"""<link\b[^>]*\bhref=['"]\./(style\.css|src/map\.css)['"][^>]*>""",
                  lambda match: stylesheet(ROOT / match[1]), html)
    html = html.replace("./CREDITS.txt", "#offline-notices")
    entry = '<script type="module" src="./src/game.js"></script>'
    if entry not in html:
        raise ValueError("Missing game entry script in index.html")
    html = html.replace(entry,
                        '<script type="importmap">' + json.dumps({"imports": imports}) + '</script>\n'
                        '<script type="module">import "yllas/src/game.js"</script>')
    html = html.replace("</body>", credits(files) + "</body>")
    (OUT / "Yllas.html").write_text(html, encoding="utf-8")


if __name__ == "__main__":
    build()
