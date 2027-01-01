#!/usr/bin/env bash
# Score the lowercase from SVG donors with the normal Latin reference.
set -eu
score(){
  VECTOR_SEEDS=build/sheets/fixtures/$1 node tests/latin.cjs "$dest/$1" "tests/designs/$2.json"
}
dest=$1/vector/seed
score upright five >"$1/vector-latin-u.log" 2>&1 & a=$!
score slanted validation-07 >"$1/vector-latin-s.log" 2>&1 & b=$!
failed=0
for job in "$a" "$b"; do wait "$job" || failed=1; done
exit "$failed"
