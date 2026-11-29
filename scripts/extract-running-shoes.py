"""Extract the locally supplied L65 PDF's running shoe cutouts."""
import argparse
from pathlib import Path
from io import BytesIO
import pymupdf
from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('pdf', type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1] / 'public' / 'reference' / 'running-shoes'
root.mkdir(parents=True, exist_ok=True)

# These image IDs and positions refer to the original 55-page L65 working PDF.
items = {
    '8960535': (28, 602), '8960547': (28, 605), '8999015': (28, 606),
    '8962853': (28, 607), '8961360': (28, 603), '8963782': (28, 604),
    '8958667': (29, 652), '8926930': (29, 651), '8958670': (29, 653),
    '8958672': (29, 654), '8964135': (29, 656), '8958673': (29, 655),
}
with pymupdf.open(args.pdf) as document:
    for code, (number, xref) in items.items():
        page = document[number - 1]
        if code not in page.get_text() or xref not in {image['xref'] for image in page.get_image_info(xrefs=True)}:
            raise ValueError(f'Expected shoe and image on page {number}: {code}')
        source = document.extract_image(xref)
        with Image.open(BytesIO(source['image'])) as image:
            rgba = image.convert('RGBA')
            if source.get('smask'):
                alpha_source = document.extract_image(source['smask'])
                with Image.open(BytesIO(alpha_source['image'])) as alpha:
                    rgba.putalpha(alpha.convert('L').resize(rgba.size))
            rgba.thumbnail((360, 180))
            white = Image.new('RGBA', rgba.size, 'white')
            white.alpha_composite(rgba)
            white.convert('RGB').save(root / f'{code}.jpg', quality=91)
print(f'Extracted {len(items)} shoe cutouts')
