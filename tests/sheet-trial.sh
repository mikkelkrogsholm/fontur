#!/usr/bin/env bash
# Run after freezing the reference with TRIAL_ROOT=build/sheets bash tests/struktur.sh 00 on the reference.
set -eu
[[ ${1:-} =~ ^[0-9][0-9]$ && $1 != 00 ]]
d=build/sheets/$1
fixtures=build/sheets/fixtures
python3 tests/sheet-sources.py "$fixtures"
[[ ! -e "$d" ]]
TRIAL_ROOT=build/sheets bash tests/struktur.sh "$1" & raster=$!
for i in {1..120}; do
  if [[ -s "$d/Fontur.html" ]]; then break; fi
  kill -0 "$raster" || exit 1
  sleep 1
done
cmp Fontur.html "$d/Fontur.html"
suite(){
  local group=$1 manifest=$2 kind dir suffix error=0
  for kind in seed alphabet full; do
    dir=$fixtures/$group
    suffix=-$kind
    if [[ $kind == full ]]; then dir=build/sheets/00/$group; suffix=''; fi
    SHEET_DIR="$dir" SHEET_SUFFIX="$suffix" node tests/measure.cjs "$d/vector/$kind/$group" --extended "$manifest" || error=1
  done
  return "$error"
}
suite upright tests/designs/five.json >"$d/vector-u.log" 2>&1 & a=$!
suite slanted tests/designs/validation-07.json >"$d/vector-s.log" 2>&1 & b=$!
failed=0
for job in "$a" "$b"; do wait "$job" || failed=1; done
node tests/sheet-proof.cjs "$d" >"$d/proof.log" 2>&1 || failed=1
python3 tests/check-sheets.py "$d" >"$d/heights.log" 2>&1 || failed=1
python3 tests/check-latin.py "$d/vector/latin" >"$d/strict.log" 2>&1 || failed=1
node tests/sheet-browser.cjs "$d" >"$d/sheet-browser.log" 2>&1 || failed=1
weights(){
  local source=$1 dir
  dir="$d/vector/$source"
  (node tests/families.cjs "$dir" && python3 tests/check-family.py "$dir") >"$dir/weights.log" 2>&1
}
weights seed & c=$!
weights alphabet & e=$!
weights full & f=$!
for job in "$c" "$e" "$f" "$raster"; do wait "$job" || failed=1; done
exit "$failed"
