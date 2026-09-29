#!/usr/bin/env bash
# Deploy EndowStellar contracts to Mainnet.
#
# Usage:
#   ./scripts/deploy_mainnet.sh <source_identity>
#
# A funded mainnet source identity is required.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SOURCE="${1:-}"

if [[ -z "$SOURCE" ]]; then
  echo "Error: mainnet requires a funded source identity."
  echo "Usage: $0 <source_identity>"
  exit 1
fi

exec "$ROOT/scripts/deploy_contracts.sh" mainnet "$SOURCE"
