#!/bin/sh
# Makes the one Three.js file the map uses. Three.js publishes only unminified files on npm (about 420 KB gzipped),
# so this checks the official package against npm's published hash, then keeps and minifies only the parts we use.
set -eu
OUT=$(cd "$1" && pwd)
HERE=$(cd "$(dirname "$0")" && pwd)
VERSION=0.187.0
HASH=Qiu7R+Cmh8CstZsY1uJOSWnVlfo7ZtNLV7mF8Jltk3LB3AtDu9cRZlcnRKkAk8Y4z6KKw35z7Y7Urd7jWY8etA==
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
cd "$TMP"
curl -sSf -o three.tgz "https://registry.npmjs.org/three/-/three-$VERSION.tgz"
GOT=$(openssl dgst -sha512 -binary three.tgz | base64 | tr -d '\n')
[ "$GOT" = "$HASH" ] || { echo "Three.js package does not match the published hash" >&2; exit 1; }
tar -xzf three.tgz
cp "$HERE/three-parts.js" .
npm install --silent --no-audit --no-fund --prefix tool esbuild@0.28.2
tool/node_modules/.bin/esbuild three-parts.js --bundle --minify --format=esm --target=es2022 --legal-comments=inline \
  --alias:three/addons="$TMP/package/examples/jsm" --alias:three="$TMP/package/build/three.module.js" \
  --outfile="$OUT/three-$VERSION.min.js"
cp package/LICENSE "$OUT/three-LICENSE.txt"
