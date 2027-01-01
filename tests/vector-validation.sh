#!/usr/bin/env bash
set -eu
d=$1/validation
python3 tests/sheet-sources.py "$d" --validation
manifest=tests/designs/vector-validation.json
node tests/measure.cjs "$d/raster" --extended "$manifest"
SHEET_DIR="$d/validation" SHEET_SUFFIX=-seed node tests/measure.cjs "$d/vector" --extended "$manifest"
