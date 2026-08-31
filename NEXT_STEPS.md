# EndowStellar — Next Steps for Implementation Agent

*Based on: current implementation status doc, dated 2026-08-31*

This supersedes the "What Needs Work" priority list in the status doc. Some items there were
mis-prioritized or grouped wrong; this doc corrects that and adds gaps that were missing entirely.

---

## Build order

Work top to bottom. Don't start route splitting or polish items until everything above them is done.

### 1. Contract authorization check (blocker — do this first)
Before any real funds touch `daf_fund`, confirm `recommend_grant` enforces `require_auth()` against
the fund's registered donor address. If it doesn't, anyone holding the fund's contract address can
issue grants. This is a security review of existing Rust/Soroban code, not new code — do it before
anything else in this list.

### 2. Wallet connect (real, not mock)
Replace the mock wallet button with real integration (Freighter or a wallet-kit abstraction if
multi-wallet support is wanted later). Store connected address in state, gate fund-owner actions on
address match.

### 3. Contract interaction + deposit logic, combined with error/loading states
Do these as one unit, not three separate tickets — the status doc lists them separately with
loading/error as "medium priority," which is wrong. The moment a real RPC call exists, you need
loading and error states or the UI hangs/lies to the user.
- Wire `recommend_grant` and deposit calls to Soroban RPC
- Add pending/error/success states to both modals (Create DAF, Recommend Grant)
- Add input validation before submission: grant amount bounds, memo length/sanitization — currently
  unvalidated fields going straight into a contract call

### 4. Balance & history sync mechanism
`funds` is currently local `useState` with no reconciliation after a transaction confirms. Once
contract calls are real, decide now: polling vs. event subscription on the fund contract, and pick
SWR or React Query rather than continuing on raw `useState`. This changes the shape of `page.tsx`
state — better to settle it before more pages get built on top of it.

### 5. Nonprofit verification — replace the mock flag
`verified501c3: boolean` on `Nonprofit` is currently hardcoded on mock data. The product's actual
claim is tax-deductible giving to verified 501(c)(3)s — that needs a real source of truth (IRS
Business Master File lookup or EIN validation service), not a static bool. This is core to what makes
it a DAF rather than a generic payments app.

### 6. Multi-sig advisory management
Listed in the original feature set (family foundations, corporate philanthropy) but has zero
implementation surface right now. Not optional polish — it's the reason a family foundation would
pick this over a single-key wallet. Needs contract-level design (who can co-sign a grant
recommendation) before any UI work.

### 7. DAF migration from legacy providers (Fidelity, Schwab)
Also in the original feature set, also unbuilt. Lower urgency than #6 but should be scoped — likely
starts as a manual/CSV intake flow rather than an API integration, given legacy DAF providers don't
expose that.

---

## Correctly deprioritized — leave alone for now

- **Route structure** (`/funds`, `/grants`, `/settings`) — split when the single page actually gets
  crowded, not ahead of need.
- **Light mode** — no dependency on anything above.
- **i18n** — no dependency on anything above.
- **Accessibility audit** — do a real pass once the modals/forms above stop changing shape, otherwise
  you'll redo it.

---

## Explicitly not a gap (remove from any TODO that lists these as missing)

- Design tokens, component library (`Button`, `Card`, `Status`, `LedgerRow`, `Modal`, `Constellation`)
  — done, matches the design system spec.
- Mock nonprofit data structure — fine as a placeholder shape, only the verification flag needs
  replacing (see #5), not the interface itself.

