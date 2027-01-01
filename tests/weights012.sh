#!/usr/bin/env bash
set -euo pipefail
d=build/012/$1
mkdir -p "$d/second"
for pair in validation:upright mixed:slanted;do
 mkdir -p "$d/second/${pair#*:}"
 cp "$d/${pair%:*}/"*.packet "$d/second/${pair#*:}/"
done
for group in "$d" "$d/second";do
 node tests/families.cjs "$group"
 python3 tests/check-family.py "$group"
done
