#!/usr/bin/env python3
"""
A real mountain pass as land for the game: the real road's line and the real shape of the hills round it.

    python3 tools/real_pass.py            # writes public/land/usui.json
    python3 tools/real_pass.py --peek     # also writes scratch/realpass/peek.png, the land in relief with the road on it

What it takes, and from where (both are open data on Amazon's servers, read over plain HTTPS, no key):
  - the road: Overture Maps' transportation segments (OpenStreetMap's roads; ODbL). Only the few row groups of the one
    file that covers the pass are read, by ranges; nothing like the whole 73 GB is fetched.
  - the land: Terrain Tiles (Mapzen's, kept on by AWS), which in Japan are NASA's SRTM, about 30 m to a sample.

What it makes of them: one stretch of the road as a line of points four metres apart, and two grids of heights, a
fine one round the road and a coarse one of the mountains beyond, all in metres from the middle of the stretch, east
as +x and south as +z (the game's north is -z). The land is smoothed: at 30 m a sample the data cannot show a road's
bench, and its small bumps are tree tops. The game cuts the road level into the hillside itself (src/town/land.ts).

Needs numpy, Pillow, requests, pyarrow and shapely.
"""
import base64
import bisect
import io
import json
import math
import re
import sys
import time
from pathlib import Path

import numpy as np
import requests
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent.parent
KEPT = HERE / 'scratch/realpass'
OUT = HERE / 'public/land/usui.json'

# The pass: Usui, between Sakamoto and Karuizawa, where the old Nakasendo highway crossed the mountains. The road is
# the old Route 18 of the 1880s, known for its 184 bends. The stretch taken is the 1.6 km of it that turns most.
NAME = 'usui'
LAT0, LON0 = 36.355, 138.685
BOX = (138.64, 36.33, 138.73, 36.38)  # west, south, east, north: where roads are looked for
ROAD = '\u56fd\u905318\u53f7'  # "National Route 18"
FROM, LENGTH = 8850, 1600  # metres along the joined road, from its western end
MARGIN = 300  # land kept round the stretch, metres (the coarse grid carries the mountains on from there)
STEP = 5  # the fine grid's step, metres
FAR, FAR_STEP = 2600, 100  # the coarse grid: half its side, and its step
ZOOM = 14
RELEASE = '2026-12-16.0'
BUCKET = 'https://overturemaps-us-west-2.s3.amazonaws.com/'
TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'

KX = 111320 * math.cos(math.radians(LAT0))
KZ = 110950
session = requests.Session()


def get(url, **more):
    for attempt in range(4):
        try:
            r = session.get(url, timeout=60, **more)
            r.raise_for_status()
            return r
        except Exception:
            if attempt == 3:
                raise
            time.sleep(2 * (attempt + 1))


class Ranged(io.RawIOBase):
    """A file on a server, read a megabyte at a time as it is asked for."""

    BLOCK = 1 << 20

    def __init__(self, url, size):
        self.url, self.size, self.at, self.blocks = url, size, 0, {}

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.at

    def seek(self, to, whence=0):
        self.at = to if whence == 0 else self.at + to if whence == 1 else self.size + to
        return self.at

    def read(self, n=-1):
        if n < 0:
            n = self.size - self.at
        out = bytearray()
        while n > 0 and self.at < self.size:
            i, off = divmod(self.at, self.BLOCK)
            if i not in self.blocks:
                a = i * self.BLOCK
                self.blocks[i] = get(self.url, headers={'Range': f'bytes={a}-{min(self.size, a + self.BLOCK) - 1}'}).content
            piece = self.blocks[i][off : off + n]
            out += piece
            self.at += len(piece)
            n -= len(piece)
        return bytes(out)

    def readinto(self, b):
        data = self.read(len(b))
        b[: len(data)] = data
        return len(data)


def roads():
    """Every road in the box: kept in scratch after the first time, since it is the slow part."""
    kept = KEPT / f'roads_{RELEASE}.json'
    if kept.exists():
        return json.loads(kept.read_text())
    import pyarrow.parquet as pq
    from shapely import wkb

    w, s, e, n = BOX
    listing = get(BUCKET, params={'list-type': '2', 'prefix': f'release/{RELEASE}/theme=transportation/type=segment/'}).text
    files = [(k, int(size)) for k, size in re.findall(r'<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>', listing)]
    if not files:
        sys.exit(f'no road files for release {RELEASE}: the release may have been taken down, name a newer one')
    found = []
    for key, size in files:
        f = pq.ParquetFile(Ranged(BUCKET + key, size))
        meta = f.metadata
        names = [meta.schema.column(i).path for i in range(meta.num_columns)]
        ix = {k: names.index(f'bbox.{k}') for k in ('xmin', 'xmax', 'ymin', 'ymax')}
        for g in range(meta.num_row_groups):
            st = {k: meta.row_group(g).column(i).statistics for k, i in ix.items()}
            if all(v is not None and v.has_min_max for v in st.values()) and not (st['xmin'].min <= e and st['xmax'].max >= w and st['ymin'].min <= n and st['ymax'].max >= s):
                continue
            for row in f.read_row_group(g, columns=['id', 'geometry', 'bbox', 'subtype', 'class', 'names']).to_pylist():
                b = row['bbox']
                if row['subtype'] == 'road' and b['xmin'] <= e and b['xmax'] >= w and b['ymin'] <= n and b['ymax'] >= s:
                    found.append({'id': row['id'], 'class': row['class'], 'name': (row['names'] or {}).get('primary'), 'line': [list(c) for c in wkb.loads(row['geometry']).coords]})
    KEPT.mkdir(parents=True, exist_ok=True)
    kept.write_text(json.dumps(found))
    return found


def local(lon, lat):
    return ((lon - LON0) * KX, -(lat - LAT0) * KZ)


def joined(found):
    """The named road's pieces, end to end, from its western end, as points five metres apart."""
    segs = [[local(*c) for c in r['line']] for r in found if r['name'] == ROAD and r['class'] == 'trunk']
    key = lambda p: (round(p[0], 1), round(p[1], 1))
    ends = {}
    for i, s in enumerate(segs):
        for e in (0, -1):
            ends.setdefault(key(s[e]), []).append((i, e))
    start = min(range(len(segs)), key=lambda i: min(p[0] for p in segs[i]))
    e = next((e for e in (0, -1) if len(ends[key(segs[start][e])]) == 1), 0)
    line = list(segs[start] if e == 0 else segs[start][::-1])
    used = {start}
    while True:
        nxt = [(i, e) for (i, e) in ends.get(key(line[-1]), []) if i not in used]
        if not nxt:
            break
        i, e = nxt[0]
        line += (segs[i] if e == 0 else segs[i][::-1])[1:]
        used.add(i)
    return line


def along(line, every):
    s = [0.0]
    for a, b in zip(line, line[1:]):
        s.append(s[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))

    def at(d):
        i = min(len(s) - 2, max(0, bisect.bisect_right(s, d) - 1))
        t = (d - s[i]) / max(1e-6, s[i + 1] - s[i])
        return (line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t)

    return at, s[-1]


class Heights:
    """The land's height anywhere in the box, from the tiles (each kept in scratch once fetched)."""

    def __init__(self, x0, z0, x1, z1):
        self.tx0, self.ty0 = (int(v) for v in self.tile(x0, z0))
        tx1, ty1 = (int(v) for v in self.tile(x1, z1))
        self.picture = np.zeros(((ty1 - self.ty0 + 1) * 256, (tx1 - self.tx0 + 1) * 256), np.float32)
        (KEPT / 'tiles').mkdir(parents=True, exist_ok=True)
        for ty in range(self.ty0, ty1 + 1):
            for tx in range(self.tx0, tx1 + 1):
                kept = KEPT / 'tiles' / f'{ZOOM}_{tx}_{ty}.png'
                if not kept.exists():
                    kept.write_bytes(get(TILES.format(z=ZOOM, x=tx, y=ty)).content)
                a = np.asarray(Image.open(kept).convert('RGB')).astype(np.float32)
                # (Terrarium tiles: metres = red * 256 + green + blue / 256 - 32768.)
                self.picture[(ty - self.ty0) * 256 : (ty - self.ty0 + 1) * 256, (tx - self.tx0) * 256 : (tx - self.tx0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

    @staticmethod
    def tile(x, z):
        lon, lat = LON0 + x / KX, LAT0 - z / KZ
        n = 2**ZOOM
        return ((lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)

    def grid(self, cx, cz, half, step):
        """Heights on a square grid, north-west corner first, row by row."""
        n = int(round(2 * half / step)) + 1
        xs = cx - half + np.arange(n) * step
        zs = cz - half + np.arange(n) * step
        out = np.zeros((n, n), np.float32)
        for j, z in enumerate(zs):
            for i, x in enumerate(xs):
                fx, fy = self.tile(x, z)
                px = (fx - self.tx0) * 256 - 0.5
                py = (fy - self.ty0) * 256 - 0.5
                ix = max(0, min(self.picture.shape[1] - 2, int(math.floor(px))))
                iy = max(0, min(self.picture.shape[0] - 2, int(math.floor(py))))
                u, v = px - ix, py - iy
                p = self.picture
                out[j, i] = p[iy, ix] * (1 - u) * (1 - v) + p[iy, ix + 1] * u * (1 - v) + p[iy + 1, ix] * (1 - u) * v + p[iy + 1, ix + 1] * u * v
        return out


def blurred(a, sigma):
    """Smoothed with a bell curve `sigma` samples wide, edges held."""
    r = max(1, int(sigma * 3))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()
    pad = np.pad(a, r, mode='edge')
    rows = np.apply_along_axis(lambda v: np.convolve(v, k, mode='valid'), 1, pad)
    return np.apply_along_axis(lambda v: np.convolve(v, k, mode='valid'), 0, rows)


def packed(a, base):
    """Heights as whole decimetres above `base`, two bytes each, as text."""
    return base64.b64encode(np.clip(np.round((a - base) * 10), 0, 65535).astype('<u2').tobytes()).decode()


def main():
    peek = '--peek' in sys.argv
    line = joined(roads())
    at, total = along(line, 5)
    if total < FROM + LENGTH:
        sys.exit(f'the joined road is {total:.0f} m long, shorter than the stretch asked for')
    stretch = [at(FROM + d) for d in np.arange(0, LENGTH + 0.1, 4)]
    xs = [p[0] for p in stretch]
    zs = [p[1] for p in stretch]
    cx, cz = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2
    half = math.ceil((max(max(xs) - min(xs), max(zs) - min(zs)) / 2 + MARGIN) / 50) * 50
    heights = Heights(cx - FAR - 200, cz - FAR - 200, cx + FAR + 200, cz + FAR + 200)
    # (The fine grid is smoothed over about 14 m, which takes the tree tops off and leaves the slopes; the coarse one
    # over 60 m, which leaves the mountains.)
    near = blurred(heights.grid(cx, cz, half, STEP), 14 / STEP)
    far = blurred(heights.grid(cx, cz, FAR, FAR_STEP), 0.6)
    base = math.floor(min(near.min(), far.min()) - 5)
    road = [[round(x - cx, 2), round(z - cz, 2)] for x, z in stretch]
    high = [float(heights.grid(x, z, 0, STEP)[0, 0]) for x, z in stretch[::10]]
    if high[0] < high[-1]:
        road.reverse()  # (it is driven downhill)
    data = {
        'name': NAME,
        'about': 'Usui Pass, Gunma and Nagano, Japan: 1.6 km of the old Route 18, where the Nakasendo highway crossed the mountains. Real road line and real land, smoothed.',
        'where': {'lat': round(LAT0 - cz / KZ, 5), 'lon': round(LON0 + cx / KX, 5)},
        'credit': [
            'Road line: (c) OpenStreetMap contributors, Overture Maps Foundation (ODbL).',
            'Land: Terrain Tiles on AWS; SRTM terrain data courtesy of the U.S. Geological Survey.',
        ],
        'base': base,
        'near': {'half': half, 'step': STEP, 'count': near.shape[0], 'heights': packed(near, base)},
        'far': {'half': FAR, 'step': FAR_STEP, 'count': far.shape[0], 'heights': packed(far, base)},
        'road': road,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, separators=(',', ':')))
    print(f'{OUT.relative_to(HERE)}: {OUT.stat().st_size // 1024} KB')
    print(f'the road: {LENGTH} m of {total:.0f} m, falling from {max(high):.0f} m to {min(high):.0f} m above the sea')
    print(f'the land: {2 * half} m square at {STEP} m a sample ({near.shape[0]} by {near.shape[0]}), {near.min():.0f} to {near.max():.0f} m; the mountains beyond: {2 * FAR} m square, {far.min():.0f} to {far.max():.0f} m')
    if peek:
        gy, gx = np.gradient(near, STEP)
        shade = np.clip(0.55 + (-gx * 0.6 + gy * 0.6), 0, 1)
        im = Image.fromarray((shade * 255).astype(np.uint8)).convert('RGB').resize((900, 900), Image.LANCZOS)
        d = ImageDraw.Draw(im)
        d.line([((x + half) / (2 * half) * 900, (z + half) / (2 * half) * 900) for x, z in road], fill=(230, 120, 30), width=3)
        (KEPT / 'peek.png').parent.mkdir(parents=True, exist_ok=True)
        im.save(KEPT / 'peek.png')


if __name__ == '__main__':
    main()
