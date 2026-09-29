#!/usr/bin/env bash
# Deploy EndowStellar contracts to Testnet.
#
# Usage:
#   ./scripts/deploy_testnet.sh [source_identity]
#
# Defaults source identity to "alice" if not provided.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
exec "$ROOT/scripts/deploy_contracts.sh" testnet "${1:-alice}"
