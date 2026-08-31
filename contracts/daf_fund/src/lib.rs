#![no_std]
use soroban_sdk::{
    contract, contractimpl, contracttype, symbol_short, token, Address, Env, String, Symbol, Vec,
};

#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub struct GrantRecommendation {
    pub id: u64,
    pub recipient: Address,
    pub amount: i128,
    pub memo: String,
    pub token_address: Address,
    pub executed: bool,
    pub approvals: u32,
    pub created_at: u64,
}

#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub struct PendingGrant {
    pub id: u64,
    pub recipient: Address,
    pub amount: i128,
    pub memo: String,
    pub token_address: Address,
    pub approvals: u32,
    pub created_at: u64,
}

#[contracttype]
#[derive(Clone, Debug, PartialEq)]
pub struct DepositRecord {
    pub id: u64,
    pub from: Address,
    pub token_address: Address,
    pub amount: i128,
    pub timestamp: u64,
}

const DONOR: Symbol = symbol_short!("DONOR");
const NAME: Symbol = symbol_short!("NAME");
const GRANTS: Symbol = symbol_short!("GRANTS");
const ADVISORS: Symbol = symbol_short!("ADVISORS");
const REQUIRED_APPROVALS: Symbol = symbol_short!("REQAPPR");
const NEXT_GRANT_ID: Symbol = symbol_short!("NEXTGID");
const NEXT_DEPOSIT_ID: Symbol = symbol_short!("NEXTDEPID");
const DEPOSITS: Symbol = symbol_short!("DEPOSITS");

#[contract]
pub struct DafFund;

#[contractimpl]
impl DafFund {
    /// Initialize an individual DAF Fund with a primary Donor Advisor and Fund Name
    /// Sets required approvals threshold (default: 1 for single donor)
    pub fn init(env: Env, donor: Address, fund_name: String) {
        if env.storage().instance().has(&DONOR) {
            panic!("Fund already initialized");
        }
        env.storage().instance().set(&DONOR, &donor);
        env.storage().instance().set(&NAME, &fund_name);
        env.storage().instance().set(&REQUIRED_APPROVALS, &1u32);
        env.storage().instance().set(&NEXT_GRANT_ID, &0u64);
        env.storage().instance().set(&NEXT_DEPOSIT_ID, &0u64);

        // Donor is automatically an advisor
        let mut advisors: Vec<Address> = Vec::new(&env);
        advisors.push_back(donor.clone());
        env.storage().instance().set(&ADVISORS, &advisors);
    }

    /// Update the required approvals threshold for multi-sig
    /// Only the donor can change this
    pub fn set_required_approvals(env: Env, threshold: u32) {
        let donor: Address = env.storage().instance().get(&DONOR).expect("Not initialized");
        donor.require_auth();

        if threshold < 1 {
            panic!("Threshold must be at least 1");
        }

        env.storage().instance().set(&REQUIRED_APPROVALS, &threshold);
    }

    /// Add a co-advisor to the fund (multi-sig support)
    /// Only the donor can add advisors
    pub fn add_advisor(env: Env, advisor: Address) {
        let donor: Address = env.storage().instance().get(&DONOR).expect("Not initialized");
        donor.require_auth();

        let mut advisors: Vec<Address> = env
            .storage()
            .instance()
            .get(&ADVISORS)
            .unwrap_or_else(|| {
                let mut v: Vec<Address> = Vec::new(&env);
                v.push_back(donor.clone());
                v
            });

        // Check if already an advisor
        for existing in advisors.iter() {
            if existing == advisor {
                panic!("Address is already an advisor");
            }
        }

        advisors.push_back(advisor);
        env.storage().instance().set(&ADVISORS, &advisors);
    }

    /// Remove a co-advisor from the fund
    /// Only the donor can remove advisors
    pub fn remove_advisor(env: Env, advisor: Address) {
        let donor: Address = env.storage().instance().get(&DONOR).expect("Not initialized");
        donor.require_auth();

        let advisors: Vec<Address> = env
            .storage()
            .instance()
            .get(&ADVISORS)
            .unwrap_or_else(|| {
                let mut v: Vec<Address> = Vec::new(&env);
                v.push_back(donor.clone());
                v
            });

        let mut new_advisors: Vec<Address> = Vec::new(&env);
        for existing in advisors.iter() {
            if existing != advisor {
                new_advisors.push_back(existing);
            }
        }

        env.storage().instance().set(&ADVISORS, &new_advisors);
    }

    /// Get all authorized advisors
    pub fn get_advisors(env: Env) -> Vec<Address> {
        env.storage()
            .instance()
            .get(&ADVISORS)
            .unwrap_or_else(|| Vec::new(env))
    }

    /// Get the required approvals threshold
    pub fn get_required_approvals(env: Env) -> u32 {
        env.storage().instance().get(&REQUIRED_APPROVALS).unwrap_or(1u32)
    }

    /// Check if an address is an authorized advisor
    fn is_advisor(env: &Env, addr: &Address) -> bool {
        let advisors: Vec<Address> = env
            .storage()
            .instance()
            .get(&ADVISORS)
            .unwrap_or_else(|| Vec::new(env));

        for advisor in advisors.iter() {
            if advisor == *addr {
                return true;
            }
        }
        false
    }

    /// Deposit assets into the DAF fund
    /// Transfers tokens from the depositor to the fund contract
    pub fn deposit(env: Env, from: Address, token_address: Address, amount: i128) {
        from.require_auth();

        let client = token::Client::new(&env, &token_address);
        let contract_address = env.current_contract_address();

        // Transfer tokens from depositor to DAF contract
        client.transfer(&from, &contract_address, &amount);

        // Record the deposit
        let deposit_id: u64 = env.storage().instance().get(&NEXT_DEPOSIT_ID).unwrap_or(0u64);
        env.storage().instance().set(&NEXT_DEPOSIT_ID, &(deposit_id + 1u64));

        let mut deposits: Vec<DepositRecord> = env
            .storage()
            .instance()
            .get(&DEPOSITS)
            .unwrap_or(Vec::new(&env));

        deposits.push_back(DepositRecord {
            id: deposit_id,
            from: from.clone(),
            token_address: token_address.clone(),
            amount,
            timestamp: env.ledger().timestamp(),
        });

        env.storage().instance().set(&DEPOSITS, &deposits);
    }

    /// Recommend a grant disbursement from the DAF to a verified charity / recipient
    /// Creates a pending grant requiring multi-sig approval
    pub fn recommend_grant(env: Env, token_address: Address, recipient: Address, amount: i128, memo: String) {
        let caller = env.invoker();
        if !Self::is_advisor(&env, &caller) {
            panic!("Only authorized advisors can recommend grants");
        }

        // Increment grant ID
        let grant_id: u64 = env.storage().instance().get(&NEXT_GRANT_ID).unwrap_or(0u64);
        env.storage().instance().set(&NEXT_GRANT_ID, &(grant_id + 1u64));

        let mut pending: Vec<PendingGrant> = env
            .storage()
            .instance()
            .get(&GRANTS)
            .unwrap_or(Vec::new(&env));

        pending.push_back(PendingGrant {
            id: grant_id,
            recipient: recipient.clone(),
            amount,
            memo: memo.clone(),
            token_address: token_address.clone(),
            approvals: 1,
            created_at: env.ledger().timestamp(),
        });

        env.storage().instance().set(&GRANTS, &pending);
    }

    /// Approve a pending grant recommendation
    /// Each advisor can approve a grant; once threshold is reached, it executes
    pub fn approve_grant(env: Env, grant_id: u64) {
        let caller = env.invoker();
        if !Self::is_advisor(&env, &caller) {
            panic!("Only authorized advisors can approve grants");
        }

        let mut pending: Vec<PendingGrant> = env
            .storage()
            .instance()
            .get(&GRANTS)
            .unwrap_or(Vec::new(&env));

        let required: u32 = env.storage().instance().get(&REQUIRED_APPROVALS).unwrap_or(1u32);
        let contract_address = env.current_contract_address();

        for i in 0..pending.len() {
            if pending.get(i).unwrap().id == grant_id {
                let mut grant = pending.get(i).unwrap();

                // Prevent double-approval
                if grant.approvals >= required {
                    panic!("Grant already executed or fully approved");
                }

                grant.approvals += 1;
                pending.set(i, &grant);

                // Execute if threshold reached
                if grant.approvals >= required {
                    let client = token::Client::new(&env, &grant.token_address);
                    client.transfer(&contract_address, &grant.recipient, &grant.amount);
                }

                env.storage().instance().set(&GRANTS, &pending);
                return;
            }
        }

        panic!("Grant not found");
    }

    /// Get all pending grants (non-executed)
    pub fn get_pending_grants(env: Env) -> Vec<PendingGrant> {
        let pending: Vec<PendingGrant> = env
            .storage()
            .instance()
            .get(&GRANTS)
            .unwrap_or(Vec::new(&env));

        let mut result: Vec<PendingGrant> = Vec::new(&env);
        let required: u32 = env.storage().instance().get(&REQUIRED_APPROVALS).unwrap_or(1u32);
        for grant in pending.iter() {
            if grant.approvals < required {
                result.push_back(grant);
            }
        }
        result
    }

    /// Get all grants history (including executed)
    pub fn get_grants(env: Env) -> Vec<GrantRecommendation> {
        let pending: Vec<PendingGrant> = env
            .storage()
            .instance()
            .get(&GRANTS)
            .unwrap_or(Vec::new(&env));

        let required: u32 = env.storage().instance().get(&REQUIRED_APPROVALS).unwrap_or(1u32);

        let mut grants: Vec<GrantRecommendation> = Vec::new(&env);
        for grant in pending.iter() {
            grants.push_back(GrantRecommendation {
                id: grant.id,
                recipient: grant.recipient.clone(),
                amount: grant.amount,
                memo: grant.memo.clone(),
                token_address: grant.token_address.clone(),
                executed: grant.approvals >= required,
                approvals: grant.approvals,
                created_at: grant.created_at,
            });
        }
        grants
    }

    /// Get deposit history
    pub fn get_deposits(env: Env) -> Vec<DepositRecord> {
        env.storage().instance().get(&DEPOSITS).unwrap_or(Vec::new(&env))
    }

    /// Get DAF donor advisor
    pub fn get_donor(env: Env) -> Address {
        env.storage().instance().get(&DONOR).expect("Not initialized")
    }

    /// Get DAF fund name
    pub fn get_name(env: Env) -> String {
        env.storage().instance().get(&NAME).expect("Not initialized")
    }
}

