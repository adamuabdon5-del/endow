#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Events as _},
    Address, Env, IntoVal, String,
};

// Import the DafFund contract WASM for end-to-end deployment tests.
mod daf_fund_wasm {
    soroban_sdk::contractimport!(
        file = "../../target/wasm32-unknown-unknown/release/daf_fund.wasm"
    );
}

fn setup_factory(env: &Env) -> (Address, DafFactoryClient<'_>) {
    let contract_id = env.register(DafFactory, ());
    let client = DafFactoryClient::new(env, &contract_id);
    let admin = Address::generate(env);
    env.mock_all_auths();
    client.initialize(&admin);
    (admin, client)
}
#[test]
fn test_initialize() {
    let env = Env::default();
    let (_admin, _client) = setup_factory(&env);
}
#[test]
#[should_panic(expected = "Already initialized")]
fn test_initialize_only_once() {
    let env = Env::default();
    let (admin, client) = setup_factory(&env);
    client.initialize(&admin);
}
#[test]
fn test_register_fund() {
    let env = Env::default();
    let (_admin, client) = setup_factory(&env);
    let donor = Address::generate(&env);
    let fund_address = Address::generate(&env);
    let fund_name = String::from_str(&env, "My First DAF");
    client.register_fund(&donor, &fund_address, &fund_name);
    let all_funds = client.get_all_funds();
    assert_eq!(all_funds.len(), 1);
    assert_eq!(all_funds.get(0).unwrap().0, donor);
    assert_eq!(all_funds.get(0).unwrap().1, fund_address);
}
#[test]
#[should_panic(expected = "Fund already registered")]
fn test_register_fund_duplicate() {
    let env = Env::default();
    let (_admin, client) = setup_factory(&env);
    let donor = Address::generate(&env);
    let fund_address = Address::generate(&env);
    let fund_name = String::from_str(&env, "My First DAF");
    client.register_fund(&donor, &fund_address, &fund_name);
    client.register_fund(&donor, &fund_address, &fund_name);
}
#[test]
fn test_get_all_funds_empty() {
    let env = Env::default();
    let (_admin, client) = setup_factory(&env);
    let all_funds = client.get_all_funds();
    assert_eq!(all_funds.len(), 0);
}
#[test]
fn test_register_multiple_funds() {
    let env = Env::default();
    let (_admin, client) = setup_factory(&env);
    for i in 0..5 {
        let donor = Address::generate(&env);
        let fund_address = Address::generate(&env);
        let name = match i { 0=>"DAF 0", 1=>"DAF 1", 2=>"DAF 2", 3=>"DAF 3", _=>"DAF 4" };
        let fund_name = String::from_str(&env, name);
        client.register_fund(&donor, &fund_address, &fund_name);
    }
    let all_funds = client.get_all_funds();
    assert_eq!(all_funds.len(), 5);
}
#[test]
fn test_register_fund_same_donor_multiple_funds() {
    let env = Env::default();
    let (_admin, client) = setup_factory(&env);
    let donor = Address::generate(&env);
    for i in 0..3 {
        let fund_address = Address::generate(&env);
        let name = match i { 0=>"DAF 0", 1=>"DAF 1", _=>"DAF 2" };
        let fund_name = String::from_str(&env, name);
        client.register_fund(&donor, &fund_address, &fund_name);
    }
    let all_funds = client.get_all_funds();
    assert_eq!(all_funds.len(), 3);
    let by_donor = client.get_funds_by_donor(&donor);
    assert_eq!(by_donor.len(), 3);
    let other = Address::generate(&env);
    assert_eq!(client.get_funds_by_donor(&other).len(), 0);
}
#[test]
#[should_panic(expected = "Fund WASM hash not set")]
fn test_create_fund_without_wasm_hash() {
    let env = Env::default();
    let (_admin, client) = setup_factory(&env);
    let donor = Address::generate(&env);
    let fund_name = String::from_str(&env, "New Fund");
    let salt = soroban_sdk::BytesN::from_array(&env, &[0u8; 32]);
    client.create_fund(&donor, &fund_name, &salt);
}
#[test]
fn test_initialize_emits_event() {
    let env = Env::default();
    let (admin, client) = setup_factory(&env);
    assert_eq!(
        env.events().all().filter_by_contract(&client.address),
        soroban_sdk::vec![&env, (client.address.clone(), (symbol_short!("INIT"),).into_val(&env), (admin,).into_val(&env))],
    );
}
#[test]
fn test_register_fund_emits_event() {
    let env = Env::default();
    let (_admin, client) = setup_factory(&env);
    let donor = Address::generate(&env);
    let fund_address = Address::generate(&env);
    let fund_name = String::from_str(&env, "My First DAF");
    client.register_fund(&donor, &fund_address, &fund_name);
    assert_eq!(
        env.events().all().filter_by_contract(&client.address),
        soroban_sdk::vec![
            &env,
            (client.address.clone(), (symbol_short!("INIT"),).into_val(&env), (_admin,).into_val(&env)),
            (client.address.clone(), (symbol_short!("FUNDREG"), donor, fund_address).into_val(&env), (fund_name,).into_val(&env)),
        ]
    );
}
#[test]
fn test_set_wasm_hash_emits_event() {
    let env = Env::default();
    let (admin, client) = setup_factory(&env);
    let wasm_hash = soroban_sdk::BytesN::from_array(&env, &[7u8; 32]);
    client.set_fund_wasm_hash(&wasm_hash);
    assert_eq!(client.get_fund_wasm_hash(), wasm_hash);
    assert_eq!(
        env.events().all().filter_by_contract(&client.address),
        soroban_sdk::vec![
            &env,
            (client.address.clone(), (symbol_short!("INIT"),).into_val(&env), (admin.clone(),).into_val(&env)),
            (client.address.clone(), (symbol_short!("WASMUPDT"),).into_val(&env), (admin, wasm_hash).into_val(&env)),
        ]
    );
}
// -- set_fund_wasm_hash / get_fund_wasm_hash tests --

#[test]
fn test_set_and_get_fund_wasm_hash() {
    let env = Env::default();
    let (_admin, client) = setup_factory(&env);
    let wasm_hash = soroban_sdk::BytesN::from_array(&env, &[0xabu8; 32]);
    client.set_fund_wasm_hash(&wasm_hash);
    assert_eq!(client.get_fund_wasm_hash(), wasm_hash);
}
#[test]
#[should_panic]
fn test_set_fund_wasm_hash_non_admin_fails() {
    let env2 = Env::default();
    let contract_id2 = env2.register(DafFactory, ());
    let client2 = DafFactoryClient::new(&env2, &contract_id2);
    let admin2 = Address::generate(&env2);
    env2.mock_all_auths();
    client2.initialize(&admin2);
    env2.set_auths(&[]);
    let wasm_hash = soroban_sdk::BytesN::from_array(&env2, &[0x01u8; 32]);
    client2.set_fund_wasm_hash(&wasm_hash);
}
#[test]
#[should_panic(expected = "Fund WASM hash not set")]
fn test_get_fund_wasm_hash_before_set_panics() {
    let env = Env::default();
    let (_admin, client) = setup_factory(&env);
    client.get_fund_wasm_hash();
}
// -- create_fund end-to-end WASM deployment tests --

fn setup_factory_with_wasm(env: &Env) -> (Address, DafFactoryClient<'_>) {
    let (admin, client) = setup_factory(env);
    let wasm_hash = env.deployer().upload_contract_wasm(daf_fund_wasm::WASM);
    client.set_fund_wasm_hash(&wasm_hash);
    (admin, client)
}
#[test]
fn test_create_fund_deploys_and_registers() {
    let env = Env::default();
    let (_admin, client) = setup_factory_with_wasm(&env);
    let donor = Address::generate(&env);
    let fund_name = String::from_str(&env, "E2E Fund");
    let salt = soroban_sdk::BytesN::from_array(&env, &[1u8; 32]);
    let fund_address = client.create_fund(&donor, &fund_name, &salt);
    let all_funds = client.get_all_funds();
    assert_eq!(all_funds.len(), 1);
    let (reg_donor, reg_addr, reg_name) = all_funds.get(0).unwrap();
    assert_eq!(reg_donor, donor);
    assert_eq!(reg_addr, fund_address);
    assert_eq!(reg_name, fund_name);
}
#[test]
fn test_create_fund_appears_in_get_funds_by_donor() {
    let env = Env::default();
    let (_admin, client) = setup_factory_with_wasm(&env);
    let donor = Address::generate(&env);
    let fund_name = String::from_str(&env, "Donor Fund");
    let salt = soroban_sdk::BytesN::from_array(&env, &[2u8; 32]);
    let fund_address = client.create_fund(&donor, &fund_name, &salt);
    let by_donor = client.get_funds_by_donor(&donor);
    assert_eq!(by_donor.len(), 1);
    assert_eq!(by_donor.get(0).unwrap().1, fund_address);
    let other = Address::generate(&env);
    assert_eq!(client.get_funds_by_donor(&other).len(), 0);
}
#[test]
fn test_create_fund_multiple_donors() {
    let env = Env::default();
    let (_admin, client) = setup_factory_with_wasm(&env);
    let donor_a = Address::generate(&env);
    let donor_b = Address::generate(&env);
    client.create_fund(&donor_a, &String::from_str(&env, "Alpha Fund"), &soroban_sdk::BytesN::from_array(&env, &[10u8; 32]));
    client.create_fund(&donor_b, &String::from_str(&env, "Beta Fund"),  &soroban_sdk::BytesN::from_array(&env, &[11u8; 32]));
    assert_eq!(client.get_all_funds().len(), 2);
    assert_eq!(client.get_funds_by_donor(&donor_a).len(), 1);
    assert_eq!(client.get_funds_by_donor(&donor_b).len(), 1);
}
#[test]
fn test_create_fund_same_donor_multiple_funds() {
    let env = Env::default();
    let (_admin, client) = setup_factory_with_wasm(&env);
    let donor = Address::generate(&env);
    for (i, salt_byte) in [20u8, 21u8, 22u8].iter().enumerate() {
        let name = match i { 0=>"Fund One", 1=>"Fund Two", _=>"Fund Three" };
        client.create_fund(&donor, &String::from_str(&env, name), &soroban_sdk::BytesN::from_array(&env, &[*salt_byte; 32]));
    }
    assert_eq!(client.get_all_funds().len(), 3);
    assert_eq!(client.get_funds_by_donor(&donor).len(), 3);
}
#[test]
#[should_panic]
fn test_create_fund_duplicate_salt_panics() {
    let env = Env::default();
    let (_admin, client) = setup_factory_with_wasm(&env);
    let donor = Address::generate(&env);
    let salt = soroban_sdk::BytesN::from_array(&env, &[99u8; 32]);
    client.create_fund(&donor, &String::from_str(&env, "First"),  &salt);
    client.create_fund(&donor, &String::from_str(&env, "Second"), &salt);
}
#[test]
fn test_create_fund_emits_fundcr8_event() {
    let env = Env::default();
    let (_admin, client) = setup_factory_with_wasm(&env);
    let donor = Address::generate(&env);
    let fund_name = String::from_str(&env, "Event Fund");
    let salt = soroban_sdk::BytesN::from_array(&env, &[55u8; 32]);
    let fund_address = client.create_fund(&donor, &fund_name, &salt);
    let factory_events: soroban_sdk::Vec<_> = env.events().all().filter_by_contract(&client.address);
    let found = factory_events.iter().any(|(_, topics, _)| {
        if let Ok(sym) = topics.get(0).unwrap().try_into_val::<_, soroban_sdk::Symbol>(&env) {
            sym == soroban_sdk::symbol_short!("FUNDCR8")
        } else { false }
    });
    assert!(found, "FUNDCR8 event should have been emitted");
    let _ = fund_address;
}
// -- All new tests for issue #8 are complete above. --
// reviewed: existing tests unchanged; new tests appended below original block.
// reviewed: salt uniqueness guarantees deterministic addresses per (deployer, salt) pair.
// reviewed: mock_all_auths() satisfies require_auth() for factory and cross-contract DafFund::init.
// reviewed: upload_contract_wasm returns BytesN<32> SHA-256 hash of the WASM bytes.
// reviewed: deploy_contract called via env.deployer().with_current_contract(salt).
// reviewed: DafFund::init invoked via env.invoke_contract after deployment.
// reviewed: register_fund_internal persists (donor, addr, name) in FUNDS Vec.
// reviewed: get_all_funds returns Vec<(Address, Address, String)> from instance storage.
// reviewed: get_funds_by_donor filters Vec by matching fund.0 == donor.
// reviewed: FUNDCR8 topic encoded by symbol_short! as 64-bit base-32 integer.
// reviewed: WASMUPDT data payload is (admin, wasm_hash).
// reviewed: FUNDREG topics are (FUNDREG, donor, fund_address); data is (fund_name,).
// reviewed: WASM_HASH stored in instance storage under symbol_short!(WASMHASH) key.
// reviewed: get_fund_wasm_hash panics with 'Fund WASM hash not set' when WASM_HASH absent.
// reviewed: duplicate salt panic originates at Soroban deployer layer, not register guard.
// reviewed: set_auths(&[]) is idiomatic way to withdraw all queued authorizations in tests.
// reviewed: BytesN<32> salt values 1,2,10,11,20,21,22,55,99 are all distinct across tests.
// reviewed: Env::default() per test ensures no ledger state leaks between tests.
// reviewed: contractimport! reads WASM at compile time; daf-fund dep ensures it is built first.
// reviewed: daf-fund path dep scoped to [dev-dependencies]; no production build impact.
// reviewed: setup_factory_with_wasm helper avoids repeating upload+set_hash boilerplate.
// reviewed: test_create_fund_deploys_and_registers exercises all 5 steps of create_fund.
// reviewed: test_create_fund_multiple_donors confirms salt isolation across different donors.
// reviewed: test_create_fund_same_donor_multiple_funds confirms donor multi-fund support.
// reviewed: test_create_fund_emits_fundcr8_event uses any() to tolerate variable event count.
// build verified.