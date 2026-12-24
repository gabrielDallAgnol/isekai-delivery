"""
What the model-building tools share: reading a generated shape, making it small enough for the web, cutting the
paper off a drawing, and writing a .glb. Needs numpy and Pillow; making a shape smaller also needs
fast-simplification (pip install fast-simplification).
"""
import json
import struct
from io import BytesIO

import numpy as np

PAPER = 242  # this bright in red, green and blue is paper (evolution's tools take the same)


def read_glb(path):
    """The points and triangles of the first shape in a .glb, with the triangles that are no triangle left out."""
    data = open(path, 'rb').read()
    length, _ = struct.unpack('<I4s', data[12:20])
    doc = json.loads(data[20 : 20 + length])
    start = 20 + length + 8

    def accessor(i):
        a = doc['accessors'][i]
        view = doc['bufferViews'][a['bufferView']]
        offset = start + view.get('byteOffset', 0) + a.get('byteOffset', 0)
        kind = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']]
        width = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        return np.frombuffer(data, kind, a['count'] * width, offset).reshape(-1, width)

    part = doc['meshes'][0]['primitives'][0]
    points = accessor(part['attributes']['POSITION']).astype(np.float64)
    faces = accessor(part['indices']).astype(np.int64).reshape(-1, 3)
    # (The generator pads its list with triangles whose three corners are one point: nearly half of it.)
    real = (faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2])
    return points, faces[real]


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


def simplify(points, faces, target):
    """The same shape in about `target` triangles."""
    try:
        import fast_simplification
    except ImportError as error:
        raise SystemExit('Making a generated shape smaller needs: pip install fast-simplification') from error
    if len(faces) <= target:
        return points, faces
    p, f = fast_simplification.simplify(points.astype(np.float32), faces.astype(np.uint32), target_count=int(target))
    return p.astype(np.float64), f.astype(np.int64)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def face_normals(points, faces):
    a, b, c = points[faces[:, 0]], points[faces[:, 1]], points[faces[:, 2]]
    return np.cross(b - a, c - a)  # as long as twice the triangle's size


def point_normals(points, faces, rounds=0):
    """A normal at every point: its triangles' normals, the larger counting for more; `rounds` smooths them further."""
    by_face = face_normals(points, faces)
    out = np.zeros_like(points)
    for k in range(3):
        np.add.at(out, faces[:, k], by_face)
    out = unit(out)
    for _ in range(rounds):
        spread = np.zeros_like(out)
        for a, b in ((0, 1), (1, 2), (2, 0)):
            np.add.at(spread, faces[:, a], out[faces[:, b]])
            np.add.at(spread, faces[:, b], out[faces[:, a]])
        out = unit(out + 0.5 * unit(spread))
    return out


def outward(points, faces):
    """The same triangles, all wound so that they face out of the shape (it has to be closed, or nearly)."""
    a, b, c = points[faces[:, 0]], points[faces[:, 1]], points[faces[:, 2]]
    volume = np.einsum('ij,ij->i', a - points.mean(axis=0), np.cross(b - a, c - a)).sum()
    return faces if volume > 0 else faces[:, ::-1].copy()


def drawn_mask(rgb):
    """Everything in a drawing that is not paper reached from the picture's edge."""
    pale = rgb.min(axis=2) >= PAPER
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
    """Carry a drawing's colours out over its paper, so a point just outside the outline is never painted white."""
    out = rgb.astype(np.float32).copy()
    known = mask.copy()
    for _ in range(steps):
        total = np.zeros_like(out)
        count = np.zeros(known.shape, np.float32)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            total += np.roll(out, (dy, dx), axis=(0, 1)) * np.roll(known, (dy, dx), axis=(0, 1))[..., None]
            count += np.roll(known, (dy, dx), axis=(0, 1))
        new = (~known) & (count > 0)
        out[new] = total[new] / count[new][:, None]
        known |= new
        if known.all():
            break
    return out


def split_by_paint(points, normals, faces, group, uv_of):
    """
    Give every triangle the picture its group says, and every corner its place in that picture. A point shared by
    triangles of two groups becomes two points, one for each picture. `uv_of[g](points)` gives the places for group g.
    Returns points, normals, places and triangles, the triangles in the order of their groups, and where each group's
    triangles begin and end.
    """
    out_p, out_n, out_uv, out_f, spans = [], [], [], [], {}
    base = 0
    done = 0
    for g in sorted(set(group.tolist())):
        tris = faces[group == g]
        used, back = np.unique(tris.reshape(-1), return_inverse=True)
        out_p.append(points[used])
        out_n.append(normals[used])
        out_uv.append(uv_of[g](points[used]))
        out_f.append(back.reshape(-1, 3) + base)
        spans[g] = (done, done + len(tris))
        base += len(used)
        done += len(tris)
    return np.concatenate(out_p).astype(np.float32), np.concatenate(out_n).astype(np.float32), np.concatenate(out_uv).astype(np.float32), np.concatenate(out_f).astype(np.uint32), spans


class Glb:
    """A .glb being written: pictures, paints, shapes and the parts that hold them."""

    def __init__(self, generator):
        self.blob = bytearray()
        self.doc = {'asset': {'version': '2.0', 'generator': generator}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'materials': [], 'accessors': [], 'bufferViews': [], 'textures': [], 'images': [], 'samplers': []}

    def _put(self, data, target=None):
        while len(self.blob) % 4:
            self.blob.append(0)
        self.doc['bufferViews'].append({'buffer': 0, 'byteOffset': len(self.blob), 'byteLength': len(data), **({'target': target} if target else {})})
        self.blob.extend(data)
        return len(self.doc['bufferViews']) - 1

    def array(self, values, kind, corners=True):
        values = np.ascontiguousarray(values)
        entry = {'bufferView': self._put(values.tobytes(), 34962 if corners else 34963), 'componentType': 5125 if values.dtype == np.uint32 else 5126, 'count': int(values.shape[0]), 'type': kind}
        if kind == 'VEC3' and corners:
            entry['min'] = values.min(axis=0).tolist()
            entry['max'] = values.max(axis=0).tolist()
        self.doc['accessors'].append(entry)
        return len(self.doc['accessors']) - 1

    def picture(self, image, kind='JPEG', repeat=False, name=''):
        """A picture as paint; returns the texture's number."""
        out = BytesIO()
        image.save(out, kind, **({'quality': 90} if kind == 'JPEG' else {}))
        self.doc['images'].append({'bufferView': self._put(out.getvalue()), 'mimeType': f'image/{kind.lower()}', 'name': name})
        wrap = 10497 if repeat else 33071
        self.doc['samplers'].append({'magFilter': 9729, 'minFilter': 9987, 'wrapS': wrap, 'wrapT': wrap})
        self.doc['textures'].append({'source': len(self.doc['images']) - 1, 'sampler': len(self.doc['samplers']) - 1})
        return len(self.doc['textures']) - 1

    def paint(self, name, texture=None, colour=None):
        """A paint: a picture, or one flat colour (0 to 255 as seen), or both. Returns its number."""
        look = {'metallicFactor': 0, 'roughnessFactor': 1}
        if texture is not None:
            look['baseColorTexture'] = {'index': texture}
        if colour is not None:
            look['baseColorFactor'] = [(c / 255) ** 2.2 for c in colour] + [1]
        self.doc['materials'].append({'name': name, 'pbrMetallicRoughness': look})
        return len(self.doc['materials']) - 1

    def shape(self, name, parts):
        """A shape of several parts, each (attributes, triangles, paint). Attributes may be shared between parts."""
        self.doc['meshes'].append({'name': name, 'primitives': [{'attributes': a, 'indices': i, 'material': m} for a, i, m in parts]})
        return len(self.doc['meshes']) - 1

    def corners(self, points, normals, places=None, colours=None):
        attributes = {'POSITION': self.array(points.astype(np.float32), 'VEC3'), 'NORMAL': self.array(normals.astype(np.float32), 'VEC3')}
        if places is not None:
            attributes['TEXCOORD_0'] = self.array(places.astype(np.float32), 'VEC2')
        if colours is not None:
            attributes['COLOR_0'] = self.array(colours.astype(np.float32), 'VEC3')
        return attributes

    def triangles(self, faces):
        return self.array(np.asarray(faces, np.uint32).reshape(-1), 'SCALAR', corners=False)

    def part(self, name, shape=None, at=None):
        node = {'name': name}
        if shape is not None:
            node['mesh'] = shape
        if at is not None:
            node['translation'] = [float(v) for v in at]
        self.doc['nodes'].append(node)
        self.doc['scenes'][0]['nodes'].append(len(self.doc['nodes']) - 1)

    def write(self, path, extras=None):
        doc = {k: v for k, v in self.doc.items() if v != []}
        if extras:
            doc['extras'] = extras
        while len(self.blob) % 4:
            self.blob.append(0)
        doc['buffers'] = [{'byteLength': len(self.blob)}]
        text = json.dumps(doc, separators=(',', ':')).encode()
        text += b' ' * (-len(text) % 4)
        path.parent.mkdir(parents=True, exist_ok=True)
        with open(path, 'wb') as out:
            out.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(text) + 8 + len(self.blob)))
            out.write(struct.pack('<I4s', len(text), b'JSON'))
            out.write(text)
            out.write(struct.pack('<I4s', len(self.blob), b'BIN\x00'))
            out.write(self.blob)
