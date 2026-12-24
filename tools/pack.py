"""Build portable and GitHub Pages editions with the Python standard library."""
from pathlib import Path
from base64 import b64encode
from zipfile import ZipFile, ZIP_DEFLATED
import json
import re

root = Path(__file__).resolve().parent.parent
out = root / "exports"
out.mkdir(exist_ok=True)


def data(mime, contents):
    return f"data:{mime};base64," + b64encode(contents).decode("ascii")


def module(path):
    def resolve(match):
        url = (path.parent / match[2]).resolve().relative_to(root)
        return f'{match[1]}"korva/{url.as_posix()}"'
    # Import maps give every embedded module a single stable identifier.
    source = re.sub(r"""(\bfrom\s*)['"](\.{1,2}/[^'"]+\.js)['"]""", resolve, path.read_text())
    return data("text/javascript", source.encode())


files = [root / f for f in ("index.html", "gift.svg", "style.css", ".nojekyll")]
for folder in ("fonts", "vendor", "src"):
    files.extend(p for p in sorted((root / folder).iterdir()) if p.is_file() and not p.name.startswith("."))

with ZipFile(out / "github-pages.zip", "w", ZIP_DEFLATED) as archive:
    for path in files:
        archive.write(path, path.relative_to(root))

imports = {"korva/" + p.relative_to(root).as_posix(): module(p) for p in files if p.suffix == ".js"}
styles = (root / "style.css").read_text()
for p in files:
    if p.suffix == ".woff2":
        styles = styles.replace("./fonts/" + p.name, data("font/woff2", p.read_bytes()))
licenses = "\n".join(p.read_text() for p in files if p.suffix == ".txt")
html = (root / "index.html").read_text()
html = html.replace("./gift.svg", data("image/svg+xml", (root / "gift.svg").read_bytes()))
html = html.replace('<link rel="stylesheet" href="./style.css">', f"<style>{styles}</style>")
html = html.replace('<script type="module" src="./src/game.js"></script>',
                    '<script type="importmap">' + json.dumps({"imports": imports}) + '</script>\n'
                    '<script type="module">import "korva/src/game.js"</script>')
html = html.replace("</body>", "<!--\n" + licenses + "\n-->\n</body>")
(out / "Korvatunturi.html").write_text(html)
