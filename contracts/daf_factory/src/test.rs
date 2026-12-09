#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Events as _},
    Address, Env, IntoVal, String,
};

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