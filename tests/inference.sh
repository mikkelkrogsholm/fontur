#!/usr/bin/env bash
# Compare compact/Latin outputs of both KONTUR routes on all ten designs.
# Use an unused two-digit sheet trial ID. See docs/vector-inference/trials.md.
set -eu
[[ ${1:-} =~ ^[0-9][0-9]$ && $1 != 00 ]]
d=build/sheets/$1
mkdir "$d"
sha256sum tests/designs/{five,validation-07}.json > "$d/inputs.sha256"
cmp build/sheets/00/inputs.sha256 "$d/inputs.sha256"
python3 tests/sheet-sources.py build/sheets/fixtures
BLOOD_NO_VERDICT_CACHE=1 ./build.sh >"$d/build.log" 2>&1
./package-offline.sh
cp build/fontur.wasm Fontur.html docs/Fontur.zip "$d/"
score(){
  local group=$1 manifest=tests/designs/$2.json
  node tests/measure.cjs "$d/$group" --extended "$manifest" &&
  node tests/latin.cjs "$d/$group" "$manifest" --packets
}
seed(){
  SHEET_DIR=build/sheets/fixtures/$1 SHEET_SUFFIX=-seed node tests/measure.cjs "$d/vector/seed/$1" --extended "tests/designs/$2.json"
}
score upright five >"$d/u.log" 2>&1 & a=$!
score slanted validation-07 >"$d/s.log" 2>&1 & b=$!
seed upright five >"$d/vector-u.log" 2>&1 & c=$!
seed slanted validation-07 >"$d/vector-s.log" 2>&1 & e=$!
bash tests/vector-latin.sh "$d" & f=$!
node tests/sheet-proof.cjs "$d" >"$d/proof.log" 2>&1 & proof=$!
failed=0
wait "$proof" || failed=1
python3 tests/check-sheets.py "$d" >"$d/heights.log" 2>&1 || failed=1
python3 tests/check-latin.py "$d/vector/latin" >"$d/strict.log" 2>&1 & strict=$!
(node tests/families.cjs "$d/vector/seed" && python3 tests/check-family.py "$d/vector/seed") >"$d/weights.log" 2>&1 & weights=$!
for job in "$a" "$b" "$c" "$e" "$f" "$strict" "$weights"; do wait "$job" || failed=1; done
baseline=build/inference/00
if [[ $1 == 04 ]]; then baseline=$d; fi
python3 tests/check-inference.py "$baseline" "$d" >"$d/comparison.log" || failed=1
exit "$failed"
