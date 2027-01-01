#!/bin/sh
# Stage just the public site, without the design records in docs/.
set -eu
cd -- "$(dirname -- "$0")"
output=${1:-build/site/fontur}
mkdir -p "$output"
cp Fontur.html "$output/"
for file in index.html library.css library.js variable.html variable.css variable.js mark.svg Symmetry.svg fontur.png fontur.gif fontur-poster.png \
    Fontur-Ink.ttf Fontur-Display.ttf Fontur-Slab.ttf Fontur-Relay.ttf Fontur-Fonts.zip Fontur.zip; do
    cp "docs/$file" "$output/"
done

mkdir -p "$output/examples"
cp docs/examples/g-constant.svg docs/examples/g-taper.svg docs/examples/g-pressure.svg examples/reused-outlines.svg examples/pen.svg "$output/examples/"
for file in Fontur-Variable.ttf letters.png letters.svg Trace.fontur Hello.fontur; do
    cp "docs/examples/$file" "$output/examples/"
done
