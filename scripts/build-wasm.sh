#!/bin/sh
# Rebuilds src/protocol/wasm from crates/. The result is committed, so only
# whoever changes the Rust code needs the toolchain:
#   rustup target add wasm32-unknown-unknown
#   cargo install wasm-bindgen-cli --version 0.2.130 --locked
set -e
cd "$(dirname "$0")/.."
cargo test --manifest-path crates/Cargo.toml -q
cargo build --manifest-path crates/Cargo.toml -q --release \
  --target wasm32-unknown-unknown -p qshare-wasm
wasm-bindgen --target web --out-dir src/protocol/wasm \
  crates/target/wasm32-unknown-unknown/release/qshare_wasm.wasm
