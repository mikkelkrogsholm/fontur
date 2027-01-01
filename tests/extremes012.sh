#!/usr/bin/env bash
set -euo pipefail
d=build/012/$1
node tests/inference-settings.cjs "$d" --twenty
python3 tests/check-latin.py "$d"/settings/{upright,slanted,validation,mixed}
