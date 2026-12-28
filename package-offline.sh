#!/bin/sh
# Package the standalone build and public fonts for GitHub's raw file endpoint.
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

set -- Fontur-Display.ttf Fontur-Ink.ttf Fontur-Relay.ttf Fontur-Slab.ttf
for font do
    cp "docs/$font" "build/offline/$font"
done
(
    cd build/offline
    export TZ=UTC
    chmod 644 "$@"
    touch -t 200001010000 "$@"
    zip -q -X -9 - "$@" > ../Fontur-Fonts.zip
)
mv build/Fontur-Fonts.zip docs/Fontur-Fonts.zip
