#!/bin/sh
# Package the existing standalone build for GitHub's raw file endpoint.
set -eu
cd -- "$(dirname -- "$0")"
mkdir -p build/offline docs
cp Fontur.html build/offline/Fontur.html
(
    cd build/offline
    export TZ=UTC
    touch -t 200001010000 Fontur.html
    zip -q -X -9 - Fontur.html > ../Fontur.zip
)
mv build/Fontur.zip docs/Fontur.zip
