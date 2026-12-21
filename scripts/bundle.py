"""Build a portable, offline-capable demo from the same Rust crate as the server."""
from base64 import b64encode
from pathlib import Path

root = Path(__file__).resolve().parents[1]


def enc(file):
    return b64encode((root / file).read_bytes()).decode("ascii")


wasm = enc("target/wasm32-unknown-unknown/release/minato.wasm")
css = (root / "web/style.css").read_text()
for product in ("arita", "yame", "blue", "green"):
    url = f'url("{product}.webp")'
    assert url in css
    css = css.replace(url, 'url("data:image/webp;base64,' + enc(f"web/{product}.webp") + '")')
js = "".join((root / f"web/{name}.js").read_text() for name in ("land", "rates", "markets", "flight", "atlas", "app"))
html = (root / "web/index.html").read_text().replace(
    '<link rel="stylesheet" href="style.css" />', '<style>' + css + '</style>'
)
config = 'window.MINATO_WASM="' + wasm + '";window.MINATO_CSV="' + enc("data/example.csv") + '";'
html = html.replace('<script src="app.js"></script>', '<script>' + config + '</script><script>' + js + '</script>')
assert 'src="app.js"' not in html and 'href="style.css"' not in html
(root / "Minato.html").write_text(html)

# A ZIP prevents code hosts from displaying the single HTML file as plain text.
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo
with ZipFile(root / "docs/Minato-demo.zip", "w") as bundle:
    bundle.writestr(ZipInfo("Minato.html"), html.encode("utf-8"), compress_type=ZIP_DEFLATED)
