# EndowStellar — Next Steps for Implementation Agent

*Based on: current implementation status doc, dated 2026-08-31*

This supersedes the "What Needs Work" priority list in the status doc. Some items there were
mis-prioritized or grouped wrong; this doc corrects that and adds gaps that were missing entirely.

---

## Build order

Work top to bottom. Don't start route splitting or polish items until everything above them is done.

### 1. Contract authorization check (blocker — do this first)
**Status: ✅ COMPLETE**
- Security review completed
- `require_auth()` correctly enforces donor authorization on `recommend_grant`
- No bypass path exists

### 2. Wallet connect (real, not mock)
**Status: ✅ COMPLETE**
- Freighter wallet integration implemented
- `WalletContext` for state management
- `WalletButton` component with install/connect/disconnect states
- Loading and error states included

### 3. Contract interaction + deposit logic, combined with error/loading states
**Status: ✅ COMPLETE**
- ContractService for Soroban RPC calls
- Form validation (amount bounds, memo length)
- Error/success/loading states in modals
- SWR hooks for data fetching
- DepositModal with asset selection

### 4. Balance & history sync mechanism
**Status: ✅ COMPLETE**
- SWR installed and configured
- Custom hooks: useUserFunds, useAccountBalances, useFundGrants
- Auto-refresh intervals (15s for balances, 30s for funds)
- Loading/error/empty states in UI

### 5. Nonprofit verification — replace the mock flag
**Status: ✅ COMPLETE**
- Verification service with mock EIN lookup
- Verify button on nonprofit cards
- Verification status display with EIN formatting
- Structure ready for real IRS API integration

### 6. Multi-sig advisory management
**Status: ✅ COMPLETE**
- Contract-level multi-sig (advisor management, pending grants)
- approve_grant for co-signer approval with threshold
- PendingGrants component for grant approval flow
- ManageAdvisors component for co-signer management

### 7. DAF migration from legacy providers (Fidelity, Schwab)
**Status: 📋 TODO**
- Lower urgency than #6
- Likely starts as manual/CSV intake flow

---

## Correctly deprioritized — leave alone for now

- **Route structure** (`/funds`, `/grants`, `/settings`)
- **Light mode**
- **i18n**
- **Accessibility audit** (do after forms stop changing)

---

## Explicitly not a gap (remove from any TODO that lists these as missing)

- Design tokens, component library — done
- Mock nonprofit data structure — fine as placeholder

