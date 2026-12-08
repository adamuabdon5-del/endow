#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Events as _},
    Address, Env, IntoVal, String, Symbol,
};

fn events_with_topic(env: &Env, topic: Symbol) -> Vec<soroban_sdk::Event> {
    env.events()
        .all()
        .iter()
        .filter(|e| {
            e.topics
                .first()
                .map(|t| *t == topic.into_val(env))
                .unwrap_or(false)
        })
        .cloned()
        .collect()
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
        let name = match i {
            0 => "DAF 0",
            1 => "DAF 1",
            2 => "DAF 2",
            3 => "DAF 3",
            _ => "DAF 4",
        };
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
        let name = match i {
            0 => "DAF 0",
            1 => "DAF 1",
            _ => "DAF 2",
        };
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
    let (admin, _client) = setup_factory(&env);

    let init_events = events_with_topic(&env, symbol_short!("INIT"));
    assert_eq!(init_events.len(), 1);

    let event = init_events.get(0).unwrap();
    assert_eq!(event.topics.len(), 1);
    assert_eq!(event.data, admin.into_val(&env));
}

#[test]
fn test_register_fund_emits_event() {
    let env = Env::default();
    let (_admin, client) = setup_factory(&env);

    let donor = Address::generate(&env);
    let fund_address = Address::generate(&env);
    let fund_name = String::from_str(&env, "My First DAF");

    client.register_fund(&donor, &fund_address, &fund_name);

    let reg_events = events_with_topic(&env, symbol_short!("FUNDREG"));
    assert_eq!(reg_events.len(), 1);

    let event = reg_events.get(0).unwrap();
    assert_eq!(event.topics.len(), 3);
    assert_eq!(event.topics.get(1).unwrap(), donor.into_val(&env));
    assert_eq!(event.topics.get(2).unwrap(), fund_address.into_val(&env));
    assert_eq!(event.data, fund_name.into_val(&env));
}

#[test]
fn test_set_wasm_hash_emits_event() {
    let env = Env::default();
    let (admin, client) = setup_factory(&env);

    let wasm_hash = soroban_sdk::BytesN::from_array(&env, &[7u8; 32]);
    client.set_fund_wasm_hash(&wasm_hash);

    let wasm_events = events_with_topic(&env, symbol_short!("WASMUPDT"));
    assert_eq!(wasm_events.len(), 1);

    let event = wasm_events.get(0).unwrap();
    assert_eq!(event.topics.len(), 1);
    assert_eq!(
        event.data,
        (admin, wasm_hash).into_val(&env)
    );

    assert_eq!(client.get_fund_wasm_hash(), wasm_hash);
}

#[test]
fn test_register_multiple_funds_emits_events() {
    let env = Env::default();
    let (_admin, client) = setup_factory(&env);
    let donor = Address::generate(&env);

    for i in 0..3 {
        let fund_address = Address::generate(&env);
        let fund_name = String::from_str(&env, "Multi DAF");
        client.register_fund(&donor, &fund_address, &fund_name);
    }

    let reg_events = events_with_topic(&env, symbol_short!("FUNDREG"));
    assert_eq!(reg_events.len(), 3);

    for event in reg_events.iter() {
        assert_eq!(event.topics.get(1).unwrap(), donor.into_val(&env));
        assert_eq!(
            event.data,
            String::from_str(&env, "Multi DAF").into_val(&env)
        );
    }
}
