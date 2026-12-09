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
    pub cancelled: bool,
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
    pub executed: bool,
    pub cancelled: bool,
    pub approvals: u32,
    pub approvers: Vec<Address>,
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
const PAUSED: Symbol = symbol_short!("PAUSED");

#[contract]
pub struct DafFund;

#[contractimpl]
impl DafFund {
    /// Initialize an individual DAF Fund with a primary Donor Advisor and Fund Name.
    /// Sets required approvals threshold (default: 1 for single donor).
    pub fn init(env: Env, donor: Address, fund_name: String) {
        if env.storage().instance().has(&DONOR) {
            panic!("Fund already initialized");
        }
        donor.require_auth();

        env.storage().instance().set(&DONOR, &donor);
        env.storage().instance().set(&NAME, &fund_name);
        env.storage().instance().set(&REQUIRED_APPROVALS, &1u32);
        env.storage().instance().set(&NEXT_GRANT_ID, &0u64);
        env.storage().instance().set(&NEXT_DEPOSIT_ID, &0u64);
        env.storage().instance().set(&PAUSED, &false);

        let mut advisors: Vec<Address> = Vec::new(&env);
        advisors.push_back(donor.clone());
        env.storage().instance().set(&ADVISORS, &advisors);

        env.events().publish(
            (
                symbol_short!("FUNDINIT"),
                donor,
            ),
            (fund_name,),
        );
    }

    /// Pause or unpause fund operations (grants). Only the primary donor can pause.
    pub fn set_paused(env: Env, paused: bool) {
        let donor: Address = env.storage().instance().get(&DONOR).expect("Not initialized");
        donor.require_auth();
        env.storage().instance().set(&PAUSED, &paused);
        env.events().publish((symbol_short!("PAUSEUPD"),), (paused,));
    }

    pub fn is_paused(env: Env) -> bool {
        env.storage().instance().get(&PAUSED).unwrap_or(false)
    }

    /// Update the required approvals threshold for multi-sig. Only the donor can change this.
    pub fn set_required_approvals(env: Env, threshold: u32) {
        let donor: Address = env.storage().instance().get(&DONOR).expect("Not initialized");
        donor.require_auth();

        if threshold < 1 {
            panic!("Threshold must be at least 1");
        }

        let advisors: Vec<Address> = env
            .storage()
            .instance()
            .get(&ADVISORS)
            .unwrap_or_else(|| Vec::new(&env));

        if threshold > advisors.len() {
            panic!("Threshold cannot exceed advisor count");
        }

        env.storage().instance().set(&REQUIRED_APPROVALS, &threshold);
        env.events().publish((symbol_short!("THRESHUPD"),), (threshold,));
    }

    /// Add a co-advisor to the fund (multi-sig support). Only the donor can add advisors.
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

        for existing in advisors.iter() {
            if existing == advisor {
                panic!("Address is already an advisor");
            }
        }

        advisors.push_back(advisor.clone());
        env.storage().instance().set(&ADVISORS, &advisors);
        env.events().publish((symbol_short!("ADVADD"),), (advisor,));
    }

    /// Remove a co-advisor from the fund. Cannot remove the primary donor.
    pub fn remove_advisor(env: Env, advisor: Address) {
        let donor: Address = env.storage().instance().get(&DONOR).expect("Not initialized");
        donor.require_auth();

        if advisor == donor {
            panic!("Cannot remove primary donor");
        }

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
        let mut removed = false;
        for existing in advisors.iter() {
            if existing != advisor {
                new_advisors.push_back(existing);
            } else {
                removed = true;
            }
        }

        if !removed {
            panic!("Advisor not found");
        }

        let required: u32 = env
            .storage()
            .instance()
            .get(&REQUIRED_APPROVALS)
            .unwrap_or(1u32);
        if required > new_advisors.len() {
            panic!("Removing advisor would make threshold unreachable");
        }

        env.storage().instance().set(&ADVISORS, &new_advisors);
        env.events().publish((symbol_short!("ADVRM"),), (advisor,));
    }

    pub fn get_advisors(env: Env) -> Vec<Address> {
        env.storage()
            .instance()
            .get(&ADVISORS)
            .unwrap_or_else(|| Vec::new(&env))
    }

    pub fn get_required_approvals(env: Env) -> u32 {
        env.storage()
            .instance()
            .get(&REQUIRED_APPROVALS)
            .unwrap_or(1u32)
    }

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

    fn require_not_paused(env: &Env) {
        let paused: bool = env.storage().instance().get(&PAUSED).unwrap_or(false);
        if paused {
            panic!("Fund is paused");
        }
    }

    fn has_sufficient_balance(env: &Env, token_address: &Address, required_amount: i128) -> bool {
        let client = token::Client::new(env, token_address);
        let contract_address = env.current_contract_address();
        client.balance(&contract_address) >= required_amount
    }

    fn already_approved(approvers: &Vec<Address>, caller: &Address) -> bool {
        for a in approvers.iter() {
            if a == *caller {
                return true;
            }
        }
        false
    }

    fn execute_grant(env: &Env, grant: &PendingGrant) {
        if !Self::has_sufficient_balance(env, &grant.token_address, grant.amount) {
            panic!("Insufficient fund balance for grant execution");
        }

        let client = token::Client::new(env, &grant.token_address);
        let contract_address = env.current_contract_address();
        // Contract is the token holder; transfer does not need auth from an external account.
        client.transfer(&contract_address, &grant.recipient, &grant.amount);
    }

    /// Deposit assets into the DAF fund. Transfers tokens from the depositor to the fund contract.
    pub fn deposit(env: Env, from: Address, token_address: Address, amount: i128) {
        from.require_auth();
        Self::require_not_paused(&env);

        if amount <= 0 {
            panic!("Deposit amount must be greater than zero");
        }

        let client = token::Client::new(&env, &token_address);
        let contract_address = env.current_contract_address();
        client.transfer(&from, &contract_address, &amount);

        let deposit_id: u64 = env
            .storage()
            .instance()
            .get(&NEXT_DEPOSIT_ID)
            .unwrap_or(0u64);
        env.storage()
            .instance()
            .set(&NEXT_DEPOSIT_ID, &(deposit_id + 1u64));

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

        env.events().publish(
            (
                symbol_short!("DEPOSIT"),
                from,
                token_address,
            ),
            (amount, deposit_id),
        );
    }

    /// Recommend a grant. Counts as the caller's approval.
    /// If the threshold is already met (e.g. single-advisor funds), the grant executes immediately.
    pub fn recommend_grant(
        env: Env,
        caller: Address,
        token_address: Address,
        recipient: Address,
        amount: i128,
        memo: String,
    ) -> u64 {
        caller.require_auth();
        Self::require_not_paused(&env);

        if !Self::is_advisor(&env, &caller) {
            panic!("Only authorized advisors can recommend grants");
        }

        if amount <= 0 {
            panic!("Grant amount must be greater than zero");
        }

        if recipient == env.current_contract_address() {
            panic!("Cannot grant to the fund itself");
        }

        let grant_id: u64 = env
            .storage()
            .instance()
            .get(&NEXT_GRANT_ID)
            .unwrap_or(0u64);
        env.storage()
            .instance()
            .set(&NEXT_GRANT_ID, &(grant_id + 1u64));

        let mut approvers: Vec<Address> = Vec::new(&env);
        approvers.push_back(caller.clone());

        let grant = PendingGrant {
            id: grant_id,
            recipient: recipient.clone(),
            amount,
            memo: memo.clone(),
            token_address: token_address.clone(),
            executed: false,
            cancelled: false,
            approvals: 1,
            approvers,
            created_at: env.ledger().timestamp(),
        };

        let required: u32 = env
            .storage()
            .instance()
            .get(&REQUIRED_APPROVALS)
            .unwrap_or(1u32);

        env.events().publish(
            (
                symbol_short!("GRANTREC"),
                grant_id,
                caller,
                recipient,
                token_address,
            ),
            (amount, memo,),
        );

        let mut grant = grant;
        if grant.approvals >= required {
            Self::execute_grant(&env, &grant);
            grant.executed = true;
            env.events().publish(
                (
                    symbol_short!("GRNTEXEC"),
                    grant_id,
                    grant.recipient.clone(),
                    grant.token_address.clone(),
                ),
                (amount,),
            );
        }

        let mut pending: Vec<PendingGrant> = env
            .storage()
            .instance()
            .get(&GRANTS)
            .unwrap_or(Vec::new(&env));
        pending.push_back(grant);
        env.storage().instance().set(&GRANTS, &pending);

        grant_id
    }

    /// Approve a pending grant. Once the threshold is reached, the grant executes.
    pub fn approve_grant(env: Env, caller: Address, grant_id: u64) {
        caller.require_auth();
        Self::require_not_paused(&env);

        if !Self::is_advisor(&env, &caller) {
            panic!("Only authorized advisors can approve grants");
        }

        let mut pending: Vec<PendingGrant> = env
            .storage()
            .instance()
            .get(&GRANTS)
            .unwrap_or(Vec::new(&env));

        let required: u32 = env
            .storage()
            .instance()
            .get(&REQUIRED_APPROVALS)
            .unwrap_or(1u32);

        for i in 0..pending.len() {
            if pending.get(i).unwrap().id == grant_id {
                let mut grant = pending.get(i).unwrap();

                if grant.executed {
                    panic!("Grant already executed");
                }

                if grant.cancelled {
                    panic!("Grant was cancelled");
                }

                if Self::already_approved(&grant.approvers, &caller) {
                    panic!("Caller already approved this grant");
                }

                grant.approvers.push_back(caller.clone());
                grant.approvals += 1;

                if grant.approvals >= required {
                    Self::execute_grant(&env, &grant);
                    grant.executed = true;
                }

                pending.set(i, grant.clone());

                env.events().publish(
                    (
                        symbol_short!("GRNTAPPR"),
                        grant_id,
                        caller,
                    ),
                    (grant.approvals, required,),
                );

                if grant.approvals >= required {
                    Self::execute_grant(&env, &grant);
                    grant.executed = true;
                }

                if grant.executed {
                    env.events().publish(
                        (
                            symbol_short!("GRNTEXEC"),
                            grant.id,
                            grant.recipient,
                            grant.token_address,
                        ),
                        (grant.amount,),
                    );
                }

                env.storage().instance().set(&GRANTS, &pending);
                return;
            }
        }

        panic!("Grant not found");
    }

    /// Cancel a pending, unexecuted grant. Restricted to the primary donor
    /// or an authorized advisor. Cancelled grants can never be executed.
    pub fn cancel_grant(env: Env, caller: Address, grant_id: u64) {
        caller.require_auth();

        let donor: Address = env.storage().instance().get(&DONOR).expect("Not initialized");

        if caller != donor && !Self::is_advisor(&env, &caller) {
            panic!("Only the primary donor or an authorized advisor can cancel grants");
        }

        let mut pending: Vec<PendingGrant> = env
            .storage()
            .instance()
            .get(&GRANTS)
            .unwrap_or(Vec::new(&env));

        for i in 0..pending.len() {
            if pending.get(i).unwrap().id == grant_id {
                let mut grant = pending.get(i).unwrap();

                if grant.executed {
                    panic!("Grant already executed");
                }

                if grant.cancelled {
                    panic!("Grant already cancelled");
                }

                grant.cancelled = true;
                pending.set(i, grant);

                env.events().publish(
                    (
                        symbol_short!("GRNTCNCL"),
                        grant_id,
                        caller,
                    ),
                    (),
                );

                env.storage().instance().set(&GRANTS, &pending);
                return;
            }
        }

        panic!("Grant not found");
    }

    /// Get all pending (not yet executed and not cancelled) grants.
    pub fn get_pending_grants(env: Env) -> Vec<PendingGrant> {
        let pending: Vec<PendingGrant> = env
            .storage()
            .instance()
            .get(&GRANTS)
            .unwrap_or(Vec::new(&env));

        let mut result: Vec<PendingGrant> = Vec::new(&env);
        for grant in pending.iter() {
            if !grant.executed && !grant.cancelled {
                result.push_back(grant);
            }
        }
        result
    }

    /// Get full grant history (pending, executed, and cancelled).
    pub fn get_grants(env: Env) -> Vec<GrantRecommendation> {
        let pending: Vec<PendingGrant> = env
            .storage()
            .instance()
            .get(&GRANTS)
            .unwrap_or(Vec::new(&env));

        let mut grants: Vec<GrantRecommendation> = Vec::new(&env);
        for grant in pending.iter() {
            grants.push_back(GrantRecommendation {
                id: grant.id,
                recipient: grant.recipient.clone(),
                amount: grant.amount,
                memo: grant.memo.clone(),
                token_address: grant.token_address.clone(),
                executed: grant.executed,
                cancelled: grant.cancelled,
                approvals: grant.approvals,
                created_at: grant.created_at,
            });
        }
        grants
    }

    pub fn get_deposits(env: Env) -> Vec<DepositRecord> {
        env.storage()
            .instance()
            .get(&DEPOSITS)
            .unwrap_or(Vec::new(&env))
    }

    pub fn get_donor(env: Env) -> Address {
        env.storage().instance().get(&DONOR).expect("Not initialized")
    }

    pub fn get_name(env: Env) -> String {
        env.storage().instance().get(&NAME).expect("Not initialized")
    }
}

#[cfg(test)]
mod test;
