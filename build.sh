#!/bin/sh
set -eu
cd -- "$(dirname -- "$0")"
if [ -z "${BLOOD_WASM_LD:-}" ] && ! command -v wasm-ld >/dev/null && command -v rustc >/dev/null; then
    linker="$(rustc --print sysroot)/lib/rustlib/$(rustc -vV | sed -n 's/^host: //p')/bin/gcc-ld/wasm-ld"
    if [ -x "$linker" ]; then export BLOOD_WASM_LD="$linker"; fi
fi
mkdir -p build
blood check --frozen
blood test --frozen
blood lint --frozen
blood build fontur --frozen --target wasm32-unknown-unknown --emit cdylib -o build/fontur.wasm
node bundle.cjs
