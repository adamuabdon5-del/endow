#!/usr/bin/env bash

# EndowStellar Soroban Contract Deployment Script
#
# Usage:
#   ./scripts/deploy_contracts.sh <network> <source_identity>
#
# Examples:
#   ./scripts/deploy_contracts.sh testnet alice
#   ./scripts/deploy_contracts.sh mainnet my_funded_identity
#
# After deploy it:
#   1. Builds the WASM files.
#   2. Uploads the DAF Fund WASM hash.
#   3. Deploys the DAF Factory.
#   4. Initializes the factory and stores the fund WASM hash.
#   5. Tries to discover the native XLM Stellar Asset Contract (SAC) ID.
#   6. Optionally prompts for the USDC SAC ID.
#   7. Writes everything to apps/web/src/lib/networks.json.
#
# You can also pre-set the USDC contract ID to skip the prompt:
#   USDC_CONTRACT_ID=G... ./scripts/deploy_contracts.sh testnet alice
set -euo pipefail

NETWORK="${1:-testnet}"
SOURCE="${2:-}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "🌌 EndowStellar contract deployment | network: ${NETWORK}"

if ! command -v stellar >/dev/null 2>&1; then
  echo ""
  echo "Error: stellar CLI not found."
  echo "Install it: https://github.com/stellar/stellar-cli"
  echo "  cargo install stellar-cli --features opt"
  exit 1
fi

if [[ -z "$SOURCE" ]]; then
  echo ""
  echo "Error: source identity is required."
  echo "Usage: $0 <network> <source_identity>"
  echo "  $0 testnet alice"
  echo "  $0 mainnet my_funded_identity"
  exit 1
fi

NETWORKS_JSON="apps/web/src/lib/networks.json"
DEPLOY_DIR="contracts/deployments"
mkdir -p "$DEPLOY_DIR"

echo ""
echo "🔨 Building contracts..."
if stellar version 2>/dev/null | grep -qE 'stellar (2[5-9]|[3-9][0-9])'; then
  stellar contract build --manifest-path contracts/Cargo.toml
else
  echo "Note: stellar CLI < 25.2 detected; building with cargo."
  SOROBAN_SDK_BUILD_SYSTEM_SUPPORTS_SPEC_SHAKING_V2=1 \
    cargo build --manifest-path contracts/Cargo.toml --target wasm32v1-none --release
fi

FACTORY_WASM="contracts/target/wasm32v1-none/release/daf_factory.wasm"
FUND_WASM="contracts/target/wasm32v1-none/release/daf_fund.wasm"

if [ ! -f "$FACTORY_WASM" ] || [ ! -f "$FUND_WASM" ]; then
  # Fallback path used by some stellar-cli versions
  FACTORY_WASM="target/wasm32v1-none/release/daf_factory.wasm"
  FUND_WASM="target/wasm32v1-none/release/daf_fund.wasm"
fi

if [ ! -f "$FACTORY_WASM" ] || [ ! -f "$FUND_WASM" ]; then
  echo "Error: WASM artifacts not found. Looked under contracts/target and ./target"
  exit 1
fi

echo ""
echo "📦 Uploading DAF Fund WASM..."
FUND_WASM_HASH=$(stellar contract upload --wasm "$FUND_WASM" --source "$SOURCE" --network "$NETWORK")
echo "Fund WASM hash: $FUND_WASM_HASH"

echo ""
echo "🚀 Deploying DAF Factory to ${NETWORK}..."
FACTORY_ID=$(stellar contract deploy --wasm "$FACTORY_WASM" --source "$SOURCE" --network "$NETWORK")
echo "Factory contract ID: $FACTORY_ID"

echo ""
echo "⚙️ Initializing factory..."
ADMIN_ADDRESS="$(stellar keys address "$SOURCE")"
stellar contract invoke \
  --id "$FACTORY_ID" \
  --source "$SOURCE" \
  --network "$NETWORK" \
  -- \
  initialize --admin "$ADMIN_ADDRESS"

echo ""
echo "⚙️ Registering fund WASM hash..."
stellar contract invoke \
  --id "$FACTORY_ID" \
  --source "$SOURCE" \
  --network "$NETWORK" \
  -- \
  set_fund_wasm_hash --wasm_hash "$FUND_WASM_HASH"

# ─────────────────────────────────────────────────────────────────────────────
# Discover / prompt for token contract IDs
# ─────────────────────────────────────────────────────────────────────────────

NATIVE_SAC=""
if command -v stellar >/dev/null 2>&1; then
  echo ""
  echo "🔍 Looking up native XLM SAC contract ID..."
  NATIVE_SAC=$(stellar contract id asset --asset native --source "$SOURCE" --network "$NETWORK" 2>/dev/null || echo "")
  if [[ -n "$NATIVE_SAC" ]]; then
    echo "Native XLM SAC: $NATIVE_SAC"
  else
    echo "Could not auto-detect native XLM SAC; leaving blank in networks.json."
  fi
fi

USDC_SAC="${USDC_CONTRACT_ID:-}"
if [[ -z "$USDC_SAC" ]]; then
  echo ""
  echo "💲 USDC SAC contract ID"
  echo "   Leave blank to skip (you can edit networks.json later)."
  read -rp "   Enter USDC contract ID (C...): " USDC_SAC || true
fi

DEPLOYED_AT="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

echo ""
echo " Writing deployment record..."
cat > "$DEPLOY_DIR/$NETWORK.json" <<EOF
{
  "network": "$NETWORK",
  "factory": "$FACTORY_ID",
  "fundWasmHash": "$FUND_WASM_HASH",
  "admin": "$ADMIN_ADDRESS",
  "nativeToken": "$NATIVE_SAC",
  "usdcToken": "$USDC_SAC",
  "deployedAt": "$DEPLOYED_AT"
}
EOF
echo "Wrote $DEPLOY_DIR/$NETWORK.json"

echo ""
echo "📝 Updating $NETWORKS_JSON ..."
if command -v python3 >/dev/null 2>&1; then
  FACTORY_ID="$FACTORY_ID" NATIVE_SAC="$NATIVE_SAC" USDC_SAC="$USDC_SAC" \
  NETWORK="$NETWORK" NETWORKS_JSON="$NETWORKS_JSON" python3 - <<'PYEOF'
import json, os, sys

path = os.environ["NETWORKS_JSON"]
network = os.environ["NETWORK"]
factory = os.environ["FACTORY_ID"]
native = os.environ["NATIVE_SAC"]
usdc = os.environ["USDC_SAC"]

with open(path) as f:
    data = json.load(f)

if network not in data.get("networks", {}):
    print(f"Error: network '{network}' not found in {path}", file=sys.stderr)
    sys.exit(1)

data["networks"][network]["contracts"]["factory"] = factory
if native:
    data["networks"][network]["contracts"]["nativeToken"] = native
if usdc:
    data["networks"][network]["contracts"]["usdcToken"] = usdc
data["activeNetwork"] = network

with open(path, "w") as f:
    json.dump(data, f, indent=2)
    f.write("\n")

print(f"Updated {path}")
PYEOF
else
  echo "Warning: python3 not found — could not update $NETWORKS_JSON automatically."
  echo "Set the following values manually in $NETWORKS_JSON:"
  echo "  networks.$NETWORK.contracts.factory = $FACTORY_ID"
  if [[ -n "$NATIVE_SAC" ]]; then
    echo "  networks.$NETWORK.contracts.nativeToken = $NATIVE_SAC"
  fi
  if [[ -n "$USDC_SAC" ]]; then
    echo "  networks.$NETWORK.contracts.usdcToken = $USDC_SAC"
  fi
fi

echo ""
echo "✨ Deployment complete."
echo "   Factory: $FACTORY_ID"
if [[ -n "$NATIVE_SAC" ]]; then
  echo "   Native : $NATIVE_SAC"
fi
if [[ -n "$USDC_SAC" ]]; then
  echo "   USDC   : $USDC_SAC"
fi
echo ""
echo "Next steps:"
echo "  1. Verify the values in $NETWORKS_JSON are correct."
echo "  2. Commit the updated $NETWORKS_JSON."
echo "  3. Re-run the web app: npm run dev"
