# EndowStellar Project Progress & Next Steps

> _Last Updated: 2026-09-06 | Status: 25% Complete_

---

## 📊 current progress

| component | status | progress | effort |
|-----------|--------|----------|--------|
| ui/design | ✅ working | 90% | complete |
| smart contracts | ⚠️ written, not deployed | 70% | needs testing & deployment |
| blockchain integration | 🔴 simulated only | 5% | critical blocker |
| wallet connection | ✅ partial | 60% | signing not wired up |
| testing | 🔴 missing | 0% | required |
| deployment automation | 🔴 incomplete | 10% | needed for production |

**overall: 25% → 75% target (ready for beta)**

---

## 🔴 critical blockers (must fix first)

### 1. transaction submission layer missing
- **current:** frontend only simulates contract calls
- **needed:** actually sign transactions with wallet & submit to stellar network
- **impact:** nothing works on-chain; users see fake success
- **effort:** high (2-3 days)
- **files:** `apps/web/src/lib/contracts.ts`
- **priority:** 🔴 blocker

### 2. contracts not deployed to testnet
- **current:** factory contract id is empty (`NEXT_PUBLIC_DAF_FACTORY_CONTRACT_ID=""`)
- **needed:** deploy daf_factory contract, initialize, set env var
- **impact:** no way to register funds on-chain
- **effort:** low (2-3 hours)
- **files:** `scripts/deploy_contracts.sh`
- **priority:** 🔴 blocker

### 3. no daf fund deployment logic
- **current:** no code to deploy individual daf_fund contracts
- **needed:** build factory pattern to instantiate daf_fund for each donor
- **impact:** users can't create personal daf funds
- **effort:** medium (1-2 days)
- **files:** `apps/web/src/lib/contracts.ts`
- **priority:** 🔴 blocker

### 4. authorization bypass in contracts
- **current:** contracts use `env.invoker()` which returns dummy in simulation
- **needed:** use `require_auth()` with real wallet signatures
- **impact:** multi-sig won't work; authorization checks fail
- **effort:** medium (1 day)
- **files:** `contracts/daf_fund/src/lib.rs:203,234`
- **priority:** 🔴 blocker

---

## 📋 next steps to completion

### phase 1: blockchain integration (week 1-2)

#### step 1.1: implement transaction submission [2-3 days]
```
task: replace simulateCall with real transaction submission
file: apps/web/src/lib/contracts.ts

steps:
  1. build getTxnAccount() — get sender's current sequence number
  2. build buildAndSignTxn() — create txn, sign with wallet
  3. build submitAndPollTxn() — submit to stellar, wait for confirmation
  4. update all contract methods to use this flow
  5. test with real testnet account

acceptance:
  ✓ deposit transaction actually submitted to stellar
  ✓ tokens actually transferred to daf contract
  ✓ txhash returned matches chain explorer
```

#### step 1.2: deploy factory contract to testnet [3-4 hours]
```
task: get daf_factory running on stellar testnet
files: scripts/deploy_contracts.sh, .env.local

steps:
  1. build contracts: npm run contract:build
  2. check wasm output: contracts/target/wasm32-unknown-unknown/release/daf_factory.wasm
  3. deploy via soroban-cli: soroban contract deploy --wasm ... --source alice --network testnet
  4. save contract id: CB6E...
  5. set NEXT_PUBLIC_DAF_FACTORY_CONTRACT_ID=CB6E... in .env.local
  6. initialize factory: call initialize(admin) with your address

acceptance:
  ✓ factory contract id set in env
  ✓ initialization call succeeds
  ✓ can read contract state on testnet
```

#### step 1.3: implement daf fund deployment [1-2 days]
```
task: build logic to deploy daf_fund instances for each donor
file: apps/web/src/lib/contracts.ts

new method: createDAFFund(donorAddress, fundName)
  1. generate random keypair for new fund instance
  2. fund account with 5 XLM (for minimum balance)
  3. deploy daf_fund.wasm to that account
  4. call init(donor, fundName) to initialize
  5. register in factory via registerFund()
  6. return fund contract address

acceptance:
  ✓ "start a daf fund" button actually deploys contract
  ✓ new contract address created and funded
  ✓ fund registered in factory
  ✓ user can see their fund in the list
```

#### step 1.4: fix contract authorization [1 day]
```
task: switch contracts from env.invoker() to require_auth()
file: contracts/daf_fund/src/lib.rs

changes:
  - line 203: replace "let caller = env.invoker()" with "advisor.require_auth()"
  - line 234: replace "let caller = env.invoker()" with "caller.require_auth()"
  - add caller parameter to recommend_grant: pub fn recommend_grant(env: Env, caller: Address, ...)
  - frontend must pass actual signer address

acceptance:
  ✓ advisor authorization verified with real signature
  ✓ unprivileged calls rejected
  ✓ tests verify authorization
```

#### step 1.5: wire up core features [2-3 days]
```
tasks:
  1. deposit: DepositModal calls ContractService.deposit(fundAddress, tokenAddress, amount)
  2. recommend grant: grant modal calls ContractService.recommendGrant(...)
  3. approve grant: pending grants list calls ContractService.approveGrant(grantId)
  4. add advisor: manage advisors modal calls ContractService.addAdvisor(advisor)
  5. remove advisor: manage advisors modal calls ContractService.removeAdvisor(advisor)

files:
  - apps/web/src/components/layout/DepositModal.tsx
  - apps/web/src/components/layout/ManageAdvisors.tsx
  - apps/web/src/components/layout/PendingGrants.tsx
  - apps/web/src/app/page.tsx

acceptance:
  ✓ deposit: tokens appear in daf on stellar explorer
  ✓ grant: pending grant appears on-chain
  ✓ approve: grant executes when threshold reached
  ✓ advisor: advisor address added to fund
```

---

### phase 2: core features completion (week 3)

#### step 2.1: remove all mock data [1-2 days]
```
task: replace hardcoded mock with real contract state
files:
  - apps/web/src/app/page.tsx (lines 41-50)
  - apps/web/src/lib/hooks.ts (line 179: balanceXLM: 0)

changes:
  1. useUserFunds() now fetches real fund list from factory
  2. fund balances queried from token contracts
  3. deposits/grants fetched from fund storage
  4. advisors list from fund contract
  5. remove all localFunds, mockAdvisors, mock transaction data

acceptance:
  ✓ no hardcoded data
  ✓ all displayed data comes from chain
  ✓ balances are real
```

#### step 2.2: add balance validation to contracts [4-6 hours]
```
task: prevent grants if fund balance insufficient
file: contracts/daf_fund/src/lib.rs:262

change:
  before: client.transfer(&contract_address, &grant.recipient, &grant.amount);
  after:
    let balance = get_token_balance(&env, &contract_address, &grant.token_address);
    if balance < grant.amount {
      panic!("Insufficient fund balance");
    }
    client.transfer(...);

acceptance:
  ✓ grants fail gracefully if underfunded
  ✓ error message clear to user
  ✓ test case: attempt grant > balance
```

#### step 2.3: add recipient validation [2-3 hours]
```
task: validate recipient addresses before grant execution
file: contracts/daf_fund/src/lib.rs:202

add: validate_address(recipient) function
  - check starts with 'G'
  - check length = 56 chars
  - check valid base32

acceptance:
  ✓ invalid addresses rejected before transfer
  ✓ funds not sent to bad addresses
```

#### step 2.4: implement balance queries [4-6 hours]
```
task: query real token balances from token contracts
file: apps/web/src/lib/contracts.ts

new method: getTokenBalance(tokenAddress, accountAddress)
  - call token contract balance() function
  - return i128 result
  - cache in SWR hook

update hooks:
  - useUserFunds() now calculates real balances
  - display correct XLM/USDC amounts

acceptance:
  ✓ fund balances shown correctly
  ✓ matches chain explorer
  ✓ updates when deposits received
```

#### step 2.5: nonprofit verification integration [2-3 days]
```
task: connect verification service to real verification
file: apps/web/src/lib/verification.ts

current: mock 501c3 lookup
needed: integrate with real IRS API or ProPublica

options:
  1. IRS Business Master File API (requires API key)
  2. ProPublica Nonprofit Explorer
  3. Keep mock for beta, swap production later

acceptance:
  ✓ real verification for known nonprofits
  ✓ falls back to "not found" for unknown
  ✓ badge shows actual status
```

---

### phase 3: testing & security (week 4)

#### step 3.1: contract test suite [2-3 days]
```
task: write soroban rust tests for all contract functions
file: contracts/daf_fund/src/test.rs (create new file)

required tests:
  ✓ initialization only once
  ✓ advisor can recommend grant
  ✓ non-advisor cannot recommend
  ✓ grant execution at threshold
  ✓ double-approval blocked
  ✓ deposit records created
  ✓ insufficient balance rejected
  ✓ recipient validation
  ✓ add/remove advisors
  ✓ threshold modification

coverage target: >85%
```

#### step 3.2: frontend integration tests [1-2 days]
```
task: test frontend contract interactions
use: vitest or jest
files: test/ directory

test areas:
  ✓ wallet connection
  ✓ deposit flow end-to-end
  ✓ grant recommendation flow
  ✓ multi-sig approval
  ✓ error handling (network, auth, validation)
  ✓ form validation
  ✓ state management
```

#### step 3.3: security audit of contracts [1 day]
```
task: peer review of contract security
checklist:
  ✓ all auth checks use require_auth()
  ✓ no reentrancy paths
  ✓ no overflow/underflow
  ✓ all funds accounted for
  ✓ emergency stop available
  ✓ storage bounded
```

#### step 3.4: error handling & edge cases [1-2 days]
```
task: handle all failure scenarios gracefully
areas:
  ✓ network timeout → show error, allow retry
  ✓ insufficient balance → clear error message
  ✓ invalid address → field validation
  ✓ authorization failed → user feedback
  ✓ contract panic → catch, display reason
  ✓ wallet disconnected → remind to connect
  ✓ low fee → transaction fails gracefully
```

---

### phase 4: production readiness (week 5)

#### step 4.1: deployment automation [1-2 days]
```
task: automate contract deployment
needs:
  ✓ GitHub Actions CI/CD
  ✓ testnet deploy script
  ✓ mainnet deploy checklist
  ✓ verify contracts after deploy
  ✓ store contract addresses in config
```

#### step 4.2: monitoring & alerts [1 day]
```
task: production monitoring
needs:
  ✓ contract call error logging
  ✓ transaction failure alerts
  ✓ balance anomaly detection
  ✓ uptime monitoring
```

#### step 4.3: frontend deployment [1-2 days]
```
task: build & deploy next.js app
platforms:
  ✓ vercel (recommended)
  ✓ AWS amplify (alternative)
  ✓ self-hosted (if needed)
```

---

## ✅ acceptance criteria for "complete"

- [ ] users can create daf funds (contract deployed on-chain)
- [ ] users can deposit assets (tokens transferred from wallet to daf)
- [ ] users can recommend grants (pending grant created on-chain)
- [ ] co-signers can approve grants (multi-sig threshold enforced)
- [ ] fund balances show correctly (match chain explorer)
- [ ] all operations visible on stellar explorer
- [ ] no simulation mode (all real transactions)
- [ ] contracts pass security audit
- [ ] test coverage >80%
- [ ] error handling covers network failures
- [ ] deployment automated via ci/cd

---

## 📅 timeline estimate

| phase | duration | completion |
|-------|----------|-----------|
| phase 1 (blockchain) | 2 weeks | day 14 |
| phase 2 (core features) | 1 week | day 21 |
| phase 3 (testing/security) | 1 week | day 28 |
| phase 4 (production) | 1 week | day 35 |
| **total mvp ready** | **~5 weeks** | |

**if accelerated (full team):** 2-3 weeks to basic functionality

---

## 🎯 high-level diagram

```
week 1-2: BLOCKCHAIN WORKS
  transaction submission ✓
  contracts deployed ✓
  fund creation works ✓
  deposit works ✓
  → basic dapp functional

week 3: FEATURES COMPLETE
  remove all mock data ✓
  multi-sig approval ✓
  balance queries ✓
  nonprofit verification ✓
  → all intended features working

week 4: SOLID & TESTED
  contract tests ✓
  frontend tests ✓
  security review ✓
  error handling ✓
  → production-ready code

week 5: DEPLOYED
  ci/cd automation ✓
  monitoring setup ✓
  frontend live ✓
  → ready for users
```

---

## 📝 notes

- **dependencies:** phase 1 must complete before phases 2-4
- **parallelizable:** steps within each phase can run in parallel
- **testing:** should happen continuously, not just phase 3
- **code review:** essential before merging, especially contracts
- **mainnet prep:** start planning in week 3, execute week 5

---

## 🚨 what NOT to do yet

- ❌ light mode theme (save for phase 4)
- ❌ advanced features (time-locks, fees)
- ❌ daf migration (phase 4+)
- ❌ mobile app (phase 4+)
- ❌ analytics (phase 4+)
- ❌ multi-chain support (v2)

---

**next action:** start phase 1.1 (transaction submission layer)

