"""Build side silhouettes for the shoe cutouts extracted from the local L65 PDF."""
import json
from pathlib import Path
from statistics import median
from PIL import Image

root = Path(__file__).resolve().parents[1] / 'public' / 'reference' / 'running-shoes'
profiles = {}
for path in sorted(root.glob('[0-9][0-9][0-9][0-9][0-9][0-9][0-9].jpg')):
    with Image.open(path) as image:
        im = image.convert('RGB')
    width, height = im.size
    pixels = im.load()
    # Trim paper margins using columns and rows with enough foreground pixels.
    cols = [[y for y in range(height) if min(pixels[x, y]) < 224]
            for x in range(width)]
    used = [x for x, col in enumerate(cols) if len(col) >= 3]
    if len(used) < width * .4:
        continue
    left, right = min(used), max(used) + 1
    occupied = [y for x in used for y in cols[x]]
    top, bottom = min(occupied), max(occupied) + 1
    crop = im.crop((left, top, right, bottom))
    w, h = crop.size
    upper, lower = [], []
    sections = 24
    for i in range(sections + 1):
        centre = round(left + (w - 1) * i / sections)
        nearby = [cols[x] for x in range(max(left, centre - 3), min(right, centre + 4)) if cols[x]]
        if not nearby:
            continue
        xpos = (centre - left) / (w - 1)
        upper.append([xpos, 1 - (median([min(c) for c in nearby]) - top) / h])
        lower.append([xpos, 1 - (median([max(c) for c in nearby]) - top) / h])
    if len(upper) < 15:
        continue
    crop.save(root / (path.stem + '-profile.jpg'), quality=94)
    profiles[path.stem] = {'aspect': w / h, 'outline': upper + lower[::-1]}
(root / 'profiles.json').write_text(json.dumps(profiles, separators=(',', ':')), encoding='utf8')
print(f'Generated {len(profiles)} local silhouette profiles')
