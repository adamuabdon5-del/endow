#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Events as _},
    Address, Env, IntoVal, String,
};

fn setup_fund(env: &Env) -> (Address, Address, DafFundClient<'_>) {
    let contract_id = env.register(DafFund, ());
    let client = DafFundClient::new(env, &contract_id);
    let donor = Address::generate(env);
    let fund_name = String::from_str(env, "Test Fund");

    env.mock_all_auths();
    client.init(&donor, &fund_name);

    (contract_id, donor, client)
}

#[test]
fn test_init_fund() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);

    assert_eq!(client.get_donor(), donor);
    assert_eq!(client.get_name(), String::from_str(&env, "Test Fund"));
    assert_eq!(client.get_required_approvals(), 1);
    assert_eq!(client.is_paused(), false);
}

#[test]
#[should_panic(expected = "Fund already initialized")]
fn test_init_only_once() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);
    let fund_name = String::from_str(&env, "Test Fund");

    client.init(&donor, &fund_name);
}

#[test]
fn test_get_advisors() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);

    let advisors = client.get_advisors();
    assert_eq!(advisors.len(), 1);
    assert_eq!(advisors.get(0).unwrap(), donor);
}

#[test]
fn test_add_advisor() {
    let env = Env::default();
    let (_id, _donor, client) = setup_fund(&env);
    let advisor = Address::generate(&env);

    client.add_advisor(&advisor);

    let advisors = client.get_advisors();
    assert_eq!(advisors.len(), 2);
}

#[test]
#[should_panic(expected = "Address is already an advisor")]
fn test_add_advisor_duplicate() {
    let env = Env::default();
    let (_id, _donor, client) = setup_fund(&env);
    let advisor = Address::generate(&env);

    client.add_advisor(&advisor);
    client.add_advisor(&advisor);
}

#[test]
fn test_remove_advisor() {
    let env = Env::default();
    let (_id, _donor, client) = setup_fund(&env);
    let advisor = Address::generate(&env);

    client.add_advisor(&advisor);
    assert_eq!(client.get_advisors().len(), 2);

    client.remove_advisor(&advisor);
    assert_eq!(client.get_advisors().len(), 1);
}

#[test]
#[should_panic(expected = "Cannot remove primary donor")]
fn test_remove_primary_donor() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);

    client.remove_advisor(&donor);
}

#[test]
fn test_set_required_approvals() {
    let env = Env::default();
    let (_id, _donor, client) = setup_fund(&env);
    let advisor = Address::generate(&env);

    client.add_advisor(&advisor);
    client.set_required_approvals(&2u32);

    assert_eq!(client.get_required_approvals(), 2);
}

#[test]
#[should_panic(expected = "Threshold must be at least 1")]
fn test_set_required_approvals_zero() {
    let env = Env::default();
    let (_id, _donor, client) = setup_fund(&env);

    client.set_required_approvals(&0u32);
}

#[test]
#[should_panic(expected = "Threshold cannot exceed advisor count")]
fn test_set_required_approvals_too_high() {
    let env = Env::default();
    let (_id, _donor, client) = setup_fund(&env);

    client.set_required_approvals(&2u32);
}

#[test]
fn test_recommend_grant_creates_pending_when_multisig() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);
    let advisor = Address::generate(&env);
    let recipient = Address::generate(&env);
    let token = Address::generate(&env);
    let memo = String::from_str(&env, "Test grant");

    client.add_advisor(&advisor);
    client.set_required_approvals(&2u32);

    let grant_id = client.recommend_grant(&donor, &token, &recipient, &1000i128, &memo);
    assert_eq!(grant_id, 0);

    let pending = client.get_pending_grants();
    assert_eq!(pending.len(), 1);
    assert_eq!(pending.get(0).unwrap().approvals, 1);

    let grants = client.get_grants();
    assert_eq!(grants.len(), 1);
    assert_eq!(grants.get(0).unwrap().executed, false);
}

#[test]
#[should_panic(expected = "Only authorized advisors can recommend grants")]
fn test_recommend_grant_non_advisor() {
    let env = Env::default();
    let (_id, _donor, client) = setup_fund(&env);
    let non_advisor = Address::generate(&env);
    let recipient = Address::generate(&env);
    let token = Address::generate(&env);
    let memo = String::from_str(&env, "Test grant");

    client.recommend_grant(&non_advisor, &token, &recipient, &1000i128, &memo);
}

#[test]
#[should_panic(expected = "Grant amount must be greater than zero")]
fn test_recommend_grant_zero_amount() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);
    let recipient = Address::generate(&env);
    let token = Address::generate(&env);
    let memo = String::from_str(&env, "Test grant");

    // Raise threshold so we don't attempt token transfer on recommend
    let advisor = Address::generate(&env);
    client.add_advisor(&advisor);
    client.set_required_approvals(&2u32);

    client.recommend_grant(&donor, &token, &recipient, &0i128, &memo);
}

#[test]
#[should_panic(expected = "Cannot grant to the fund itself")]
fn test_recommend_grant_to_self() {
    let env = Env::default();
    let (contract_id, donor, client) = setup_fund(&env);
    let token = Address::generate(&env);
    let memo = String::from_str(&env, "Test grant");

    let advisor = Address::generate(&env);
    client.add_advisor(&advisor);
    client.set_required_approvals(&2u32);

    client.recommend_grant(&donor, &token, &contract_id, &1000i128, &memo);
}

#[test]
#[should_panic(expected = "Caller already approved this grant")]
fn test_approve_grant_double_approval() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);
    let advisor = Address::generate(&env);
    let recipient = Address::generate(&env);
    let token = Address::generate(&env);
    let memo = String::from_str(&env, "Test grant");

    client.add_advisor(&advisor);
    client.set_required_approvals(&2u32);

    let grant_id = client.recommend_grant(&donor, &token, &recipient, &500i128, &memo);
    client.approve_grant(&donor, &grant_id);
}

#[test]
fn test_pause() {
    let env = Env::default();
    let (_id, _donor, client) = setup_fund(&env);

    client.set_paused(&true);
    assert_eq!(client.is_paused(), true);

    client.set_paused(&false);
    assert_eq!(client.is_paused(), false);
}

#[test]
#[should_panic(expected = "Fund is paused")]
fn test_recommend_when_paused() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);
    let recipient = Address::generate(&env);
    let token = Address::generate(&env);
    let memo = String::from_str(&env, "Test");

    client.set_paused(&true);
    client.recommend_grant(&donor, &token, &recipient, &100i128, &memo);
}

#[test]
fn test_get_deposits_empty() {
    let env = Env::default();
    let (_id, _donor, client) = setup_fund(&env);
    assert_eq!(client.get_deposits().len(), 0);
}

#[test]
fn test_get_grants_empty() {
    let env = Env::default();
    let (_id, _donor, client) = setup_fund(&env);
    assert_eq!(client.get_grants().len(), 0);
}

#[test]
fn test_get_pending_grants_empty() {
    let env = Env::default();
    let (_id, _donor, client) = setup_fund(&env);
    assert_eq!(client.get_pending_grants().len(), 0);
}

#[test]
#[should_panic(expected = "Deposit amount must be greater than zero")]
fn test_deposit_zero_amount() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);
    let token = Address::generate(&env);

    client.deposit(&donor, &token, &0i128);
}

#[test]
fn test_init_emits_event() {
    let env = Env::default();
    let (contract_id, donor, _client) = setup_fund(&env);
    let fund_name = String::from_str(&env, "Test Fund");

    assert_eq!(
        env.events().all().filter_by_contract(&contract_id),
        soroban_sdk::vec![
            &env,
            (
                contract_id.clone(),
                (symbol_short!("FUNDINIT"), donor).into_val(&env),
                (fund_name,).into_val(&env)
            ),
        ]
    );
}

#[test]
fn test_pause_emits_event() {
    let env = Env::default();
    let (contract_id, _donor, client) = setup_fund(&env);

    client.set_paused(&true);
    client.set_paused(&false);

    assert_eq!(
        env.events().all().filter_by_contract(&contract_id),
        soroban_sdk::vec![
            &env,
            (
                contract_id.clone(),
                (symbol_short!("FUNDINIT"), _donor).into_val(&env),
                (String::from_str(&env, "Test Fund"),).into_val(&env)
            ),
            (
                contract_id.clone(),
                (symbol_short!("PAUSEUPD"),).into_val(&env),
                (true,).into_val(&env)
            ),
            (
                contract_id.clone(),
                (symbol_short!("PAUSEUPD"),).into_val(&env),
                (false,).into_val(&env)
            ),
        ]
    );
}

#[test]
fn test_threshold_and_advisor_events() {
    let env = Env::default();
    let (contract_id, _donor, client) = setup_fund(&env);
    let advisor = Address::generate(&env);

    client.add_advisor(&advisor);
    client.set_required_approvals(&2u32);
    client.set_required_approvals(&1u32);
    client.remove_advisor(&advisor);

    assert_eq!(
        env.events().all().filter_by_contract(&contract_id),
        soroban_sdk::vec![
            &env,
            (
                contract_id.clone(),
                (symbol_short!("FUNDINIT"), _donor).into_val(&env),
                (String::from_str(&env, "Test Fund"),).into_val(&env)
            ),
            (
                contract_id.clone(),
                (symbol_short!("ADVADD"),).into_val(&env),
                (advisor.clone(),).into_val(&env)
            ),
            (
                contract_id.clone(),
                (symbol_short!("THRESHUPD"),).into_val(&env),
                (2u32,).into_val(&env)
            ),
            (
                contract_id.clone(),
                (symbol_short!("THRESHUPD"),).into_val(&env),
                (1u32,).into_val(&env)
            ),
            (
                contract_id.clone(),
                (symbol_short!("ADVRM"),).into_val(&env),
                (advisor,).into_val(&env)
            ),
        ]
    );
}

#[test]
fn test_deposit_emits_event() {
    let env = Env::default();
    let (contract_id, donor, client) = setup_fund(&env);

    use soroban_sdk::testutils::StellarAssetContract;
    let token_admin = Address::generate(&env);
    let sac = StellarAssetContract::new(&env, &token_admin);
    let token = sac.address();
    sac.mint_to(&donor, &1000i128);

    client.deposit(&donor, &token, &500i128);
    client.deposit(&donor, &token, &250i128);

    let deposits = client.get_deposits();
    assert_eq!(deposits.len(), 2);

    assert_eq!(
        env.events().all().filter_by_contract(&contract_id),
        soroban_sdk::vec![
            &env,
            (
                contract_id.clone(),
                (symbol_short!("FUNDINIT"), donor).into_val(&env),
                (String::from_str(&env, "Test Fund"),).into_val(&env)
            ),
            (
                contract_id.clone(),
                (symbol_short!("DEPOSIT"), donor.clone(), token.clone()).into_val(&env),
                (500i128, 0u64).into_val(&env)
            ),
            (
                contract_id.clone(),
                (symbol_short!("DEPOSIT"), donor, token).into_val(&env),
                (250i128, 1u64).into_val(&env)
            ),
        ]
    );
}

#[test]
fn test_grant_lifecycle_emits_events() {
    let env = Env::default();
    let (contract_id, donor, client) = setup_fund(&env);

    use soroban_sdk::testutils::StellarAssetContract;
    let token_admin = Address::generate(&env);
    let sac = StellarAssetContract::new(&env, &token_admin);
    let token = sac.address();
    sac.mint_to(&donor, &1000i128);

    let advisor = Address::generate(&env);
    let recipient = Address::generate(&env);

    client.deposit(&donor, &token, &1000i128);
    client.add_advisor(&advisor);
    client.set_required_approvals(&2u32);

    let memo = String::from_str(&env, "First grant");
    let grant_id = client.recommend_grant(&donor, &token, &recipient, &100i128, &memo);
    assert_eq!(grant_id, 0);

    client.approve_grant(&advisor, &grant_id);

    let grants = client.get_grants();
    assert_eq!(grants.get(0).unwrap().executed, true);

    assert_eq!(
        env.events().all().filter_by_contract(&contract_id),
        soroban_sdk::vec![
            &env,
            (
                contract_id.clone(),
                (symbol_short!("FUNDINIT"), donor.clone()).into_val(&env),
                (String::from_str(&env, "Test Fund"),).into_val(&env)
            ),
            (
                contract_id.clone(),
                (symbol_short!("DEPOSIT"), donor.clone(), token.clone()).into_val(&env),
                (1000i128, 0u64).into_val(&env)
            ),
            (
                contract_id.clone(),
                (symbol_short!("ADVADD"),).into_val(&env),
                (advisor.clone(),).into_val(&env)
            ),
            (
                contract_id.clone(),
                (symbol_short!("THRESHUPD"),).into_val(&env),
                (2u32,).into_val(&env)
            ),
            (
                contract_id.clone(),
                (
                    symbol_short!("GRANTREC"),
                    0u64,
                    donor.clone(),
                    recipient.clone(),
                    token.clone()
                ).into_val(&env),
                (100i128, String::from_str(&env, "First grant")).into_val(&env)
            ),
            (
                contract_id.clone(),
                (symbol_short!("GRNTAPPR"), 0u64, advisor).into_val(&env),
                (2u32, 2u32).into_val(&env)
            ),
            (
                contract_id.clone(),
                (symbol_short!("GRNTEXEC"), 0u64, recipient, token).into_val(&env),
                (100i128,).into_val(&env)
            ),
        ]
    );
}

#[test]
fn test_single_advisor_grant_executes_immediately_with_events() {
    let env = Env::default();
    let (contract_id, donor, client) = setup_fund(&env);

    use soroban_sdk::testutils::StellarAssetContract;
    let token_admin = Address::generate(&env);
    let sac = StellarAssetContract::new(&env, &token_admin);
    let token = sac.address();
    sac.mint_to(&donor, &1000i128);
    let recipient = Address::generate(&env);

    client.deposit(&donor, &token, &1000i128);

    let memo = String::from_str(&env, "Instant grant");
    let grant_id = client.recommend_grant(&donor, &token, &recipient, &100i128, &memo);
    assert_eq!(grant_id, 0);

    let grants = client.get_grants();
    assert_eq!(grants.get(0).unwrap().executed, true);

    assert_eq!(
        env.events().all().filter_by_contract(&contract_id),
        soroban_sdk::vec![
            &env,
            (
                contract_id.clone(),
                (symbol_short!("FUNDINIT"), donor.clone()).into_val(&env),
                (String::from_str(&env, "Test Fund"),).into_val(&env)
            ),
            (
                contract_id.clone(),
                (symbol_short!("DEPOSIT"), donor, token.clone()).into_val(&env),
                (1000i128, 0u64).into_val(&env)
            ),
            (
                contract_id.clone(),
                (
                    symbol_short!("GRANTREC"),
                    0u64,
                    donor,
                    recipient.clone(),
                    token.clone()
                ).into_val(&env),
                (100i128, String::from_str(&env, "Instant grant")).into_val(&env)
            ),
            (
                contract_id.clone(),
                (symbol_short!("GRNTEXEC"), 0u64, recipient, token).into_val(&env),
                (100i128,).into_val(&env)
            ),
        ]
    );
}

// ---------------------------------------------------------------------------
// Explicit executed/cancelled state tests (issue #7)
// ---------------------------------------------------------------------------

#[test]
fn test_threshold_lowered_with_open_pending_grant() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);

    use soroban_sdk::testutils::StellarAssetContract;
    let token_admin = Address::generate(&env);
    let sac = StellarAssetContract::new(&env, &token_admin);
    let token = sac.address();
    let recipient = Address::generate(&env);
    let advisor = Address::generate(&env);

    client.add_advisor(&advisor);
    client.set_required_approvals(&2u32);
    sac.mint_to(&donor, &1000i128);
    client.deposit(&donor, &token, &1000i128);

    // Grant created while threshold is 2: has 1 approval, NOT executed.
    let memo = String::from_str(&env, "Stranded grant");
    let grant_id = client.recommend_grant(&donor, &token, &recipient, &100i128, &memo);
    assert_eq!(grant_id, 0u64);

    // Donor lowers the threshold to 1 while the grant is still open.
    client.set_required_approvals(&1u32);

    // The stored flag, not the (mutable) threshold, drives execution state.
    let grants = client.get_grants();
    assert_eq!(grants.len(), 1);
    assert_eq!(grants.get(0).unwrap().executed, false);
    assert_eq!(grants.get(0).unwrap().cancelled, false);

    // The grant is still visible as pending instead of being hidden.
    let pending = client.get_pending_grants();
    assert_eq!(pending.len(), 1);

    // The grant is no longer stranded: an advisor approval executes it.
    client.approve_grant(&advisor, &grant_id);

    let grants = client.get_grants();
    assert_eq!(grants.get(0).unwrap().executed, true);
    assert_eq!(grants.get(0).unwrap().cancelled, false);

    let pending = client.get_pending_grants();
    assert_eq!(pending.len(), 0);

    // Funds actually moved.
    let token_client = soroban_sdk::token::Client::new(&env, &token);
    assert_eq!(token_client.balance(&recipient), 100i128);
}
#[test]
#[should_panic(expected = "Grant already executed")]
fn test_approve_executed_grant_panics() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);

    use soroban_sdk::testutils::StellarAssetContract;
    let token_admin = Address::generate(&env);
    let sac = StellarAssetContract::new(&env, &token_admin);
    let token = sac.address();
    let recipient = Address::generate(&env);
    let advisor = Address::generate(&env);

    sac.mint_to(&donor, &1000i128);
    client.deposit(&donor, &token, &1000i128);

    client.add_advisor(&advisor);
    client.set_required_approvals(&1u32);

    let memo = String::from_str(&env, "Fast grant");
    let grant_id = client.recommend_grant(&donor, &token, &recipient, &10i128, &memo);

    // Grant executed immediately (approvals 1 >= required 1).
    let grants = client.get_grants();
    assert_eq!(grants.get(0).unwrap().executed, true);

    // Advisor approves the already-executed grant -> panic.
    client.approve_grant(&advisor, &grant_id);
}
#[test]
fn test_cancel_grant_by_donor() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);

    use soroban_sdk::testutils::StellarAssetContract;
    let token_admin = Address::generate(&env);
    let sac = StellarAssetContract::new(&env, &token_admin);
    let token = sac.address();
    let recipient = Address::generate(&env);
    let advisor = Address::generate(&env);

    sac.mint_to(&donor, &1000i128);
    client.deposit(&donor, &token, &1000i128);

    client.add_advisor(&advisor);
    client.set_required_approvals(&2u32);

    let memo = String::from_str(&env, "Grant to cancel");
    let grant_id = client.recommend_grant(&donor, &token, &recipient, &100i128, &memo);

    client.cancel_grant(&donor, &grant_id);

    // Cancelled grant is hidden from pending...
    let pending = client.get_pending_grants();
    assert_eq!(pending.len(), 0);

    // ...but preserved in history with cancelled = true.
    let grants = client.get_grants();
    assert_eq!(grants.len(), 1);
    assert_eq!(grants.get(0).unwrap().cancelled, true);
    assert_eq!(grants.get(0).unwrap().executed, false);

    // No tokens left the fund.
    let token_client = soroban_sdk::token::Client::new(&env, &token);
    assert_eq!(token_client.balance(&recipient), 0i128);
    assert_eq!(token_client.balance(&_id), 1000i128);
}
#[test]
fn test_cancel_grant_by_advisor() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);
    let advisor = Address::generate(&env);
    let recipient = Address::generate(&env);
    let token = Address::generate(&env);
    let memo = String::from_str(&env, "Advisor cancel");

    client.add_advisor(&advisor);
    client.set_required_approvals(&2u32);

    let grant_id = client.recommend_grant(&donor, &token, &recipient, &100i128, &memo);

    // An authorized advisor (not the primary donor) may cancel.
    client.cancel_grant(&advisor, &grant_id);

    let grants = client.get_grants();
    assert_eq!(grants.get(0).unwrap().cancelled, true);
}
#[test]
#[should_panic(expected = "Only the primary donor or an authorized advisor can cancel grants")]
fn test_cancel_grant_unauthorized() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);
    let recipient = Address::generate(&env);
    let token = Address::generate(&env);
    let memo = String::from_str(&env, "Unauthorized cancel");

    let grant_id = client.recommend_grant(&donor, &token, &recipient, &100i128, &memo);

    let outsider = Address::generate(&env);
    client.cancel_grant(&outsider, &grant_id);
}
#[test]
#[should_panic(expected = "Grant was cancelled")]
fn test_approve_cancelled_grant_panics() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);
    let advisor = Address::generate(&env);
    let recipient = Address::generate(&env);
    let token = Address::generate(&env);
    let memo = String::from_str(&env, "Cancelled grant");

    client.add_advisor(&advisor);
    client.set_required_approvals(&2u32);

    let grant_id = client.recommend_grant(&donor, &token, &recipient, &100i128, &memo);

    client.cancel_grant(&donor, &grant_id);

    client.approve_grant(&advisor, &grant_id);
}
#[test]
#[should_panic(expected = "Grant already cancelled")]
fn test_cancel_grant_twice_panics() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);
    let recipient = Address::generate(&env);
    let token = Address::generate(&env);
    let memo = String::from_str(&env, "Double cancel");

    let grant_id = client.recommend_grant(&donor, &token, &recipient, &100i128, &memo);

    client.cancel_grant(&donor, &grant_id);
    client.cancel_grant(&donor, &grant_id);
}
#[test]
#[should_panic(expected = "Grant already executed")]
fn test_cancel_executed_grant_panics() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);

    use soroban_sdk::testutils::StellarAssetContract;
    let token_admin = Address::generate(&env);
    let sac = StellarAssetContract::new(&env, &token_admin);
    let token = sac.address();
    let recipient = Address::generate(&env);

    sac.mint_to(&donor, &1000i128);
    client.deposit(&donor, &token, &1000i128);

    let memo = String::from_str(&env, "Executed grant");
    let grant_id = client.recommend_grant(&donor, &token, &recipient, &100i128, &memo);

    // Executed immediately (single advisor).
    let grants = client.get_grants();
    assert_eq!(grants.get(0).unwrap().executed, true);

    client.cancel_grant(&donor, &grant_id);
}
#[test]
#[should_panic(expected = "Grant not found")]
fn test_cancel_nonexistent_grant_panics() {
    let env = Env::default();
    let (_id, donor, client) = setup_fund(&env);

    client.cancel_grant(&donor, &99u64);
}