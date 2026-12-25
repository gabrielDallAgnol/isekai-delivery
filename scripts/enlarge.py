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
    net = ncnn.Net()
    net.opt.num_threads = os.cpu_count() or 2
    net.load_param(f'{models}/{name}.param')
    net.load_model(f'{models}/{name}.bin')
    a = np.asarray(picture.convert('RGB'), np.float32) / 255
    h, w, _ = a.shape
    framed = np.pad(a, ((EDGE, EDGE), (EDGE, EDGE), (0, 0)), 'reflect')
    out = np.zeros((h * times, w * times, 3), np.uint8)
    for y in range(0, h, TILE):
        for x in range(0, w, TILE):
            th, tw = min(TILE, h - y), min(TILE, w - x)
            piece = framed[y : y + th + EDGE * 2, x : x + tw + EDGE * 2].transpose(2, 0, 1)
            run = net.create_extractor()
            run.input('data', ncnn.Mat(np.ascontiguousarray(piece)).clone())
            _, made = run.extract('output')
            made = np.array(made).transpose(1, 2, 0)[EDGE * times : (EDGE + th) * times, EDGE * times : (EDGE + tw) * times]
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
