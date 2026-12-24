#!/usr/bin/env python3
"""
Build the car from its drawn views, with no 3D program and no outside service: a body shaped by the drawings and
painted with them, and four real wheels. It is the house's painted shell, done for the car (docs/car.md).

    python3 tools/build_car.py            # reads art/reference/car/, writes public/models/car/car.glb
    python3 tools/build_car.py --peek     # also writes scratch/car/body_paint.png and rim.png, to look at
    python3 tools/build_car.py --shape scratch/car/shape_white.glb
                                          # the body from a shape an image-to-3D service made (tools/image_to_3d.sh),
                                          # written to public/models/car/car_generated.glb; also needs fast-simplification

Needs the four views cut to one scale (tools/slice_car_sheet.py): left.png (nose to the left), right.png, front.png
and back.png. Needs Python with numpy and Pillow, nothing else.

How the body is made:
- The side view gives the outline along the car: for every point of its length, how high the top is and how low the
  bottom. Where the wheels hide the bottom, it is carried straight across from either side of them.
- The front view gives the shape across the car: at every height, how wide it is (the mirrors left off).
- A slice of the car at any point along it is the front view's shape, cut off at that point's top and bottom, with the
  shoulders rounded. The slices narrow toward nose and tail by a guess: there is no view from above.
- The paint is one picture wrapped round the body. Each point of it takes its colour from the view that sees that
  point best: the sides from the side views, nose and tail from front and back. What faces up (bonnet, roof, boot,
  the glass) takes the colour found just under the top outline of the side view at that point along the car.

The model's nose points to +z, its left is +x, up is +y, the ground is y = 0 and its middle is midway between the
axles: the same as the stand-in car's (src/car/standInCar.ts), with the same names for its parts.
"""
import json
import struct
import sys
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / 'tools'))
VIEWS = HERE / 'art/reference/car'
OUT = HERE / 'public/models/car/car.glb'
OUT_FROM_SHAPE = HERE / 'public/models/car/car_generated.glb'

LENGTH = 4.4  # metres, nose to tail: what the drawing's length is taken to be
WIDTH = 1.78  # metres across the body. The drawn front is wider for its height than the drawn side allows.
PAPER = 242  # this bright in red, green and blue is paper
SHAPE_TRIANGLES = 30000  # what a generated body is brought down to
STATIONS = 140  # slices along the car
ROUND = 48  # points round each slice
PAINT_W, PAINT_H = 2048, 1024  # the body's paint: along the car, and round it
TYRE_WIDE = 0.215
UNDER = (26, 23, 25)  # the underside and the wheel arches
TYRE = (27, 26, 29)


def load(name):
    return np.asarray(Image.open(VIEWS / f'{name}.png').convert('RGB')).astype(np.float32)


def drawn_mask(rgb):
    """Everything that is not paper reached from the picture's edge."""
    pale = rgb.min(axis=2) >= PAPER
    h, w = pale.shape
    paper = np.zeros_like(pale)
    edge = np.zeros_like(pale)
    edge[0, :] = edge[-1, :] = edge[:, 0] = edge[:, -1] = True
    front = pale & edge
    paper |= front
    while front.any():
        grown = np.zeros_like(front)
        grown[1:, :] |= front[:-1, :]
        grown[:-1, :] |= front[1:, :]
        grown[:, 1:] |= front[:, :-1]
        grown[:, :-1] |= front[:, 1:]
        front = grown & pale & ~paper
        paper |= front
    return ~paper


def bleed(rgb, mask, steps=60):
    """Carry the drawing's colours out over the paper, so a point just outside the outline is never painted white."""
    out = rgb.copy()
    known = mask.copy()
    for _ in range(steps):
        total = np.zeros_like(out)
        count = np.zeros(known.shape, np.float32)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            shifted = np.roll(out, (dy, dx), axis=(0, 1))
            seen = np.roll(known, (dy, dx), axis=(0, 1))
            total += shifted * seen[..., None]
            count += seen
        new = (~known) & (count > 0)
        out[new] = total[new] / count[new][:, None]
        known |= new
    return out


def smooth(values, width):
    kernel = np.hanning(width * 2 + 1)
    kernel /= kernel.sum()
    return np.convolve(np.pad(values, width, mode='edge'), kernel, mode='valid')


def sample(image, x, y):
    """Colour at (x, y) in pixels, between pixels, for arrays of points."""
    h, w, _ = image.shape
    x = np.clip(x, 0, w - 1.001)
    y = np.clip(y, 0, h - 1.001)
    x0 = np.floor(x).astype(int)
    y0 = np.floor(y).astype(int)
    fx = (x - x0)[..., None]
    fy = (y - y0)[..., None]
    return (image[y0, x0] * (1 - fx) + image[y0, x0 + 1] * fx) * (1 - fy) + (image[y0 + 1, x0] * (1 - fx) + image[y0 + 1, x0 + 1] * fx) * fy


def main():
    peek = '--peek' in sys.argv
    left, right, front, back = load('left'), load('right'), load('front'), load('back')
    left_mask, right_mask, front_mask, back_mask = (drawn_mask(v) for v in (left, right, front, back))

    # ---- The side view: the car's length, its top and bottom all along, and its wheels.
    ys, xs = np.where(left_mask)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    span = x1 - x0 + 1
    metre = LENGTH / span  # metres to a pixel
    ground = y1 + 1
    columns = np.arange(x0, x1 + 1)
    top_px = np.array([np.where(left_mask[:, x])[0].min() for x in columns]).astype(np.float32)
    bottom_px = np.array([np.where(left_mask[:, x])[0].max() + 1 for x in columns]).astype(np.float32)
    # Wheels: the two tall dark shapes that stand on the ground. (The dark under the sill between them is long and low.)
    tall_px = ground - y0
    lower = slice(int(y0 + tall_px * 0.45), ground)
    dark = left[lower, x0 : x1 + 1].max(axis=2) < 80
    busy = dark.sum(axis=0) > 6
    hubs = []
    start = None
    for i, on in enumerate(np.append(busy, False)):
        if on and start is None:
            start = i
        elif not on and start is not None:
            rows = np.where(dark[:, start:i].any(axis=1))[0]
            if i - start > span * 0.08 and rows.max() - rows.min() + 1 > tall_px * 0.3:
                # (A tyre is as tall as it is wide; the dark of the arch beside it makes the run wider than the tyre.)
                hubs.append({'x': (start + i - 1) / 2 + x0, 'radius': (rows.max() - rows.min() + 1) / 2})
            start = None
    if len(hubs) != 2:
        sys.exit(f'expected two wheels on the ground in the side view, found {len(hubs)}')
    radius_px = float(np.mean([h['radius'] for h in hubs]))
    radius = radius_px * metre
    # The body's own lower edge: carried straight across where the wheels and their arches hide it.
    body_bottom = bottom_px.copy()
    for hub in hubs:
        a = int(max(0, hub['x'] - x0 - radius_px * 1.22))
        b = int(min(span - 1, hub['x'] - x0 + radius_px * 1.22))
        body_bottom[a : b + 1] = np.interp(np.arange(a, b + 1), [a - 1, b + 1], [body_bottom[max(a - 1, 0)], body_bottom[min(b + 1, span - 1)]])
    top_px = smooth(top_px, 3)
    body_bottom = smooth(body_bottom, 5)
    top_m = (ground - top_px) * metre
    bottom_m = (ground - body_bottom) * metre
    height = (ground - y0) * metre
    nose_z = (hubs[0]['x'] + hubs[1]['x']) / 2 - x0  # pixels from the nose to midway between the axles
    wheelbase = (hubs[1]['x'] - hubs[0]['x']) * metre

    # ---- The front view: how wide the car is at every height, mirrors left off.
    fys, fxs = np.where(front_mask)
    fx0, fx1, fy0, fy1 = fxs.min(), fxs.max(), fys.min(), fys.max()
    f_ground = fy1 + 1
    rows = np.arange(fy0, fy1 + 1)
    wide = np.array([(np.where(front_mask[y])[0].max() - np.where(front_mask[y])[0].min() + 1) for y in rows]).astype(np.float32)
    centre_f = np.mean([(np.where(front_mask[y])[0].max() + np.where(front_mask[y])[0].min()) / 2 for y in rows])
    # Going up from where the body is widest, it never widens again: what does is a mirror.
    widest_row = int(np.argmax(smooth(wide, 6)[len(wide) // 2 :]) + len(wide) // 2)
    body_wide = wide.copy()
    for i in range(widest_row - 1, -1, -1):
        body_wide[i] = min(body_wide[i], body_wide[i + 1])
    body_wide = smooth(body_wide, 4)
    full_px = float(np.percentile(body_wide, 90))
    across = WIDTH / full_px  # metres to a pixel, across the car (the drawn front is squeezed to the width chosen)
    heights_f = (f_ground - rows[::-1]) * metre  # ascending heights
    half_f = body_wide[::-1] * across / 2

    def half_width(y):
        return np.interp(y, heights_f, half_f)

    bys, bxs = np.where(back_mask)
    bx0, bx1, by1 = bxs.min(), bxs.max(), bys.max()
    centre_b = (bx0 + bx1) / 2
    b_ground = by1 + 1
    rys, rxs = np.where(right_mask)
    rx0, rx1, ry1 = rxs.min(), rxs.max(), rys.max()
    r_ground = ry1 + 1

    # ---- The body: slices along the car.
    # 0 at the nose, 1 at the tail; closer together toward both ends, where the body turns in and where the lamps,
    # the plate and the bumpers are drawn (the paint is laid out by slice, so the ends get more of it too).
    t = (1 - np.cos(np.linspace(0, np.pi, STATIONS))) / 2
    col = t * (span - 1)
    s_top = np.interp(col, np.arange(span), top_m)
    s_bottom = np.interp(col, np.arange(span), bottom_m)
    s_bottom = np.minimum(s_bottom, s_top - 0.02)
    # Seen from above (a guess): full width for most of the length, rounded in at nose and tail.
    plan = (1 - np.abs(2 * t - 1) ** 4.2) ** (1 / 4.2)
    plan[0] = plan[-1] = 0
    z = (nose_z - col) * metre  # +z is the nose

    half = ROUND // 2
    pos = np.zeros((STATIONS, ROUND + 1, 3), np.float32)
    for i in range(STATIONS):
        tall = s_top[i] - s_bottom[i]
        shoulder = min(0.13, tall * 0.45)
        foot = min(0.07, tall * 0.25)
        # Up the left side from the bottom to the top, closer together where the slice turns its corners.
        u = (1 - np.cos(np.linspace(0, np.pi, half + 1))) / 2
        y = s_bottom[i] + u * tall
        w = half_width(y)
        up = np.clip((y - (s_top[i] - shoulder)) / max(shoulder, 1e-4), 0, 1)
        w = w * (0.58 + 0.42 * np.sqrt(1 - up**2))
        down = np.clip(((s_bottom[i] + foot) - y) / max(foot, 1e-4), 0, 1)
        w = w * (0.8 + 0.2 * np.sqrt(1 - down**2))
        w = w * plan[i]
        ring_x = np.concatenate([w, -w[-2:0:-1], [w[0]]])  # left side up, right side down, and closed
        ring_y = np.concatenate([y, y[-2:0:-1], [y[0]]])
        pos[i, :, 0] = ring_x[: ROUND + 1]
        pos[i, :, 1] = ring_y[: ROUND + 1]
        pos[i, :, 2] = z[i]

    # Normals of the grid: across the slice and along the car.
    def unit(v):
        return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

    along = np.gradient(pos, axis=0)
    around = np.gradient(pos[:, :-1], axis=1)
    around = np.concatenate([around, around[:, :1]], axis=1)
    # (the slice is a closed ring: its first and last points are the same, and so is the way round at them)
    around[:, 0] = around[:, -1] = pos[:, 1] - pos[:, -2]
    normal = unit(np.cross(around, along))
    centre = np.stack([np.zeros(STATIONS), (s_top + s_bottom) / 2, z], axis=1)[:, None, :]
    flip = np.sum(normal * (pos - centre), axis=2, keepdims=True) < 0
    normal = np.where(flip, -normal, normal)
    normal[0] = [0, 0, 1]
    normal[-1] = [0, 0, -1]

    # ---- The paint.
    left_paint = left.copy()
    right_paint = right.copy()
    # The drawn wheels become the dark of the arches: the real wheels stand in front of them.
    for paint, mask, gx0, flip_x, gnd in ((left_paint, left_mask, x0, False, ground), (right_paint, right_mask, rx0, True, r_ground)):
        canvas = Image.fromarray(paint.astype(np.uint8))
        pen = ImageDraw.Draw(canvas)
        for hub in hubs:
            hx = hub['x'] if not flip_x else (rx1 - (hub['x'] - x0))
            r = radius_px * 1.13
            pen.ellipse([hx - r, gnd - radius_px - r, hx + r, gnd - radius_px + r], fill=UNDER)
        paint[...] = np.asarray(canvas).astype(np.float32)
    left_paint = bleed(left_paint, left_mask)
    right_paint = bleed(right_paint, right_mask)
    front_paint = bleed(front, front_mask)
    back_paint = bleed(back, back_mask)

    # Every point of the paint is a point of the body: where it is and which way it faces.
    gu = np.linspace(0, STATIONS - 1, PAINT_W)
    gv = np.linspace(0, ROUND, PAINT_H)
    iu = np.clip(np.floor(gu).astype(int), 0, STATIONS - 2)
    iv = np.clip(np.floor(gv).astype(int), 0, ROUND - 1)
    fu = (gu - iu)[None, :, None]
    fv = (gv - iv)[:, None, None]

    def spread(grid):
        a = grid[iu][:, iv].transpose(1, 0, 2)
        b = grid[iu + 1][:, iv].transpose(1, 0, 2)
        c = grid[iu][:, iv + 1].transpose(1, 0, 2)
        d = grid[iu + 1][:, iv + 1].transpose(1, 0, 2)
        return (a * (1 - fu) + b * fu) * (1 - fv) + (c * (1 - fu) + d * fu) * fv

    P = spread(pos)
    N = unit(spread(normal))
    from_nose = nose_z - P[..., 2] / metre  # pixels from the nose
    side_x = x0 + from_nose
    col_i = np.clip(from_nose, 0, span - 1)
    top_here = np.interp(col_i, np.arange(span), top_px)
    bottom_here = np.interp(col_i, np.arange(span), body_bottom)
    # (kept a few pixels inside the outline, so the ink of the outline is not smeared along the body's edge)
    side_y = np.clip(ground - P[..., 1] / metre, top_here + 5, np.maximum(bottom_here - 4, top_here + 6))
    from_left = sample(left_paint, side_x, side_y)
    from_right = sample(right_paint, rx1 - from_nose, side_y - ground + r_ground)
    front_y = f_ground - P[..., 1] / metre
    from_front = sample(front_paint, centre_f + P[..., 0] / across, front_y)
    from_back = sample(back_paint, centre_b - P[..., 0] / across, front_y - f_ground + b_ground)
    # What faces up is flat colour, as cel paint is: glass where the side view is dark just under its top outline at
    # that point along the car (the windscreen and the rear window, seen edge on), and the body's colour elsewhere.
    reds = left[left_mask & (left[..., 0] > 150) & (left[..., 1] < 120)]
    body_colour = np.median(reds, axis=0)
    cabin = left[int(y0 + tall_px * 0.1) : int(y0 + tall_px * 0.45), x0 : x1 + 1]
    glass_colour = np.median(cabin[cabin.max(axis=2) < 80], axis=0)
    under_outline = np.stack([left[np.clip((top_px + d).astype(int), 0, left.shape[0] - 1), columns].max(axis=1) for d in (9, 12, 15)]).mean(axis=0)
    glassy = smooth((under_outline < 95).astype(np.float32), 4)
    glassy = np.clip((glassy - 0.35) / 0.3, 0, 1)
    is_glass = np.interp(col_i, np.arange(span), glassy)[..., None]
    from_top = body_colour * (1 - is_glass) + glass_colour * is_glass

    w_left = np.clip(N[..., 0] - 0.22, 0, 1) ** 3
    w_right = np.clip(-N[..., 0] - 0.22, 0, 1) ** 3
    w_front = np.clip(N[..., 2] - 0.3, 0, 1) ** 3
    w_back = np.clip(-N[..., 2] - 0.3, 0, 1) ** 3
    w_top = np.clip(N[..., 1] - 0.42, 0, 1) ** 3 * 1.6
    w_under = np.clip(-N[..., 1] - 0.55, 0, 1) ** 2 * 6
    total = w_left + w_right + w_front + w_back + w_top + w_under + 1e-6
    paint = (
        from_left * w_left[..., None]
        + from_right * w_right[..., None]
        + from_front * w_front[..., None]
        + from_back * w_back[..., None]
        + from_top * w_top[..., None]
        + np.array(UNDER, np.float32) * w_under[..., None]
    ) / total[..., None]
    body_paint = Image.fromarray(np.clip(paint, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))

    # ---- The body as triangles.
    uu, vv = np.meshgrid(np.linspace(0, 1, STATIONS), np.linspace(0, 1, ROUND + 1), indexing='ij')
    body_uv = np.stack([uu, vv], axis=2).reshape(-1, 2).astype(np.float32)
    body_pos = pos.reshape(-1, 3)
    body_nrm = normal.reshape(-1, 3).astype(np.float32)
    idx = []
    for i in range(STATIONS - 1):
        for j in range(ROUND):
            a = i * (ROUND + 1) + j
            b = a + 1
            c = a + ROUND + 1
            d = c + 1
            idx += [a, c, b, b, c, d]
    body_idx = np.array(idx, np.uint32)
    # (Wound so that the faces look outward: checked against the first face's own normal.)
    tri = body_pos[body_idx[:3]]
    if np.dot(np.cross(tri[1] - tri[0], tri[2] - tri[0]), body_nrm[body_idx[0]]) < 0:
        body_idx = body_idx.reshape(-1, 3)[:, ::-1].reshape(-1).copy()

    # ---- Or the body from a shape an image-to-3D service made of the same drawings (tools/image_to_3d.sh).
    shape_file = next((sys.argv[i + 1] for i, word in enumerate(sys.argv[:-1]) if word == '--shape'), None)
    fitted = None
    if shape_file:
        import meshkit as mk

        pts, tris = mk.read_glb(HERE / shape_file)
        pts, tris = mk.largest_piece(pts, tris)
        pts, tris = mk.simplify(pts, tris, SHAPE_TRIANGLES)
        pts, tris = mk.largest_piece(pts, tris)
        size = np.ptp(pts, axis=0)
        if size[0] > size[2]:  # it lies along x: turned a quarter, to lie along z
            pts = pts[:, [2, 1, 0]] * [-1, 1, 1]
            size = np.ptp(pts, axis=0)
        # The roof's top is behind the car's middle: if it is ahead of it, the nose is at the wrong end.
        roof = pts[pts[:, 1] > pts[:, 1].max() - size[1] * 0.06]
        if roof[:, 2].mean() > (pts[:, 2].max() + pts[:, 2].min()) / 2:
            pts = pts * [-1, 1, -1]
        tris = mk.outward(pts, tris)
        # Brought to the drawing's own length and height, the nose where the drawing's nose is.
        was = {'length': float(size[2] / size[1]), 'width': float(size[0] / size[1])}
        nose_m = nose_z * metre
        pts[:, 1] = (pts[:, 1] - pts[:, 1].min()) * height / size[1]
        pts[:, 2] = (pts[:, 2] - pts[:, 2].max()) * LENGTH / size[2] + nose_m
        # The body's width is taken below the mirrors and above the sills.
        waist = pts[(pts[:, 1] > height * 0.3) & (pts[:, 1] < height * 0.5)]
        mid_x = (waist[:, 0].max() + waist[:, 0].min()) / 2
        pts[:, 0] = (pts[:, 0] - mid_x) * WIDTH / np.ptp(waist[:, 0])
        # The shape's wheels are brought under the drawing's, so the drawn arches and the real wheels meet the shape's.
        on_ground = pts[pts[:, 1] < 0.07]
        own_front = float(on_ground[on_ground[:, 2] > 0][:, 2].mean())
        own_rear = float(on_ground[on_ground[:, 2] < 0][:, 2].mean())
        pts[:, 2] = np.interp(pts[:, 2], [nose_m - LENGTH, own_rear, own_front, nose_m], [nose_m - LENGTH, -wheelbase / 2, wheelbase / 2, nose_m])

        # The wheels the shape came with are cut out: they are one piece with the body and cannot turn.
        cut = radius * 1.12
        deep = WIDTH / 2 - 0.36
        mid = pts[tris].mean(axis=1)
        in_arch = np.zeros(len(tris), bool)
        for axle in (wheelbase / 2, -wheelbase / 2):
            in_arch |= ((mid[:, 2] - axle) ** 2 + (mid[:, 1] - radius) ** 2 < cut**2) & (np.abs(mid[:, 0]) > deep)
        tris = tris[~in_arch]
        # And each arch is lined: a dark drum behind the wheel, so the hole shows no daylight.
        liner_p, liner_f = [], []
        ring_a = np.linspace(0, 2 * np.pi, 25)
        for axle in (wheelbase / 2, -wheelbase / 2):
            for side in (1, -1):
                first = len(pts) + sum(len(q) for q in liner_p)
                inner = np.stack([np.full(25, side * deep), radius + np.cos(ring_a) * cut, axle + np.sin(ring_a) * cut], axis=1)
                outer = inner.copy()
                outer[:, 0] = side * (WIDTH / 2 - 0.02)
                liner_p += [inner, outer, np.array([[side * deep, radius, axle]])]
                hub_i = first + 50
                for k in range(24):
                    a, b, c, d = first + k, first + k + 1, first + 25 + k, first + 26 + k
                    liner_f += [[a, c, b], [b, c, d], [hub_i, a, b]]
        liner_from = len(tris)
        pts = np.concatenate([pts] + liner_p)
        tris = np.concatenate([tris, np.array(liner_f)])

        # The paint: one sheet holding the four views and a strip for what faces up. Each triangle takes the view
        # that sees it best, and each of its corners its place in that view.
        nrm = mk.point_normals(pts, tris[:liner_from], rounds=2)
        nrm[len(pts) - sum(len(q) for q in liner_p) :] = [0, 1, 0]
        facing = mk.unit(nrm[tris].mean(axis=1))
        LEFT, RIGHT, FRONT, BACK, TOP, UNDER_G = range(6)
        group = np.where(np.abs(facing[:, 0]) >= np.abs(facing[:, 2]), np.where(facing[:, 0] > 0, LEFT, RIGHT), np.where(facing[:, 2] > 0, FRONT, BACK))
        group[facing[:, 1] > 0.72] = TOP
        group[facing[:, 1] < -0.6] = UNDER_G
        group[liner_from:] = UNDER_G
        # The lips of the arches look forward, back and down into the dark: no drawing shows them.
        mid = pts[tris].mean(axis=1)
        for axle in (wheelbase / 2, -wheelbase / 2):
            lip = ((mid[:, 2] - axle) ** 2 + (mid[:, 1] - radius) ** 2 < (cut * 1.1) ** 2) & (np.abs(mid[:, 0]) > deep) & (np.abs(facing[:, 0]) < 0.75)
            group[lip] = UNDER_G
        sheet_px = 2048
        k = sheet_px / span
        cell_h = int(round(tall_px * k))
        front_w = int(round((fx1 - fx0 + 1) * k))
        gap = 8
        top_x0 = 2 * (front_w + gap)
        top_w = sheet_px - top_x0 - gap
        sheet = Image.new('RGB', (sheet_px, sheet_px), UNDER)

        def cell(paint, box, at, wide):
            piece = Image.fromarray(np.clip(paint, 0, 255).astype(np.uint8)).crop(box).resize((wide, cell_h), Image.LANCZOS)
            sheet.paste(piece, at)

        cell(left_paint, (x0, y0, x1 + 1, ground), (0, 0), sheet_px)
        cell(right_paint, (rx0, r_ground - tall_px, rx1 + 1, r_ground), (0, cell_h + gap), sheet_px)
        cell(front_paint, (fx0, f_ground - tall_px, fx1 + 1, f_ground), (0, 2 * (cell_h + gap)), front_w)
        cell(back_paint, (bx0, b_ground - tall_px, bx1 + 1, b_ground), (front_w + gap, 2 * (cell_h + gap)), front_w)
        # What faces up: the body's colour, with the glass where the side view has it, nose at the top of the strip.
        along_car = np.interp(np.linspace(0, span - 1, cell_h), np.arange(span), glassy)[:, None, None]
        strip = body_colour * (1 - along_car) + glass_colour * along_car
        sheet.paste(Image.fromarray(np.broadcast_to(strip, (cell_h, top_w, 3)).astype(np.uint8)), (top_x0, 2 * (cell_h + gap)))

        def up_the_cell(p):
            return (tall_px - p[:, 1] / metre) * k

        def from_nose(p):
            return np.clip(nose_z - p[:, 2] / metre, 0, span - 1)

        uv_of = {
            LEFT: lambda p: np.stack([from_nose(p) * k, up_the_cell(p)], axis=1) / sheet_px,
            RIGHT: lambda p: np.stack([(span - 1 - from_nose(p)) * k, cell_h + gap + up_the_cell(p)], axis=1) / sheet_px,
            FRONT: lambda p: np.stack([np.clip((centre_f + p[:, 0] / across - fx0) * k, 1, front_w - 2), 2 * (cell_h + gap) + up_the_cell(p)], axis=1) / sheet_px,
            BACK: lambda p: np.stack([front_w + gap + np.clip((centre_b - p[:, 0] / across - bx0) * k, 1, front_w - 2), 2 * (cell_h + gap) + up_the_cell(p)], axis=1) / sheet_px,
            TOP: lambda p: np.stack([top_x0 + np.clip(0.5 - p[:, 0] / WIDTH, 0.05, 0.95) * top_w, 2 * (cell_h + gap) + from_nose(p) / span * cell_h], axis=1) / sheet_px,
            UNDER_G: lambda p: np.full((len(p), 2), (sheet_px - 4) / sheet_px),
        }
        body_pos, body_nrm, body_uv, body_idx, _ = mk.split_by_paint(pts, nrm, tris, group, uv_of)
        body_idx = body_idx.reshape(-1)
        body_paint = sheet
        fitted = {'shape': str(shape_file), 'length_was': round(was['length'], 2), 'width_was': round(was['width'], 2), 'wheels_moved': [round(wheelbase / 2 - own_front, 3), round(-wheelbase / 2 - own_rear, 3)]}

    # ---- A wheel: a tyre, and on its outer face the drawn rim.
    hub = hubs[0]
    r_px = radius_px
    box = [hub['x'] - r_px, ground - 2 * r_px, hub['x'] + r_px, ground]
    rim = Image.fromarray(left.astype(np.uint8)).crop([round(v) for v in box]).resize((256, 256), Image.LANCZOS)
    sides = 24
    ring = np.linspace(0, 2 * np.pi, sides + 1)
    cy, cz = np.cos(ring) * radius, np.sin(ring) * radius

    def wheel(outer):
        """Positions, normals, picture places and triangles of a wheel whose outer face looks along x * outer."""
        p, n, uv, tread, face = [], [], [], [], []
        # The tread.
        for k in range(sides + 1):
            for x in (-TYRE_WIDE / 2, TYRE_WIDE / 2):
                p.append([x, cy[k], cz[k]])
                n.append([0, np.cos(ring[k]), np.sin(ring[k])])
                uv.append([0.5, 0.5])
        for k in range(sides):
            a, b, c, d = 2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 3
            tread += [a, c, b, b, c, d]
        # The two faces: the outer one wears the rim, the inner one is dark.
        for side in (outer, -outer):
            first = len(p)
            p.append([side * TYRE_WIDE / 2, 0, 0])
            n.append([side, 0, 0])
            uv.append([0.5, 0.5])
            for k in range(sides + 1):
                p.append([side * TYRE_WIDE / 2, cy[k], cz[k]])
                n.append([side, 0, 0])
                # The rim is drawn from the car's left, nose to the left: on the left wheel +z (the nose) is the picture's left.
                uv.append([0.5 - 0.5 * np.sin(ring[k]) * outer, 0.5 - 0.5 * np.cos(ring[k])])
            for k in range(sides):
                tri = [first, first + 1 + k, first + 2 + k]
                (face if side == outer else tread).extend(tri if side > 0 else tri[::-1])
        p, n = np.array(p, np.float32), np.array(n, np.float32)

        def outward(tris):
            tris = np.array(tris, np.uint32).reshape(-1, 3)
            a, b, c = p[tris[:, 0]], p[tris[:, 1]], p[tris[:, 2]]
            wrong = np.sum(np.cross(b - a, c - a) * n[tris[:, 0]], axis=1) < 0
            tris[wrong] = tris[wrong][:, ::-1]
            return tris.reshape(-1)

        return p, n, np.array(uv, np.float32), outward(tread), outward(face)

    # ---- Written out as one .glb.
    blob = bytearray()
    views, accessors = [], []

    def put(data, target=None):
        while len(blob) % 4:
            blob.append(0)
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data), **({'target': target} if target else {})})
        blob.extend(data)
        return len(views) - 1

    def accessor(array, kind, target):
        array = np.ascontiguousarray(array)
        view = put(array.tobytes(), target)
        entry = {'bufferView': view, 'componentType': 5125 if array.dtype == np.uint32 else 5126, 'count': int(array.shape[0]), 'type': kind}
        if kind == 'VEC3' and target == 34962:
            entry['min'] = array.min(axis=0).tolist()
            entry['max'] = array.max(axis=0).tolist()
        accessors.append(entry)
        return len(accessors) - 1

    def picture(image, kind):
        out = BytesIO()
        image.save(out, kind, **({'quality': 90} if kind == 'JPEG' else {}))
        return put(out.getvalue())

    images = [{'bufferView': picture(body_paint, 'JPEG'), 'mimeType': 'image/jpeg', 'name': 'body_paint'}, {'bufferView': picture(rim, 'PNG'), 'mimeType': 'image/png', 'name': 'rim'}]
    flat = {'metallicFactor': 0, 'roughnessFactor': 1}
    materials = [
        {'name': 'Body', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, **flat}},
        {'name': 'Tyre', 'pbrMetallicRoughness': {'baseColorFactor': [(c / 255) ** 2.2 for c in TYRE] + [1], **flat}},
        {'name': 'Rim', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 1}, **flat}},
    ]
    meshes = [
        {'name': 'Body', 'primitives': [{'attributes': {'POSITION': accessor(body_pos, 'VEC3', 34962), 'NORMAL': accessor(body_nrm, 'VEC3', 34962), 'TEXCOORD_0': accessor(body_uv, 'VEC2', 34962)}, 'indices': accessor(body_idx, 'SCALAR', 34963), 'material': 0}]}
    ]
    for name, outer in (('Wheel_L', 1), ('Wheel_R', -1)):
        p, n, uv, tread, face = wheel(outer)
        attributes = {'POSITION': accessor(p, 'VEC3', 34962), 'NORMAL': accessor(n, 'VEC3', 34962), 'TEXCOORD_0': accessor(uv, 'VEC2', 34962)}
        meshes.append({'name': name, 'primitives': [{'attributes': attributes, 'indices': accessor(tread, 'SCALAR', 34963), 'material': 1}, {'attributes': attributes, 'indices': accessor(face, 'SCALAR', 34963), 'material': 2}]})
    out_x = WIDTH / 2 - TYRE_WIDE / 2 + 0.025  # the wheels stand a finger's width proud of the body
    nodes = [{'name': 'Body', 'mesh': 0}]
    for name, mesh, x, zz in (('Wheel_FL', 1, out_x, wheelbase / 2), ('Wheel_FR', 2, -out_x, wheelbase / 2), ('Wheel_RL', 1, out_x, -wheelbase / 2), ('Wheel_RR', 2, -out_x, -wheelbase / 2)):
        nodes.append({'name': name, 'mesh': mesh, 'translation': [x, radius, zz]})
    gltf = {
        'asset': {'version': '2.0', 'generator': 'isekai-delivery tools/build_car.py'},
        'scene': 0,
        'scenes': [{'name': 'car', 'nodes': list(range(len(nodes)))}],
        'nodes': nodes,
        'meshes': meshes,
        'materials': materials,
        'textures': [{'source': 0, 'sampler': 0}, {'source': 1, 'sampler': 0}],
        'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
        'images': images,
        'accessors': accessors,
        'bufferViews': views,
        'buffers': [{'byteLength': len(blob)}],
        'extras': {'length': LENGTH, 'width': WIDTH, 'height': round(float(height), 3), 'wheelbase': round(float(wheelbase), 3), 'wheel_radius': round(float(radius), 3), **({'from_shape': fitted} if fitted else {})},
    }
    text = json.dumps(gltf, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    while len(blob) % 4:
        blob.append(0)
    out = OUT_FROM_SHAPE if shape_file else OUT
    out.parent.mkdir(parents=True, exist_ok=True)
    with open(out, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(text) + 8 + len(blob)))
        f.write(struct.pack('<I4s', len(text), b'JSON'))
        f.write(text)
        f.write(struct.pack('<I4s', len(blob), b'BIN\x00'))
        f.write(blob)
    if peek:
        scratch = HERE / 'scratch/car'
        scratch.mkdir(parents=True, exist_ok=True)
        body_paint.save(scratch / 'body_paint.png')
        rim.save(scratch / 'rim.png')
    print(f'{out.relative_to(HERE)}: {out.stat().st_size // 1024} KB, {len(body_idx) // 3} triangles in the body')
    if fitted:
        print(f"the shape came {fitted['length_was']} times as long as tall and {fitted['width_was']} as wide (the drawings: {LENGTH / height:.2f} and {WIDTH / height:.2f}); its wheels were moved {fitted['wheels_moved'][0]:+.2f} m and {fitted['wheels_moved'][1]:+.2f} m to stand under the drawn ones")
    print(f'length {LENGTH} m, width {WIDTH} m, height {height:.2f} m, wheelbase {wheelbase:.2f} m, wheels {radius * 2:.2f} m across')


if __name__ == '__main__':
    main()
