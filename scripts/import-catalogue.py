"""Extract a local catalogue snapshot using openpyxl (with Pillow for images)."""
import argparse
from datetime import date
from io import BytesIO
import json
from pathlib import Path
from PIL import Image
from openpyxl import load_workbook

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1] / 'public' / 'reference' / 'catalogue'
root.mkdir(parents=True, exist_ok=True)
book = load_workbook(args.source, data_only=True)
sheets = []
for number, sheet in enumerate(book.worksheets, start=1):
    images = {}
    for index, picture in enumerate(sheet._images, start=1):
        anchor = picture.anchor._from
        name = f'{number}-{index}.png'
        with Image.open(BytesIO(picture._data())) as image:
            image.convert('RGBA').save(root / name)
        images.setdefault(anchor.row + 1, []).append({'file': name, 'column': anchor.col + 1})
    rows = []
    for index, row in enumerate(sheet.values, start=1):
        cells = {str(i): value.isoformat() if isinstance(value, date) else value
                 for i, value in enumerate(row, start=1) if value is not None}
        if cells or index in images:
            rows.append({'row': index, 'cells': cells, 'images': images.get(index, [])})
    sheets.append({'name': sheet.title, 'rows': rows})
(root / 'index.json').write_text(json.dumps({'source': args.source.name, 'sheets': sheets},
                                           ensure_ascii=False, allow_nan=False), encoding='utf8')
for sheet in sheets:
    print(sheet['name'], len(sheet['rows']), sum(len(r['images']) for r in sheet['rows']))
