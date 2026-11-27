"""Rebuild icon sizes from the user-supplied original; no generated replacement art."""
from pathlib import Path
from PIL import Image, ImageDraw
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "brand"
source = Image.open(OUT / "logo-original.jpeg").convert("RGB")
assert source.size == (2752, 1536), "Review crop coordinates for a different original."
art = source.crop((770, 155, 1980, 1365)).resize((1024, 1024), Image.Resampling.LANCZOS).convert("RGBA")
mask = Image.new("L", art.size, 0)
ImageDraw.Draw(mask).rounded_rectangle((2, 2, 1021, 1021), radius=182, fill=255)
art.putalpha(mask)
art.save(OUT / "icon.png", optimize=True)
art.resize((256, 256), Image.Resampling.LANCZOS).save(OUT / "logo.png", optimize=True)
art.save(OUT / "icon.ico", sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
if __import__("sys").platform == "darwin":
    with tempfile.TemporaryDirectory(prefix="jdi-icon-", dir=__import__("os").environ.get("OPENCODE_TMP_DIR")) as temp:
        folder = Path(temp) / "JustDirectIt.iconset"
        folder.mkdir()
        for size in [16, 32, 128, 256, 512]:
            for scale in [1, 2]:
                suffix = "@2x" if scale == 2 else ""
                art.resize((size*scale, size*scale), Image.Resampling.LANCZOS).save(folder / f"icon_{size}x{size}{suffix}.png")
        subprocess.run(["/usr/bin/iconutil", "-c", "icns", str(folder), "-o", str(OUT / "icon.icns")], check=True)
print("Prepared user artwork: icon.png, logo.png, icon.ico and macOS icon.icns")
