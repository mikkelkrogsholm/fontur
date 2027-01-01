#!/usr/bin/env bash
# Run after trial012.sh without changing the standalone build.
set -euo pipefail
d=build/012/$1
verify_build() {
  cmp Fontur.html "$d/Fontur.html"
  cmp build/fontur.wasm "$d/fontur.wasm"
  cmp docs/Fontur.zip "$d/Fontur.zip"
}
verify_build
bash tests/weights012.sh "$1" >"$d/weights.log" 2>&1 & weights=$!
bash tests/extremes012.sh "$1" >"$d/extremes.log" 2>&1 & extremes=$!
(
  node tests/latin-settings.cjs "$d/presets"
  python3 tests/check-latin.py "$d/presets"
) >"$d/presets.log" 2>&1 & presets=$!
(
  node tests/joins012.cjs "$1"
  node tests/migration012.cjs "$1"
  node tests/sheet-reuse.cjs
  node tests/sheet-diagnostics.cjs
  node tests/sheet-origins.cjs
  node tests/offline.cjs
  FONTUR_FULL_SHEET=build/012/00/upright/Heavy.svg node tests/sheet-browser.cjs "$d"
  node tests/project.cjs "$d/project" all
  node tests/browser.cjs
  node tests/outline.cjs "$d/outline"
  node tests/primary-outline.cjs "$d/primary"
  node tests/guide-browser.cjs "$d/guide-browser"
) >"$d/browser.log" 2>&1 & browser=$!
failed=0
for job in "$weights" "$extremes" "$presets" "$browser";do wait "$job" || failed=1;done
verify_build
exit "$failed"
