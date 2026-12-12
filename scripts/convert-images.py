"""Convert generated topic images (t-<module>-<index>.png) into lesson cover WebPs.

Usage: python scripts/convert-images.py <folder-with-pngs>
Writes data/assets/topics/module-XX/topic-YY/images/cover.webp and lists topics still missing an image.
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MAX_W = 1920

src = Path(sys.argv[1])
meta = json.loads((ROOT / "scripts" / "topic-meta.json").read_text(encoding="utf-8"))

done = 0
for png in sorted(src.glob("t-*-*.png")):
    m = re.fullmatch(r"t-(\d+)-(\d+)\.png", png.name)
    if not m:
        continue
    mod, idx = int(m.group(1)), int(m.group(2))
    if f"{mod}.{idx}" not in meta:
        print(f"skip {png.name}: not a curriculum topic")
        continue
    out = ROOT / "data" / "assets" / "topics" / f"module-{mod:02d}" / f"topic-{idx + 1:02d}" / "images" / "cover.webp"
    out.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(png) as im:
        im = im.convert("RGB")
        if im.width > MAX_W:
            im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
        im.save(out, "WEBP", quality=90, method=6)
    done += 1

missing = [k for k in meta
           if not (ROOT / "data" / "assets" / "topics" / f"module-{int(k.split('.')[0]):02d}"
                   / f"topic-{int(k.split('.')[1]) + 1:02d}" / "images" / "cover.webp").exists()]
print(f"converted {done}; topics without cover: {len(missing)}")
if missing:
    print(" ".join(missing))
