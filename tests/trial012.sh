#!/usr/bin/env bash
# Freeze the four five-design manifests once on the reference checkout.
set -euo pipefail
[[ ${1:-} =~ ^[0-9][0-9]$ ]]
root=build/012
d=$root/$1
mkdir -p "$root"
mkdir "$d"
sha256sum tests/designs/{five,validation-07,vector-validation,vector-012}.json > "$d/inputs"
cmp "$root/00/inputs" "$d/inputs"
python3 tests/sheet-sources.py "$root/fixtures" --twenty
BLOOD_NO_VERDICT_CACHE=1 ./build.sh >"$d/build.log" 2>&1
./package-offline.sh
cp build/fontur.wasm Fontur.html docs/Fontur.zip "$d/"
score(){
  local inputs=$root/fixtures/$1 manifest=tests/designs/$2.json
  SHEET_DIR="$inputs" SHEET_SUFFIX=-seed node tests/measure.cjs "$d/$1" --extended "$manifest" >"$d/$1.log" 2>&1 & c=$!
  VECTOR_SEEDS="$inputs" node tests/latin.cjs "$d/$1" "$manifest" --packets >"$d/$1-latin.log" 2>&1 & l=$!
  local error=0
  wait "$c" || error=1
  wait "$l" || error=1
  if [[ $error == 0 ]];then python3 tests/check-latin.py "$d/$1/latin" >"$d/$1-strict.log" 2>&1 || error=1;fi
  return "$error"
}
score upright five & a=$!
score slanted validation-07 & b=$!
score validation vector-validation & c=$!
score mixed vector-012 & e=$!
failed=0
for job in "$a" "$b" "$c" "$e";do wait "$job" || failed=1;done
if [[ $failed == 0 ]]; then python3 tests/report012.py "$1" | tee "$d/report.log";fi
if [[ $failed == 0 ]]; then python3 tests/originals012.py "$1";fi
exit "$failed"
