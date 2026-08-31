# EndowStellar — Current Implementation Status

## Pages & Routes

| Route | File | Status | Description |
|-------|------|--------|-------------|
| `/` | `src/app/page.tsx` | ✅ Implemented | Main dashboard with all sections |

---

## Page Sections (on homepage)

### 1. Navigation Bar
- **Location:** `page.tsx:92-122`
- **Features:**
  - EndowStellar brand name (Fraunces serif)
  - Network status indicator (`<Status status="pending">Testnet</Status>`)
  - Wallet connect button (mock)

### 2. Hero Section
- **Location:** `page.tsx:124-166`
- **Features:**
  - H1 headline: "Give with permanence."
  - Subheadline explaining product
  - Constellation SVG motif (Donor→Fund→Grant→Nonprofit flow)
  - CTA buttons: "Start a DAF Fund" + "Explore Nonprofits"

### 3. Your DAFs Column
- **Location:** `page.tsx:177-264`
- **Features:**
  - Lists active donor-advised funds
  - Per-fund card with: name, advisor, status badge, balances (XLM/USDC)
  - Action buttons: "Deposit Assets" + "Recommend Grant"
  - Empty state when no funds exist

### 4. Impact Overview Column
- **Location:** `page.tsx:266-364`
- **Features:**
  - Stats: Total Granted (35,000 XLM), Charities Supported (12)
  - Recent Activity section with ledger-style rows
  - Sample transactions: deposits (green/verdigris), grants (brass/gold)

### 5. Verified Nonprofits Directory
- **Location:** `page.tsx:367-425`
- **Features:**
  - Grid of 3 nonprofit cards
  - Each card: verified badge, name, description, "Recommend Grant" button
  - Protocol-styled cards (verdigris border)

### 6. Create DAF Modal
- **Location:** `page.tsx:427-469`
- **Trigger:** "Start a DAF Fund" or "New Fund" button
- **Form fields:** Fund name (text input)
- **Actions:** Cancel, Deploy Soroban DAF

### 7. Recommend Grant Modal
- **Location:** `page.tsx:471-533`
- **Trigger:** "Recommend Grant" on nonprofit card
- **Form fields:** Amount (XLM), Purpose/Note
- **Actions:** Cancel, Submit Grant Recommendation

---

## Reusable Components

| Component | File | Props | Usage |
|-----------|------|-------|-------|
| `Button` | `ui/Button.tsx` | `variant` ("primary"\|"protocol"\|"secondary"), `children`, native button props | All CTAs |
| `Card` | `ui/Card.tsx` | `variant` ("default"\|"protocol"), `children`, native div props | Fund cards, nonprofit cards, stats |
| `Status` | `ui/Status.tsx` | `status` ("verified"\|"pending"\|"error"), `children` | Badges, labels |
| `LedgerRow` | `ui/LedgerRow.tsx` | `date`, `description`, `amount`, `type` ("in"\|"out") | Transaction history |
| `Modal` | `ui/Modal.tsx` | `isOpen`, `onClose`, `title`, `subtitle`, `children` | Create DAF, Recommend Grant |
| `Constellation` | `ui/Constellation.tsx` | `className` | Hero section motif |

---

## Data Layer (src/lib/stellar.ts)

### Interfaces
```typescript
interface DAFund {
  id: string;
  name: string;
  donor: string;
  balanceXLM: number;
  balanceUSDC: number;
  createdAt: string;
}

interface Nonprofit {
  id: string;
  name: string;
  category: string;
  stellarAddress: string;
  description: string;
  verified501c3: boolean;
}
```

### Mock Data
- `MOCK_NONPROFITS`: 3 sample nonprofits (Education, Environment, Humanitarian)

### Stellar SDK Setup
- `sorobanServer`: Soroban RPC client (testnet)
- `horizonServer`: Horizon API client (testnet)
- `STELLAR_NETWORK`: "testnet" (default)
- `DAF_FACTORY_CONTRACT_ID`: from env (empty)

---

## State Management

### Current Approach
- React `useState` hooks in `page.tsx`
- No global state (Context/Redux/Zustand)
- No data fetching (SWR/React Query)

### State Variables
| Variable | Type | Purpose |
|----------|------|---------|
| `walletConnected` | `boolean` | Wallet connection status |
| `walletAddress` | `string` | Connected wallet address |
| `funds` | `DAFund[]` | User DAF funds |
| `showCreateModal` | `boolean` | Create DAF modal visibility |
| `showGrantModal` | `boolean` | Grant modal visibility |
| `selectedNonprofit` | `Nonprofit \| null` | Selected grant recipient |
| `grantAmount` | `string` | Grant amount input |
| `grantMemo` | `string` | Grant purpose input |

---

## Design System (globals.css)

### Colors
- `--brass` / `--brass-hover` / `--brass-dim` — Human/donor actions
- `--verdigris` / `--verdigris-hover` / `--verdigris-dim` — Chain actions
- `--bg-main` / `--bg-surface` / `--bg-surface-raised` — Backgrounds
- `--text-main` / `--text-muted` / `--text-dim` — Text hierarchy

### Typography
- `--font-display: "Fraunces", serif` — Headings
- `--font-body: "Inter", sans-serif` — Body + data
- `font-variant-numeric: tabular-nums` — Numbers globally

### Component Classes
- `.card` / `.card--protocol` — Solid surface cards
- `.btn-primary` / `.btn-protocol` / `.btn-secondary` — Button variants
- `.status` / `.status--verified` / `.status--pending` — Status labels
- `.ledger-row` — Transaction rows
- `.modal-overlay` / `.modal` — Modal components
- `.input` — Form inputs

---

## What Needs Work

### High Priority
1. **Real wallet integration** — Currently mock only
2. **Contract interaction** — No on-chain calls yet
3. **Deposit functionality** — Button exists, no logic
4. **Route structure** — Single page, no `/funds`, `/grants`, `/settings`

### Medium Priority
5. **Data persistence** — No backend/DB
6. **Error handling** — No error states or boundaries
7. **Loading states** — No skeleton loaders
8. **Responsive design** — Limited mobile optimization

### Low Priority
9. **Light mode** — Dark only
10. **i18n** — English only
11. **Accessibility audit** — Missing ARIA in places

---

## Environment Variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `NEXT_PUBLIC_STELLAR_NETWORK` | "testnet" | Network selection |
| `NEXT_PUBLIC_STELLAR_RPC_URL` | testnet RPC | Soroban endpoint |
| `NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE` | Test SDF | Network passphrase |
| `NEXT_PUBLIC_DAF_FACTORY_CONTRACT_ID` | "" | Deployed factory contract |

---

## Smart Contracts (Rust/Soroban)

### daf_factory
- `initialize(admin: Address)` — Set admin
- `register_fund(donor, fund_address, fund_name)` — Register deployed DAF
- `get_all_funds()` → `Vec<(Address, Address, String)>` — List all funds

### daf_fund
- `init(donor, fund_name)` — Initialize fund
- `recommend_grant(token_address, recipient, amount, memo)` — Execute grant
- `get_donor()` → `Address` — Get advisor
- `get_name()` → `String` — Get fund name
- `get_grants()` → `Vec<GrantRecommendation>` — Grant history

---

*Generated: 2026-08-31*
*For: Agent handoff and analysis*

