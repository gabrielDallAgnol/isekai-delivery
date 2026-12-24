#!/usr/bin/env python3
"""
Cut a car's model sheet (front and back above, left and right side below, on white) into its four views, all at one
scale. A drawn sheet comes back with the front and back larger than the sides, because each is drawn to fill its own
quarter; a tool that makes a 3D shape from the views needs them to agree.

    python3 tools/slice_car_sheet.py art/reference/car/sheet.jpg

Writes front.png, back.png, left.png and right.png beside the sheet, each on a square of white with the car standing
at the same height in all four, and prints what it measured. The car's height is taken as the same in every view,
which is the one thing all four show.
"""
import sys
from pathlib import Path

from PIL import Image

PAPER = 242  # as evolution's tools: this bright in red, green and blue is paper
SIDE = 1024  # the square each view is written on
FILL = 0.86  # how much of the square's width the longest view takes


def drawn_box(im):
    """The box round everything that is not paper."""
    # (Any of red, green and blue darker than paper makes the pixel drawn.)
    r, g, b = im.convert('RGB').split()
    drawn = Image.merge('RGB', [c.point(lambda v: 255 if v < PAPER else 0) for c in (r, g, b)]).convert('L').point(lambda v: 255 if v > 0 else 0)
    return drawn.getbbox()


def main(path):
    sheet = Image.open(path).convert('RGB')
    w, h = sheet.size
    quarters = {'front': (0, 0, w // 2, h // 2), 'back': (w // 2, 0, w, h // 2), 'left': (0, h // 2, w // 2, h), 'right': (w // 2, h // 2, w, h)}
    views = {}
    for name, box in quarters.items():
        quarter = sheet.crop(box)
        found = drawn_box(quarter)
        if not found:
            sys.exit(f'{name}: nothing is drawn in its quarter')
        views[name] = quarter.crop(found)
    # One height for all: the sides' (they are the views drawn smallest, so nothing is made larger than it was drawn).
    height = min(v.height for v in views.values())
    scaled = {name: v.resize((round(v.width * height / v.height), height), Image.LANCZOS) for name, v in views.items()}
    longest = max(v.width for v in scaled.values())
    fit = SIDE * FILL / longest
    out = Path(path).parent
    print(f'sheet {w} x {h}')
    for name, v in scaled.items():
        final = v.resize((round(v.width * fit), round(v.height * fit)), Image.LANCZOS)
        square = Image.new('RGB', (SIDE, SIDE), (255, 255, 255))
        square.paste(final, ((SIDE - final.width) // 2, (SIDE - final.height) // 2))
        square.save(out / f'{name}.png')
        drawn = views[name]
        print(f'{name:5}  drawn {drawn.width} x {drawn.height} px, {drawn.width / drawn.height:.2f} wide for its height; written {final.width} x {final.height}')
    side = (scaled['left'].width + scaled['right'].width) / 2
    across = (scaled['front'].width + scaled['back'].width) / 2
    print(f'With the height the same in all views: length {side / height:.2f} and width {across / height:.2f} times the height.')
    print('(The front and back include the mirrors.)')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'art/reference/car/sheet.jpg')
