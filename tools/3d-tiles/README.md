# Tile scripts for the 3D map

These make the files in `jaipur-3d-map/tiles/` and `jaipur-3d-map/vendor/`. They run by hand on a laptop.
The site itself has no build step, and this folder is not deployed (see `.assetsignore`).

Work in a folder outside the repo, as the raw data is about 25 MB.

```bash
export DATA=~/jaipur-3d-data
./fetch.sh                                # building outlines, streets, height raster
"$DATA/venv/bin/python" bake.py "$DATA" ../../jaipur-3d-map/tiles
./vendor-three.sh ../../jaipur-3d-map/vendor
```

## Data

- Outlines and streets: Overture Maps, release 2026-12-16.0 (OpenStreetMap, Google Open Buildings, Microsoft).
  Overture deletes old releases after about 60 days, so keep the raw files.
- Heights: Google Open Buildings 2.5D Temporal, 2023. Estimates, not a survey.
- The height rasters overlap and are zero outside their own area. Merge them with max, never overwrite.

## Tile format (version 1)

One gzipped little-endian file per 512 m square, named `x_y.bin.gz`. Units are 0.2 m, measured from the tile's
south-west corner. The map origin is 75.805 E, 26.905 N in UTM zone 43N, x east and y north.

```
u16 buildings, u16 streets, u16 buildings over 200 m2, u16 over 80 m2, u16 over 35 m2
building (largest first): u8 rings (bit 7: triangles follow), u8 height, u8 colour,
                          per ring: u8 points, then i16 dx, i16 dy per point
                          if bit 7: u8 triangles, then 3 x u8 point numbers each
street:                   u8 width in 0.5 m, u8 points, then i16 dx, i16 dy per point
```

Outer rings run anticlockwise and courtyards clockwise. Without bit 7 the roof is a fan from the first point.

## Open it

```bash
python3 tools/3d-tiles/serve.py
```

Then http://localhost:8377/jaipur-3d-map/. Add `?start` to skip the intro, `?time=night` or `?view=city` to pick a view,
and `?debug` for `window.jaipur` in the console.

## Test on a phone over Wi-Fi

```bash
/usr/bin/python3 tools/3d-tiles/serve.py --wifi
```

Use `/usr/bin/python3`: the macOS firewall may block another Python, or ask first. This serves a temporary copy of the files
the site would publish, to anyone on the same Wi-Fi, until you press Ctrl+C.

1. On the phone, turn battery saver off and set the screen to stay on for at least 1 minute.
2. Open the address the command prints, in Chrome, and tap Start.
3. Tap "Run test (40 s)" and leave the phone alone until the result card shows. Take a screenshot.
4. Move around by hand for about 5 minutes, run the test again and take a second screenshot. That shows if heat slows it down.

Wi-Fi is faster than 4G, so the first view time on the card is not a 4G time. Freeze times need Chrome or another
Chromium browser. Plain http over Wi-Fi is not a secure context, so the page must not depend on anything that needs https.
