#!/usr/bin/env bash

# EndowStellar Soroban Contract Deployment Script
set -euo pipefail

NETWORK="${1:-testnet}"
SOURCE="${2:-alice}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "🌌 Building Soroban Smart Contracts for EndowStellar..."

if ! command -v stellar >/dev/null 2>&1; then
  echo "Error: stellar CLI not found. Install stellar-cli v25.2.0+."
  exit 1
fi

echo "🔨 Building contracts..."
# SDK 28 requires wasm32v1-none; prefer `stellar contract build` when CLI is v25.2+
if stellar version 2>/dev/null | grep -qE 'stellar (2[5-9]|[3-9][0-9])'; then
  stellar contract build --manifest-path contracts/Cargo.toml
else
  echo "Note: stellar CLI < 25.2 detected; building with cargo (set SOROBAN_SDK_BUILD_SYSTEM_SUPPORTS_SPEC_SHAKING_V2)."
  SOROBAN_SDK_BUILD_SYSTEM_SUPPORTS_SPEC_SHAKING_V2=1 \
    cargo build --manifest-path contracts/Cargo.toml --target wasm32v1-none --release
fi

FACTORY_WASM="contracts/target/wasm32v1-none/release/daf_factory.wasm"
FUND_WASM="contracts/target/wasm32v1-none/release/daf_fund.wasm"

# Fallback path used by some stellar-cli versions
if [ ! -f "$FACTORY_WASM" ]; then
  FACTORY_WASM="target/wasm32v1-none/release/daf_factory.wasm"
  FUND_WASM="target/wasm32v1-none/release/daf_fund.wasm"
fi

if [ ! -f "$FACTORY_WASM" ] || [ ! -f "$FUND_WASM" ]; then
  echo "Error: WASM artifacts not found after build."
  echo "Looked for daf_factory.wasm and daf_fund.wasm under contracts/target or ./target"
  exit 1
fi

echo "📦 Uploading DAF Fund WASM (needed for factory create_fund)..."
FUND_WASM_HASH=$(stellar contract upload --wasm "$FUND_WASM" --source "$SOURCE" --network "$NETWORK")
echo "Fund WASM hash: $FUND_WASM_HASH"

echo "🚀 Deploying DAF Factory to Stellar ${NETWORK}..."
FACTORY_ID=$(stellar contract deploy --wasm "$FACTORY_WASM" --source "$SOURCE" --network "$NETWORK")
echo "Factory contract ID: $FACTORY_ID"

echo "⚙️  Initializing factory and setting fund WASM hash..."
stellar contract invoke \
  --id "$FACTORY_ID" \
  --source "$SOURCE" \
  --network "$NETWORK" \
  -- \
  initialize --admin "$(stellar keys address "$SOURCE")"

stellar contract invoke \
  --id "$FACTORY_ID" \
  --source "$SOURCE" \
  --network "$NETWORK" \
  -- \
  set_fund_wasm_hash --wasm_hash "$FUND_WASM_HASH"

echo ""
echo "✨ Deployment complete."
echo "Set this in apps/web/.env.local:"
echo "NEXT_PUBLIC_DAF_FACTORY_CONTRACT_ID=$FACTORY_ID"
