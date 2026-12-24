#!/usr/bin/env python3
"""
Make a house for the game from ONE drawing of it and the shape an image-to-3D service made from that drawing: the
shape is made small enough for the web, and the drawing is laid back onto it as its paint (docs/house-look-test.md).

    tools/image_to_3d.sh ...                      # the shape, once (see docs/house-look-test.md)
    python3 tools/build_house.py                  # reads public/art/house/cutout.jpg and scratch/house3d/one_white_mesh.glb,
                                                  # writes public/models/house/house.glb
    python3 tools/build_house.py --peek           # also writes scratch/house3d/fit.png: the shape's outline over the drawing

Needs Python with numpy, Pillow and fast-simplification.

How the paint is laid on:
- The drawing shows the house from its front-right corner. The tool finds where the painter's eye was, by turning
  and tilting the shape until its outline lies on the drawing's outline.
- Every point of the shape that looks toward the front, the right or up is then painted with what the drawing shows
  at that point.
- The drawing does not show the left side or the back. A house is nearly the same on both sides and both ends, so
  what looks left is painted as its mirror point on the right, and what looks back as its mirror point at the front.
  The back therefore has the front's door: a house that has to be right from behind needs a second drawing.

The house stands on the origin, front toward +z, sizes in metres: as the lab's other houses do.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
import meshkit as mk  # noqa: E402

HERE = Path(__file__).resolve().parent.parent
DRAWING = HERE / 'public/art/house/cutout.jpg'
SHAPE = HERE / 'scratch/house3d/one_white_mesh.glb'
OUT = HERE / 'public/models/house/house.glb'

TRIANGLES = 36000  # what the house is made of in the game
WALL_HEIGHT = 2.4  # metres from the ground to where the walls meet the eaves: it sets the house's size
FIT = 192  # the outline is compared at this many pixels a side


def largest_piece(points, faces):
    """Only the largest connected piece of the shape: the generator leaves small bits floating beside it."""
    label = np.arange(len(points))
    while True:
        low = label[faces].min(axis=1)
        new = label.copy()
        for k in range(3):
            np.minimum.at(new, faces[:, k], low)
        new = new[new]  # (jumping to the label's own label: far fewer rounds)
        if (new == label).all():
            break
        label = new
    of_face = label[faces[:, 0]]
    names, counts = np.unique(of_face, return_counts=True)
    faces = faces[of_face == names[counts.argmax()]]
    used, back = np.unique(faces.reshape(-1), return_inverse=True)
    return points[used], back.reshape(-1, 3)


def eye(azimuth, elevation):
    """The painter's eye, as three directions in the house's own space: to the picture's right, up the picture, and toward the eye."""
    a, e = np.radians(azimuth), np.radians(elevation)
    toward = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)])
    right = np.array([np.cos(a), 0, -np.sin(a)])
    up = np.cross(toward, right)
    return right, up, toward


def seen(points, view, far):
    """Where points fall in the picture, before it is sized and placed: (x to the right, y up). `far` is how many times the house's size away the eye is (0: endlessly far)."""
    right, up, toward = view
    x, y, z = points @ right, points @ up, points @ toward
    if far:
        shrink = 1 / (1 - z / far)
        return x * shrink, y * shrink
    return x, y


def main():
    peek = '--peek' in sys.argv
    drawing = np.asarray(Image.open(DRAWING).convert('RGB')).astype(np.float32)
    mask = mk.drawn_mask(drawing)
    ys, xs = np.where(mask)
    dx0, dx1, dy0, dy1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    # The drawing's outline, small, for comparing.
    small = np.asarray(Image.fromarray((mask[dy0:dy1, dx0:dx1] * 255).astype(np.uint8)).resize((FIT, FIT), Image.BILINEAR)) > 127

    def near_corner(outline):
        """How far across the outline its lowest point is, 0 to 1: the foot of the corner nearest the eye."""
        rows = np.where(outline.any(axis=1))[0]
        foot = outline[rows.max() - 2 : rows.max() + 1]
        return float(np.median(np.where(foot.any(axis=0))[0])) / (outline.shape[1] - 1)

    drawn_corner = near_corner(small)

    points, faces = mk.read_glb(SHAPE)
    points, faces = largest_piece(points, faces)
    points, faces = mk.simplify(points, faces, TRIANGLES)
    points, faces = largest_piece(points, faces)
    faces = mk.outward(points, faces)

    # ---- The walls and the eaves: the walls are the part that is the same width all the way up.
    low, high = points.min(axis=0), points.max(axis=0)
    tall = high[1] - low[1]
    levels = np.linspace(low[1] + tall * 0.03, high[1], 80)
    wide = np.array([np.ptp(points[np.abs(points[:, 1] - y) < tall * 0.02][:, 0]) if (np.abs(points[:, 1] - y) < tall * 0.02).sum() > 8 else 0 for y in levels])
    wall_wide = np.median(wide[: len(wide) // 5])
    eave_at = levels[np.argmax(wide > wall_wide * 1.08)]
    in_wall = (points[:, 1] > low[1] + tall * 0.05) & (points[:, 1] < eave_at - tall * 0.03)
    centre_x = (np.percentile(points[in_wall, 0], 1) + np.percentile(points[in_wall, 0], 99)) / 2
    centre_z = (np.percentile(points[in_wall, 2], 1) + np.percentile(points[in_wall, 2], 99)) / 2
    # Stood on the ground, its walls' middle on the origin, and sized by the height of its walls.
    scale = WALL_HEIGHT / (eave_at - low[1])
    points = (points - [centre_x, low[1], centre_z]) * scale
    half_x = np.ptp(points[in_wall, 0]) / 2
    half_z = np.ptp(points[in_wall, 2]) / 2
    size = points.max(axis=0) - points.min(axis=0)
    middle = (points.max(axis=0) + points.min(axis=0)) / 2
    reach = float(np.linalg.norm(size))

    # ---- Where the painter's eye was: the turn, the tilt and the distance at which the shape's outline best covers the drawing's.
    normals_f = mk.face_normals(points, faces)
    area = np.linalg.norm(normals_f, axis=1)
    rng = np.random.default_rng(7)
    pick = rng.choice(len(faces), 160000, p=area / area.sum())
    w = rng.dirichlet([1, 1, 1], len(pick))
    cloud = points[faces[pick, 0]] * w[:, :1] + points[faces[pick, 1]] * w[:, 1:2] + points[faces[pick, 2]] * w[:, 2:]

    def outline(azimuth, elevation, far, deep):
        """The shape's outline from an eye, with the house made `deep` times as deep; and the outline's own box."""
        x, y = seen(cloud * [1, 1, deep] - middle * [1, 1, deep], eye(azimuth, elevation), far * reach if far else 0)
        box = (x.min(), x.max(), y.min(), y.max())
        px = np.clip(((x - box[0]) / (box[1] - box[0]) * (FIT - 1)).astype(int), 0, FIT - 1)
        py = np.clip(((box[3] - y) / (box[3] - box[2]) * (FIT - 1)).astype(int), 0, FIT - 1)
        got = np.zeros((FIT, FIT), bool)
        got[py, px] = True
        # (a point for each sample leaves pinholes: closed by one step of growing)
        got[1:, :] |= got[:-1, :]
        got[:, 1:] |= got[:, :-1]
        return got, box

    def score(azimuth, elevation, far, deep):
        got, box = outline(azimuth, elevation, far, deep)
        # The outline is stretched to the drawing's box, so its own proportions have to agree too.
        shape_wide = (box[1] - box[0]) / (box[3] - box[2])
        drawn_wide = (dx1 - dx0) / (dy1 - dy0)
        # And the corner nearest the eye has to stand where the drawing has it: that is what says how far round the
        # eye is. Without it the outline can be covered nearly as well from a turn that puts the front wall's paint
        # round the corner onto the side wall.
        return (got & small).sum() / (got | small).sum() - abs(np.log(shape_wide / drawn_wide)) * 0.6 - abs(near_corner(got) - drawn_corner) * 2.5

    # The generator makes a house deeper or shallower than it was drawn, since one drawing does not say how deep it is.
    # So the depth is fitted too: with the wrong depth no eye puts both the front and the side where the drawing has
    # them, and one wall's paint is smeared.
    best = (-9, 0, 0, 0, 1)
    for deep in np.arange(0.5, 1.21, 0.1):
        for far in (0, 6, 3.5, 2.4):
            for azimuth in range(14, 62, 4):
                for elevation in range(-6, 26, 4):
                    s = score(azimuth, elevation, far, deep)
                    if s > best[0]:
                        best = (s, azimuth, elevation, far, deep)
    _, a0, e0, f0, d0 = best
    for deep in (d0 - 0.05, d0, d0 + 0.05):
        for far in sorted({f0, f0 * 0.85, f0 * 1.2} if f0 else {0, 9}):
            for azimuth in np.arange(a0 - 3, a0 + 3.1, 1.5):
                for elevation in np.arange(e0 - 3, e0 + 3.1, 1.5):
                    s = score(azimuth, elevation, far, deep)
                    if s > best[0]:
                        best = (s, float(azimuth), float(elevation), far, float(deep))
    fit_score, azimuth, elevation, far, deep = best
    got, box = outline(azimuth, elevation, far, deep)
    overlap = float((got & small).sum() / (got | small).sum())
    view = eye(azimuth, elevation)
    # The house takes the depth that fits its drawing.
    points = points * [1, 1, deep]
    middle = middle * [1, 1, deep]
    half_z *= deep

    # ---- The paint: each point's place in the drawing.
    def place(p, mirror_x, mirror_z, lowered=False):
        # (Mirrored about the walls' middle, which is the origin; then measured from the same point the outline was.)
        q = p * [mirror_x, 1, mirror_z] - middle
        if lowered:
            # The top of the ridge is seen edge on, as a line of ink: it takes the thatch a little down the near slope.
            q = q + np.array([0.0, -0.55, 0.0]) + 0.35 * view[2] * [1, 0, 1]
        x, y = seen(q, view, far * reach if far else 0)
        u = (dx0 + (x - box[0]) / (box[1] - box[0]) * (dx1 - dx0)) / drawing.shape[1]
        v = (dy0 + (box[3] - y) / (box[3] - box[2]) * (dy1 - dy0)) / drawing.shape[0]
        return np.stack([u, v], axis=1)

    normals = mk.point_normals(points, faces, rounds=1)
    smooth_f = mk.unit(normals[faces].mean(axis=1))
    centre_f = points[faces].mean(axis=1)
    # What looks left is painted as its mirror on the right; what looks back as its mirror at the front. Only walls and
    # roof that clearly look that way: a face that looks mostly up is seen well enough from the eye itself.
    looks_left = smooth_f[:, 0] < -0.3
    looks_back = smooth_f[:, 2] < -0.3
    edge_on = (smooth_f[:, 1] > 0.75) & (centre_f[:, 1] > points[:, 1].max() - 1.2)
    group = looks_left.astype(int) + 2 * looks_back.astype(int) + 4 * edge_on.astype(int)
    # (The mirror of the middle is the middle: the walls' middle is the origin, but the roof's may be a little off it.)
    uv_of = {g: (lambda p, g=g: place(p, -1 if g & 1 else 1, -1 if g & 2 else 1, bool(g & 4))) for g in range(8)}
    out_p, out_n, out_uv, out_f, _ = mk.split_by_paint(points, normals, faces, group, uv_of)

    # The drawing's colours carried out over its paper (worked at half size: the paper's colour needs no detail).
    half = Image.fromarray(drawing.astype(np.uint8)).resize((drawing.shape[1] // 2, drawing.shape[0] // 2), Image.BILINEAR)
    half_mask = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).resize(half.size, Image.BILINEAR)) > 250
    spread = Image.fromarray(np.clip(mk.bleed(np.asarray(half), half_mask, steps=140), 0, 255).astype(np.uint8)).resize((drawing.shape[1], drawing.shape[0]), Image.BILINEAR)
    inner = mask & np.roll(mask, 2, 0) & np.roll(mask, -2, 0) & np.roll(mask, 2, 1) & np.roll(mask, -2, 1)
    paint = Image.fromarray(np.where(inner[..., None], drawing, np.asarray(spread)).astype(np.uint8))
    glb = mk.Glb('isekai-delivery tools/build_house.py')
    material = glb.paint('Paint', texture=glb.picture(paint, 'JPEG', name='house_paint'))
    glb.part('House', glb.shape('House', [(glb.corners(out_p, out_n, out_uv), glb.triangles(out_f), material)]))
    extras = {
        'width': round(float(half_x * 2), 2),
        'depth': round(float(half_z * 2), 2),
        'height': round(float(points[:, 1].max()), 2),
        'wall_height': WALL_HEIGHT,
        'reach': round(float(np.hypot(*(np.abs(points[:, [0, 2]]).max(axis=0)))), 2),
        'eye': {'turn': round(float(azimuth), 1), 'tilt': round(float(elevation), 1), 'far': round(float(far), 2), 'overlap': round(overlap, 3), 'deep': round(float(deep), 2)},
    }
    glb.write(OUT, extras)

    if peek:
        # The shape's outline (orange) over the drawing, to see how well the eye was found.
        scratch = HERE / 'scratch/house3d'
        scratch.mkdir(parents=True, exist_ok=True)
        over = Image.fromarray(drawing.astype(np.uint8)).convert('RGBA')
        sized = Image.fromarray((got * 255).astype(np.uint8)).resize((dx1 - dx0, dy1 - dy0), Image.NEAREST)
        edge = np.asarray(sized) > 127
        rim = edge & ~(np.roll(edge, 3, 0) & np.roll(edge, -3, 0) & np.roll(edge, 3, 1) & np.roll(edge, -3, 1))
        layer = np.zeros((drawing.shape[0], drawing.shape[1], 4), np.uint8)
        layer[dy0:dy1, dx0:dx1][rim] = (255, 140, 0, 255)
        over = Image.alpha_composite(over, Image.fromarray(layer))
        ImageDraw.Draw(over).text((20, 20), f'turn {azimuth:.0f}, tilt {elevation:.0f}, far {far:.1f}, overlap {overlap:.2f}', fill=(0, 0, 0, 255))
        over.convert('RGB').save(scratch / 'fit.png')

    print(f'{OUT.relative_to(HERE)}: {OUT.stat().st_size // 1024} KB, {len(out_f)} triangles')
    print(f"walls {extras['width']} m by {extras['depth']} m and {WALL_HEIGHT} m high; {extras['height']} m to the ridge")
    print(f'the eye: turned {azimuth:.0f} degrees from the front, tilted {elevation:.0f}, {"far off" if not far else f"{far:.1f} house-lengths away"}; the house made {deep:.2f} times as deep; outlines overlap {overlap:.2f}')


if __name__ == '__main__':
    main()
