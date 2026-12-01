"""Vectorizes NASA's Blue Marble Next Generation mosaic into a pure-vector SVG map.

The app's backdrop takes no bitmap, so the photo is posterized (a palette of a few
dozen colors), each color rank becomes a filled layer stacked from dark to light
(a pixel shows the color of its rank: layers nest, so contours stay smooth), and
the SVG blurs the result back toward a photograph. Equirectangular, 360 x 180
units, north up. Writes hooks/scene.ts and docs/map-preview.svg.

Imagery: NASA Earth Observatory, Blue Marble Next Generation (public domain).

Usage: python gen-photo.py <world.topo.bathy.*.jpg> [width] [colors] [tolerance]
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from skimage.measure import approximate_polygon, find_contours

LIMIT = 131072 - 400

src = sys.argv[1]
W = int(sys.argv[2]) if len(sys.argv) > 2 else 720
K = int(sys.argv[3]) if len(sys.argv) > 3 else 28
TOL = float(sys.argv[4]) if len(sys.argv) > 4 else 0.7
H = W // 2
unit = 360 / W

SMOOTH = int(sys.argv[5]) if len(sys.argv) > 5 else 5
LAND = sys.argv[6] if len(sys.argv) > 6 else None
OCEAN = (10, 30, 66)
# The map is stored at 15% of its brightness: alone on screen (the moment before the shader
# takes over, or under Reduce Motion) it reads as a faint silhouette on black, not a
# full-screen map. The shader brightens it back (earth-shader.ts, MAP_GAIN).
DIM = 0.15


def hexof(rgb):
    return '#%02x%02x%02x' % tuple(int(round(c * DIM)) for c in rgb)
ICE = (236, 240, 244)


def land_mask(path, w, h):
    """Natural Earth land (world-atlas TopoJSON) rasterized to w x h."""
    topo = json.loads(Path(path).read_text(encoding='utf-8'))
    (sx, sy), (tx, ty) = topo['transform']['scale'], topo['transform']['translate']
    arcs = []
    for arc in topo['arcs']:
        x = y = 0
        pts = []
        for dx, dy in arc:
            x += dx
            y += dy
            pts.append((x * sx + tx, y * sy + ty))
        arcs.append(pts)
    m = Image.new('L', (w, h), 0)
    draw = ImageDraw.Draw(m)
    for g in topo['objects']['land']['geometries']:
        polys = [g['arcs']] if g['type'] == 'Polygon' else g['arcs']
        for poly in polys:
            for k, ring_ids in enumerate(poly):
                ring = []
                for i in ring_ids:
                    a = arcs[~i][::-1] if i < 0 else arcs[i]
                    ring.extend(a[1:] if ring else a)
                # Unwrap across the antimeridian, then draw shifted copies.
                out, shift = [], 0
                for j, (lon, lat) in enumerate(ring):
                    if j:
                        if lon - ring[j - 1][0] > 180:
                            shift -= 360
                        if ring[j - 1][0] - lon > 180:
                            shift += 360
                    out.append((lon + shift, lat))
                for off in (-360, 0, 360):
                    xy = [((lon + off + 180) / 360 * w, (90 - lat) / 180 * h) for lon, lat in out]
                    draw.polygon(xy, fill=0 if k else 255)
    return np.array(m) > 127


img = Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS).filter(ImageFilter.MedianFilter(SMOOTH))
# The sea seen from orbit is near uniform: flatten it to one blue (the shader adds
# its own sheen), so the color budget goes to the land. Poles: plain ice.
a = np.array(img).astype(int)
if LAND:
    sea = ~land_mask(LAND, W, H)
    # The coastline is traced from a raster twice as fine as the colors.
    fine_land = land_mask(LAND, W * 2, H * 2)
else:
    sea = (a[..., 2] > a[..., 0] + 18) & (a[..., 2] >= a[..., 1] - 4)
a[sea] = OCEAN
lat = 90 - (np.arange(H) + 0.5) / H * 180
a[(lat < -72)[:, None] & ~sea] = ICE
a[(lat < -80)[:, None].repeat(W, 1)] = ICE
# Ice keeps a color of its own (the brightest rank), so pale sand never turns white.
mx, mn = a.max(axis=2), a.min(axis=2)
polar = (np.abs(lat) > 55)[:, None]
ice = ~sea & ((((mn > 175) & (mx - mn < 35)) & polar) | (mn > 225) | (a == np.array(ICE)).all(axis=2))
ice = np.array(Image.fromarray(ice.astype(np.uint8) * 255).filter(ImageFilter.MedianFilter(5))) > 127
ice &= ~sea
a[ice] = ICE
# Palette from the rest of the land; the sea is rank 0, the background fill.
landpx = a[~sea & ~ice].astype(np.uint8)[None, :, :]
lq = Image.fromarray(landpx).quantize(colors=K, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
img = Image.fromarray(a.astype(np.uint8))
idx = np.array(img.quantize(palette=lq, dither=Image.Dither.NONE))
lpal = np.array(lq.getpalette()[: K * 3]).reshape(K, 3)

# Rank land colors dark to light, after the sea.
lum = lpal @ np.array([0.2126, 0.7152, 0.0722])
lorder = np.argsort(lum)
lrank = np.empty(K, int)
lrank[lorder] = np.arange(K)
rk = np.where(sea, 0, np.where(ice, K + 1, lrank[idx] + 1))
pal = np.vstack([np.array(OCEAN), lpal[lorder], np.array(ICE)])
order = np.arange(K + 2)
K = K + 2


def fmt(n):
    s = f'{round(n, 1):.1f}'
    return s[:-2] if s.endswith('.0') else s


def path_of(poly, u=None):
    u = unit if u is None else u
    d = ''
    px = py = None
    for y, x in poly:
        X = round(x * u * 10)
        Y = round(y * u * 10)
        if px is None:
            d += f'M{fmt(X / 10)} {fmt(Y / 10)}'
        elif X != px or Y != py:
            dx, dy = fmt((X - px) / 10), fmt((Y - py) / 10)
            d += f'l{dx}{"" if dy.startswith("-") else " "}{dy}'
        else:
            continue
        px, py = X, Y
    return d + 'z'


def contours(mask, tol=None, u=None):
    """Filled-region outline of a boolean mask, as path data (even-odd)."""
    tol = TOL if tol is None else tol
    padded = np.pad(mask.astype(float), 1, mode='edge')
    d = ''
    for c in find_contours(padded, 0.5):
        c = c - 1
        if len(c) < 6:
            continue
        # Drop specks smaller than ~2 px.
        area = 0.5 * abs(np.dot(c[:, 0], np.roll(c[:, 1], 1)) - np.dot(c[:, 1], np.roll(c[:, 0], 1)))
        if area < 2.0:
            continue
        c[:, 0] = np.clip(c[:, 0], 0, mask.shape[0])
        c[:, 1] = np.clip(c[:, 1], 0, mask.shape[1])
        d += path_of(approximate_polygon(c, tolerance=tol), u)
    return d


# The sea stays transparent: the shader paints its own ocean and reads the land
# from the alpha. Land colors bleed a few pixels under the sea before being cut by
# the crisp coastline, so the blur never mixes land with sea (no dark rim).
from scipy.ndimage import distance_transform_edt

dist, (iy, ix) = distance_transform_edt(sea, return_indices=True)
bled = np.where(sea & (dist <= 6), rk[iy, ix], rk)
bled = np.where(sea & (dist > 6), 1, bled)

coast = contours(fine_land, 1.0, unit / 2)
layers = []
for r in range(2, K):
    col = hexof(pal[order[r]])
    layers.append(f'<path fill="{col}" fill-rule="evenodd" d="{contours(bled >= r)}"/>')

base = hexof(pal[order[1]])
svg = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 180" preserveAspectRatio="none">'
    '<defs><filter id="b" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="0.45"/></filter>'
    f'<filter id="s" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="0.12"/></filter>'
    f'<mask id="k"><path fill="#fff" fill-rule="evenodd" filter="url(#s)" d="{coast}"/></mask></defs>'
    f'<g mask="url(#k)"><rect width="360" height="180" fill="{base}"/><g filter="url(#b)">'
    + ''.join(layers)
    + '</g></g>'
    # Mode marks: two specks at the poles (unseen on the globe), black, white when the
    # app shows light. The shader reads them to know the app's mode (it has no other way).
    + '<style>.m{fill:#000}@media (prefers-color-scheme: light){.m{fill:#fff}}</style><rect class="m" width="2" height="1"/><rect class="m" y="179" width="2" height="1"/>'
    + '</svg>'
)
print(f'W={W} K={K} tol={TOL}: {len(svg)} characters (limit {LIMIT}); coast {len(coast)}; layers', [len(l) for l in layers])
if len(svg) > LIMIT:
    sys.exit(2)

here = Path(__file__).parent
(here / 'docs' / 'map-preview.svg').write_text(svg, encoding='utf-8')
(here / 'hooks' / 'scene.ts').write_text(
    '// Generated by gen-photo.py from NASA Blue Marble Next Generation (NASA Earth Observatory,\n'
    '// public domain), posterized and traced to vector. Do not edit.\n'
    f'export const EARTH_MAP = {json.dumps(svg)}\n',
    encoding='utf-8',
)
