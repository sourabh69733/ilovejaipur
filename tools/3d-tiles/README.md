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

## Test on an Android phone over USB

1. On the phone: turn on Developer options and USB debugging, plug it in, accept the prompt.
2. On the laptop, with the server running: `adb devices` should list the phone, then `adb reverse tcp:8377 tcp:8377`.
3. In Chrome on the phone open `http://localhost:8377/jaipur-3d-map/?debug` and tap Start.
4. Note "first" in the readout, then tap "Run 30 s test" and leave the phone alone until it says "Test done".
5. Tap Copy, or read `window.testResult` through `chrome://inspect` on the laptop.
6. Run it again after 5 minutes of use, to see if heat slows it down. Then drag, pinch and turn by hand.

Targets: first view within 3 s, 95% of moving frames under 33 ms, no task over 50 ms, 0 idle frames.
Over USB the files arrive faster than on 4G, so add the download time for about 290 KB.
