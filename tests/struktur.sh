#!/usr/bin/env bash
# Run from the repository root. Reserve 00 for the frozen reference.
set -eu
[[ ${1:-} =~ ^[0-9][0-9]$ ]] || { echo "Provide a two-digit trial number" >&2; exit 1; }
mkdir -p build/struktur09
d=build/struktur09/$1
mkdir "$d"
sha256sum tests/designs/{five,validation-07}.json > "$d/inputs.sha256"
cmp build/struktur09/00/inputs.sha256 "$d/inputs.sha256"
BLOOD_NO_VERDICT_CACHE=1 ./build.sh >"$d/build.log" 2>&1
./package-offline.sh
cp build/fontur.wasm Fontur.html docs/Fontur.zip "$d/"
suite(){
node tests/measure.cjs "$d/$1" --extended tests/designs/$2.json && node tests/latin.cjs "$d/$1" tests/designs/$2.json --packets
}
suite upright five >"$d/u.log" 2>&1 & a=$!
suite slanted validation-07 >"$d/s.log" 2>&1 & b=$!
failed=0
wait "$a" || failed=1
wait "$b" || failed=1
test "$failed" = 0
exec >"$d/check.log" 2>&1
set -x
node tests/sheets08.cjs "$d/slanted" "$d/upright"
node tests/families.cjs "$d"
python3 tests/spacing.py "$d"
python3 tests/spacing.py "$d" --families
python3 tests/check-latin.py "$d/slanted/latin" "$d/upright/latin"
python3 tests/check-slant.py "$d/slanted/latin" "$d/upright/latin"
python3 tests/check-pairs.py "$d/upright/latin" "$d/slanted/latin"
python3 tests/check-family.py "$d"
node tests/import.cjs "$d"
python3 tests/check-family.py "$d" --imports
python3 tests/spacing.py "$d" --families --imports
node tests/studio.cjs "$d"
node tests/audit-geometry.cjs "$d/upright" tests/designs/five.json
node tests/audit-geometry.cjs "$d/slanted" tests/designs/validation-07.json
if [[ $1 != 00 ]]; then
    python3 tests/compare-struktur.py build/struktur09/00 "$d"
fi
