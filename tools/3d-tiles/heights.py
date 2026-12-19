"""Reads building heights for the map area from Google Open Buildings 2.5D Temporal into heights.npy (1 m grid)."""
import json, os, sys
import numpy as np
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_TIMEOUT='30')
import rasterio
from rasterio.windows import from_bounds
from pyproj import Transformer

data = sys.argv[1]
utm = Transformer.from_crs(4326, 32643, always_xy=True)
x0, y0 = utm.transform(75.805, 26.905)
x1, y1 = utm.transform(75.842, 26.936)
manifest = json.load(open(f'{data}/height-manifest.json'))
prefix = manifest['uriPrefix'].replace('gs://', '/vsicurl/https://storage.googleapis.com/')
w, h = int(x1 - x0), int(y1 - y0)
out = np.zeros((h, w), 'f4')
for s in manifest['tilesets'][0]['sources']:
    a, d = s['affineTransform'], s['dimensions']
    left, top = a['translateX'], a['translateY']
    right, bottom = left + d['width'] * a['scaleX'], top + d['height'] * a['scaleY']
    if left >= x1 or right <= x0 or bottom >= y1 or top <= y0:
        continue
    with rasterio.open(prefix + s['uris'][0]) as ds:
        l, b, r, t = max(left, x0), max(bottom, y0), min(right, x1), min(top, y1)
        band = ds.descriptions.index('building_height') + 1
        part = ds.read(band, window=from_bounds(l, b, r, t, ds.transform), out_shape=(int(t - b), int(r - l)))
    row, col = int(y1 - t), int(l - x0)
    part = np.nan_to_num(part[:h - row, :w - col])
    view = out[row:row + part.shape[0], col:col + part.shape[1]]
    np.maximum(view, part, out=view)  # rasters overlap and are zero outside their own area
np.save(f'{data}/heights.npy', out)
print('grid', out.shape, 'covered', round(float((out > 1).mean()), 2), 'max', float(out.max()))
