"""Builds WordWorld's own stand-in models: Cat.glb, Phone.glb and Door.glb.

Run from the project folder:  python tools/make_models.py [cat] [phone] [door]
Needs only numpy. Sizes below are in centimetres; GLB files store metres, which
Lens Studio turns back into centimetres on import. Every model stands on y = 0
and faces +Z.
"""
import json
import struct
import sys
from pathlib import Path

import numpy as np

OUT = Path(__file__).resolve().parent.parent / "Assets" / "Models"


class Model:
    """Triangles grouped by colour, written as one GLB mesh."""

    def __init__(self):
        self.parts = {}
        self.colors = {}

    def color(self, name, rgb):
        self.colors[name] = rgb

    def add(self, color, points, normals, triangles):
        self.parts.setdefault(color, []).append(
            (np.asarray(points, float), np.asarray(normals, float), np.asarray(triangles, int)))

    def flat(self, color, polygon):
        """One flat convex polygon, listed counter-clockwise seen from outside."""
        p = np.asarray(polygon, float)
        n = np.cross(p[1] - p[0], p[2] - p[0])
        n /= np.linalg.norm(n)
        self.add(color, p, np.tile(n, (len(p), 1)), [(0, i, i + 1) for i in range(1, len(p) - 1)])

    def box(self, color, low, high):
        (x0, y0, z0), (x1, y1, z1) = low, high
        self.flat(color, [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)])
        self.flat(color, [(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)])
        self.flat(color, [(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)])
        self.flat(color, [(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)])
        self.flat(color, [(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)])
        self.flat(color, [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)])

    def slab(self, color, center_x, center_z, width, length, radius, y0, y1, steps=5):
        """Flat rounded rectangle lying on its back, from height y0 to y1."""
        ring = []
        for sx, sz, start in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
            for a in np.radians(np.linspace(start, start + 90, steps)):
                ring.append((center_x + sx * (width / 2 - radius) + radius * np.cos(a),
                             center_z + sz * (length / 2 - radius) + radius * np.sin(a)))
        self.flat(color, [(x, y1, z) for x, z in reversed(ring)])
        for (xa, za), (xb, zb) in zip(ring, ring[1:] + ring[:1]):
            if abs(xa - xb) + abs(za - zb) > 1e-6:
                self.flat(color, [(xb, y0, zb), (xa, y0, za), (xa, y1, za), (xb, y1, zb)])

    def save(self, name):
        blob, views, accessors, primitives, materials = b"", [], [], [], []

        def store(array, component, kind, target, bounds=False):
            nonlocal blob
            views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": array.nbytes, "target": target})
            entry = {"bufferView": len(views) - 1, "componentType": component, "count": len(array), "type": kind}
            if bounds:
                entry["min"], entry["max"] = array.min(0).tolist(), array.max(0).tolist()
            accessors.append(entry)
            blob += array.tobytes()
            blob += b"\0" * (-len(blob) % 4)
            return len(accessors) - 1

        low, high = np.full(3, 1e9), np.full(3, -1e9)
        for color, pieces in self.parts.items():
            points, normals, triangles, offset = [], [], [], 0
            for p, n, t in pieces:
                points.append(p)
                normals.append(n)
                triangles.append(t + offset)
                offset += len(p)
            p = np.concatenate(points)
            low, high = np.minimum(low, p.min(0)), np.maximum(high, p.max(0))
            position = store((p / 100).astype("<f4"), 5126, "VEC3", 34962, True)
            normal = store(np.concatenate(normals).astype("<f4"), 5126, "VEC3", 34962)
            index = store(np.concatenate(triangles).reshape(-1).astype("<u4"), 5125, "SCALAR", 34963)
            primitives.append({"attributes": {"POSITION": position, "NORMAL": normal},
                               "indices": index, "material": len(materials)})
            materials.append({"name": f"{name} {color}", "pbrMetallicRoughness": {
                "baseColorFactor": [*self.colors[color], 1], "metallicFactor": 0, "roughnessFactor": 0.85}})
        document = json.dumps({
            "asset": {"version": "2.0", "generator": "WordWorld tools/make_models.py"},
            "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0, "name": name}],
            "meshes": [{"name": name, "primitives": primitives}], "materials": materials,
            "buffers": [{"byteLength": len(blob)}], "bufferViews": views, "accessors": accessors}).encode()
        document += b" " * (-len(document) % 4)
        OUT.mkdir(parents=True, exist_ok=True)
        with open(OUT / f"{name}.glb", "wb") as f:
            f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(document) + len(blob)))
            f.write(struct.pack("<II", len(document), 0x4E4F534A) + document)
            f.write(struct.pack("<II", len(blob), 0x004E4942) + blob)
        count = sum(len(t) for pieces in self.parts.values() for _, _, t in pieces)
        print(name, "size cm", (high - low).round(1).tolist(), "triangles", count)


# ---- Cat: smooth shapes blended together, then turned into triangles ----

def ellipsoid(p, center, radii):
    q = (p - np.array(center)) / np.array(radii)
    k = np.linalg.norm(q, axis=-1)
    return (k - 1) * min(radii)


def limb(p, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float)
    t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * (b - a), axis=-1) - (ra + (rb - ra) * t)


def blend(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


TAIL = [(2, 3.2, -10), (9, 2.6, -11), (14.5, 5, -8), (16, 10, -6), (14.2, 15, -6), (15, 19.5, -6), (18, 22, -6)]


def cat_shape(p):
    d = blend(ellipsoid(p, (0, 9.5, -4), (8.6, 9.5, 9)), ellipsoid(p, (0, 19, 0.5), (6.2, 8.5, 6)), 4)
    for s in (-1, 1):
        d = blend(d, ellipsoid(p, (s * 6.4, 6, -0.5), (4, 6, 7)), 1.5)
        d = blend(d, ellipsoid(p, (s * 7.2, 1.8, 6.5), (2.3, 1.8, 3.8)), 1)
        d = blend(d, limb(p, (s * 3, 17, 3.5), (s * 2.9, 2.2, 7.2), 2.5, 1.9), 1.2)
        d = blend(d, ellipsoid(p, (s * 2.9, 1.7, 8.6), (2.2, 1.7, 2.9)), 0.8)
    head = blend(ellipsoid(p, (0, 30, 3.5), (7.2, 6.1, 6)), ellipsoid(p, (0, 28, 5), (6.6, 4, 4.6)), 2)
    for s in (-1, 1):
        head = blend(head, ellipsoid(p, (s * 1.5, 27.8, 9.2), (1.9, 1.5, 1.6)), 0.8)
    d = blend(d, head, 2)
    for a, b in zip(TAIL, TAIL[1:]):
        d = blend(d, limb(p, a, b, 1.75, 1.75), 0.8)
    return d


def cat_color(p):
    x, y, z = p
    tail = np.hypot(x - 18, y - 22) < 4.2
    muzzle = np.hypot((x) / 3.6, (y - 27.3) / 2.5) < 1 and z > 7
    bib = z > 2 and 10 < y < 23.5 and abs(x) < 3.4 - 0.10 * abs(y - 18)
    if tail or muzzle or bib or (y < 3.6 and z > 4.5):
        return "cream"
    forehead = y > 32 and z > 0 and (abs(x) < 0.75 or 1.9 < abs(x) < 3.0)
    on_tail = x > 10.5 and y > 3 and int(y / 2.4) % 2 == 0
    sides = abs(x) > 4.5 and 5 < y < 22 and x < 10.5 and int((y + 0.35 * z) / 2.1) % 2 == 0
    return "stripe" if forehead or on_tail or sides else "orange"


def cat():
    m = Model()
    m.color("orange", (0.80, 0.36, 0.09))
    m.color("stripe", (0.42, 0.15, 0.03))
    m.color("cream", (0.80, 0.74, 0.64))
    m.color("pink", (0.80, 0.34, 0.34))
    m.color("eye", (0.30, 0.60, 0.15))
    m.color("dark", (0.06, 0.05, 0.05))
    m.color("white", (1, 1, 1))

    step = 1.0
    axes = [np.arange(a, b, step) for a, b in ((-13, 22), (-1.5, 39), (-16, 14))]
    grid = np.stack(np.meshgrid(*axes, indexing="ij"), -1)
    value = cat_shape(grid)
    inside = value < 0
    # One vertex per cell that the surface passes through, at the mean edge crossing.
    corners = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    shape = np.array(value.shape) - 1
    total, count = np.zeros((*shape, 3)), np.zeros(shape)
    cut = lambda a, c: a[c[0]:c[0] + shape[0], c[1]:c[1] + shape[1], c[2]:c[2] + shape[2]]
    for a in corners:
        for axis in range(3):
            if a[axis]:
                continue
            b = tuple(1 if i == axis else v for i, v in enumerate(a))
            va, vb = cut(value, a), cut(value, b)
            hit = (va < 0) != (vb < 0)
            t = np.where(hit, va / np.where(hit, va - vb, 1), 0)
            total += np.where(hit[..., None], cut(grid, a) + t[..., None] * (cut(grid, b) - cut(grid, a)), 0)
            count += hit
    number = np.full(shape, -1)
    number[count > 0] = np.arange((count > 0).sum())
    points = total[count > 0] / count[count > 0][:, None]
    points[:, 1] = np.maximum(points[:, 1], 0)
    triangles = []
    for axis in range(3):
        u, v = (axis + 1) % 3, (axis + 2) % 3
        lower = tuple(slice(0, -1) if i == axis else slice(None) for i in range(3))
        upper = tuple(slice(1, None) if i == axis else slice(None) for i in range(3))
        for cell in np.argwhere(inside[lower] != inside[upper]):
            du, dv = np.eye(3, dtype=int)[u], np.eye(3, dtype=int)[v]
            quad = [number[tuple(cell - o)] for o in (du + dv, dv, 0 * du, du)]
            if not inside[tuple(cell)]:
                quad.reverse()
            triangles += [(quad[0], quad[1], quad[2]), (quad[0], quad[2], quad[3])]
    triangles = np.array(triangles)
    e = 0.05
    normals = np.stack([cat_shape(points + e * np.eye(3)[i]) - cat_shape(points - e * np.eye(3)[i])
                        for i in range(3)], -1)
    normals /= np.linalg.norm(normals, axis=1, keepdims=True)
    colors = np.array([cat_color(c) for c in points[triangles].mean(1)])
    for color in sorted(set(colors)):  # sorted, so the file is the same every time
        used, index = np.unique(triangles[colors == color], return_inverse=True)
        m.add(color, points[used], normals[used], index.reshape(-1, 3))

    for s in (-1, 1):
        def solid(color, tip, base):
            middle = (np.sum(base, 0) + tip) / 4
            for tri in ((base[0], base[1], tip), (base[1], base[2], tip), (base[2], base[0], tip)):
                tri = [np.array(q, float) for q in tri]
                outward = np.cross(tri[1] - tri[0], tri[2] - tri[0]) @ (tri[0] - middle)
                m.flat(color, tri if outward > 0 else tri[::-1])
        solid("orange", np.array((s * 6.4, 41.5, 2.6)),
              np.array([(s * 1.4, 34.6, 5), (s * 7.2, 31.5, 4.2), (s * 4.6, 33, -0.5)], float))
        solid("pink", np.array((s * 6.0, 39.6, 3.9)),
              np.array([(s * 2.6, 34.9, 5.5), (s * 6.4, 33, 4.9), (s * 4.6, 34, 3.5)], float))

        def disc(color, x, y, rx, ry, lift):
            a = np.linspace(0, 2 * np.pi, 13)[:-1]
            ring = np.stack([x + rx * np.cos(a), y + ry * np.sin(a), np.full(12, 14.0)], -1)
            for _ in range(40):  # slide back until it touches the face
                ring[:, 2] -= np.maximum(cat_shape(ring), 0) * 0.8
            m.flat(color, ring + (0, 0, lift))
        disc("eye", s * 3.1, 30.6, 1.45, 1.35, 0.15)
        disc("dark", s * 3.0, 30.6, 0.5, 1.2, 0.3)
        for k, (dy, slope) in enumerate(((0.5, 0.12), (0, 0), (-0.5, -0.12))):
            a = np.array((s * 2.6, 27.6 + dy, 10.2))
            b = np.array((s * 9.5, 27.6 + dy + slope * 9, 9.4))
            up = np.array((0, 0.09, 0))
            face = [a - up, b - up, b + up, a + up]
            m.flat("white", face if s > 0 else face[::-1])
    m.flat("pink", [(0, 27.6, 11.3), (0.95, 28.9, 11.0), (-0.95, 28.9, 11.0)])
    m.save("Cat")


# ---- Phone: lies on its back, screen up, bottom edge towards +Z ----

def phone():
    m = Model()
    m.color("body", (0.50, 0.53, 0.58))
    m.color("screen", (0.05, 0.18, 0.45))
    m.color("white", (1, 1, 1))
    m.color("soft", (0.25, 0.48, 0.80))
    m.color("warm", (0.90, 0.60, 0.18))
    m.slab("body", 0, 0, 7.6, 15.4, 1.2, 0, 0.85)
    m.slab("screen", 0, 0, 6.9, 14.7, 0.9, 0.85, 0.88)
    top = 0.92
    segments = {"0": "abcdef", "1": "bc", "9": "abcdfg"}

    def digit(char, x, z):
        w, h, t = 0.75, 1.5, 0.2
        bars = {"a": (0, 0, w, t), "g": (0, h / 2 - t / 2, w, h / 2 + t / 2), "d": (0, h - t, w, h),
                "f": (0, 0, t, h / 2), "b": (w - t, 0, w, h / 2), "e": (0, h / 2, t, h), "c": (w - t, h / 2, w, h)}
        for name in segments[char]:
            x0, z0, x1, z1 = bars[name]
            m.box("white", (x + x0, 0.88, z + z0), (x + x1, top, z + z1))
    for char, x in (("1", -2.35), ("0", -1.3), ("0", 0.55), ("9", 1.6)):
        digit(char, x, -5.9)
    for z in (-5.5, -4.9):
        m.box("white", (-0.13, 0.88, z), (0.13, top, z + 0.25))
    tones = ["white", "soft", "warm", "white", "soft", "white", "white", "warm", "warm", "white", "soft", "white"]
    for i, tone in enumerate(tones):
        m.slab(tone, -2.4 + 1.6 * (i % 4), -2.3 + 1.9 * (i // 4), 1.15, 1.15, 0.3, 0.88, top, 3)
    m.slab("soft", 0, 5.6, 6.3, 1.9, 0.6, 0.88, 0.90, 4)
    for i in range(4):
        m.slab("white", -2.25 + 1.5 * i, 5.6, 1.15, 1.15, 0.3, 0.90, top + 0.02, 3)
    m.save("Phone")


# ---- Door: 86 x 203 cm with frame, four panels and a lever handle on the left ----

def door():
    m = Model()
    m.color("frame", (0.66, 0.64, 0.58))
    m.color("leaf", (0.46, 0.26, 0.12))
    m.color("panel", (0.58, 0.35, 0.18))
    m.color("groove", (0.22, 0.11, 0.05))
    m.color("metal", (0.92, 0.92, 0.95))
    m.box("frame", (-43, 0, 0), (-37, 203, 7))
    m.box("frame", (37, 0, 0), (43, 203, 7))
    m.box("frame", (-37, 197, 0), (37, 203, 7))
    m.box("leaf", (-36.7, 0.5, 0), (36.7, 196.7, 4))
    for x0, x1 in ((-27, -3), (3, 27)):
        for y0, y1 in ((18, 84), (112, 182)):
            m.box("groove", (x0, y0, 4), (x1, y1, 4.15))
            m.box("panel", (x0 + 2, y0 + 2, 4.15), (x1 - 2, y1 - 2, 5.2))
    m.box("metal", (-34.5, 88, 4), (-29.5, 110, 5))
    m.box("metal", (-33, 101, 5), (-31, 103, 9))
    m.box("metal", (-33, 100.8, 8), (-19, 103.2, 10))
    m.box("groove", (-32.6, 91.5, 5), (-31.4, 95, 5.15))
    m.save("Door")


if __name__ == "__main__":
    for build in (cat, phone, door):
        if not sys.argv[1:] or build.__name__ in sys.argv[1:]:
            build()
