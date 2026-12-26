#!/bin/sh
# Bundles the page script. Needs esbuild and a copy of three.js (path in $1).
cd "$(dirname "$0")/.."
ESB=${2:-esbuild}
$ESB source/story.js --bundle --minify --format=esm --alias:three=$1/three.module.min.js --alias:three/addons/loaders/GLTFLoader.js=$1/addons/loaders/GLTFLoader.js --legal-comments=eof --outfile=story.js
