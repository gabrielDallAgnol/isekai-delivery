"""Make a painted sheet or the room larger without blur, on this machine, with a small network made for drawn pictures.

    python3 -m venv scratch/venv && scratch/venv/bin/pip install ncnn numpy pillow
    (the network: models/realesrgan-x4plus-anime.{param,bin}, from the release realesrgan-ncnn-vulkan-20220424 of
     github.com/xinntao/Real-ESRGAN, BSD 3-Clause; put the folder's path in ENLARGE_MODELS)
    scratch/venv/bin/python scripts/enlarge.py in.jpg out.jpg 3456

It draws nothing new: it sharpens the lines that are there as it enlarges them, which plain stretching does not. The last
number is how wide the result is. The owner's own picture is what goes in, never one that has been through this before.
"""
import os
import sys

import ncnn
import numpy as np
from PIL import Image

TILE, EDGE = 192, 16


def enlarge(picture: Image.Image, models: str, name: str = 'realesrgan-x4plus-anime', times: int = 4) -> Image.Image:
    def loaded() -> ncnn.Net:
        net = ncnn.Net()
        net.opt.num_threads = os.cpu_count() or 2
        # (Full precision: with it one sheet came out right that had failed twelve times without.)
        net.opt.use_fp16_packed = net.opt.use_fp16_storage = net.opt.use_fp16_arithmetic = net.opt.use_bf16_storage = False
        net.load_param(f'{models}/{name}.param')
        net.load_model(f'{models}/{name}.bin')
        return net

    net = loaded()
    a = np.asarray(picture.convert('RGB'), np.float32) / 255
    h, w, _ = a.shape
    framed = np.pad(a, ((EDGE, EDGE), (EDGE, EDGE), (0, 0)), 'reflect')
    out = np.zeros((h * times, w * times, 3), np.uint8)
    for y in range(0, h, TILE):
        for x in range(0, w, TILE):
            th, tw = min(TILE, h - y), min(TILE, w - x)
            piece = framed[y : y + th + EDGE * 2, x : x + tw + EDGE * 2].transpose(2, 0, 1)
            # (Now and then the network loads badly, and every tile it makes has a dark smear in its corner or is black: on
            # 25 December 2026 that spoiled two sheets. So each tile is held against the plain picture it was made from, and
            # if it strays the network is loaded again and the tile made again.)
            plain = a[y : y + th, x : x + tw]
            for attempt in range(6):
                run = net.create_extractor()
                given = ncnn.Mat(np.ascontiguousarray(piece)).clone()
                run.input('data', given)
                _, mat = run.extract('output')
                made = np.array(mat).transpose(1, 2, 0)[EDGE * times : (EDGE + th) * times, EDGE * times : (EDGE + tw) * times].copy()
                small = made.reshape(th, times, tw, times, 3).mean((1, 3))
                off = np.abs(np.clip(small, 0, 1) - plain).mean(2)
                worst = max(off[i : i + 12, j : j + 12].mean() for i in range(0, th, 12) for j in range(0, tw, 12))
                if np.isfinite(made).all() and worst < 0.16:
                    break
                print(f'tile {x},{y} strays by {worst:.2f}: again', flush=True)
                net = loaded()
            else:
                raise SystemExit(f'tile {x},{y} never came out right')
            out[y * times : (y + th) * times, x * times : (x + tw) * times] = (np.clip(made, 0, 1) * 255 + 0.5).astype(np.uint8)
        print(f'{min(h, y + TILE)} of {h}', flush=True)
    return Image.fromarray(out)


if __name__ == '__main__':
    source, to, wide = sys.argv[1], sys.argv[2], int(sys.argv[3])
    picture = Image.open(source).convert('RGB')
    made = enlarge(picture, os.environ['ENLARGE_MODELS'])
    size = (wide, round(wide * picture.height / picture.width))
    # (A third of the plain stretched picture is laid back over it: the network irons out the brush and the paper.)
    made = Image.blend(made.resize(size, Image.LANCZOS), picture.resize(size, Image.LANCZOS), 0.32)
    made.save(to, **({'quality': 86, 'optimize': True} if to.endswith('.jpg') else {'optimize': True}))
    print(to, made.size, os.path.getsize(to))
