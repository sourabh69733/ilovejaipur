#!/bin/sh
# Downloads the raw data into $DATA. Needs uv (https://docs.astral.sh/uv/).
set -eu
: "${DATA:?Set DATA to a folder outside the repo}"
HERE=$(cd "$(dirname "$0")" && pwd)
BBOX=75.805,26.905,75.842,26.936
RELEASE=2026-12-16.0
mkdir -p "$DATA"
[ -d "$DATA/venv" ] || uv venv -q "$DATA/venv"
uv pip install -q --python "$DATA/venv/bin/python" overturemaps==2.2.0 mapbox_earcut==2.1.0 numpy pillow rasterio pyproj shapely==2.2.0
cd "$DATA"
venv/bin/overturemaps download --bbox=$BBOX -r $RELEASE -f geojson --type=building -o buildings.geojson
venv/bin/overturemaps download --bbox=$BBOX -r $RELEASE -f geojson --type=segment -o segments.geojson
curl -sSf -o height-manifest.json https://storage.googleapis.com/open-buildings-temporal-data/v1/manifests/39_EPSG_32643_2023_06_30.json
venv/bin/python "$HERE/heights.py" "$DATA"
