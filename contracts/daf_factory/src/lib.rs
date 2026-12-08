#![no_std]
use soroban_sdk::{
    contract, contractimpl, symbol_short, Address, BytesN, ContractExecutable, Env, IntoVal,
    String, Symbol, Vec,
};

const ADMIN: Symbol = symbol_short!("ADMIN");
const FUNDS: Symbol = symbol_short!("FUNDS");
const WASM_HASH: Symbol = symbol_short!("WASMHASH");

#[contract]
pub struct DafFactory;

#[contractimpl]
impl DafFactory {
    /// Initialize the Factory with an Admin Address
    pub fn initialize(env: Env, admin: Address) {
        if env.storage().instance().has(&ADMIN) {
            panic!("Already initialized");
        }
        admin.require_auth();
        env.storage().instance().set(&ADMIN, &admin);
        env.events().publish(
            (symbol_short!("INIT"),),
            (admin,),
        );
    }

    /// Set the WASM hash used when creating new DAF fund instances. Admin only.
    pub fn set_fund_wasm_hash(env: Env, wasm_hash: BytesN<32>) {
        let admin: Address = env.storage().instance().get(&ADMIN).expect("Not initialized");
        admin.require_auth();
        env.storage().instance().set(&WASM_HASH, &wasm_hash);
        env.events().publish(
            (symbol_short!("WASMUPDT"),),
            (admin, wasm_hash),
        );
    }

    pub fn get_fund_wasm_hash(env: Env) -> BytesN<32> {
        env.storage()
            .instance()
            .get(&WASM_HASH)
            .expect("Fund WASM hash not set")
    }

    /// Deploy a new DAF fund contract, initialize it, and register it.
    /// Requires `set_fund_wasm_hash` to have been called by admin first.
    pub fn create_fund(env: Env, donor: Address, fund_name: String, salt: BytesN<32>) -> Address {
        donor.require_auth();

        let wasm_hash: BytesN<32> = env
            .storage()
            .instance()
            .get(&WASM_HASH)
            .expect("Fund WASM hash not set");

        let fund_address = env.deployer().with_current_contract(salt).deploy_contract(
            ContractExecutable::Wasm(wasm_hash),
            (),
        );

        // Initialize the new fund (donor must authorize init as well)
        let init_args = soroban_sdk::vec![
            &env,
            donor.clone().into_val(&env),
            fund_name.clone().into_val(&env),
        ];
        let _: () = env.invoke_contract(&fund_address, &symbol_short!("init"), init_args);

        Self::register_fund_internal(&env, donor.clone(), fund_address.clone(), fund_name.clone());

        env.events().publish(
            (
                symbol_short!("FUNDCR8"),
                donor,
                fund_address,
            ),
            (fund_name,),
        );
        fund_address
    }

    /// Register an already-deployed DAF Fund smart contract address
    pub fn register_fund(env: Env, donor: Address, fund_address: Address, fund_name: String) {
        donor.require_auth();
        Self::register_fund_internal(&env, donor, fund_address, fund_name);
    }

    fn register_fund_internal(
        env: &Env,
        donor: Address,
        fund_address: Address,
        fund_name: String,
    ) {
        let mut funds: Vec<(Address, Address, String)> = env
            .storage()
            .instance()
            .get(&FUNDS)
            .unwrap_or(Vec::new(env));

        for existing in funds.iter() {
            if existing.1 == fund_address {
                panic!("Fund already registered");
            }
        }

        funds.push_back((donor.clone(), fund_address.clone(), fund_name));
        env.storage().instance().set(&FUNDS, &funds);

        env.events().publish(
            (
                symbol_short!("FUNDREG"),
                donor,
                fund_address,
            ),
            (fund_name,),
        );
    }

    /// Get all registered DAF funds
    pub fn get_all_funds(env: Env) -> Vec<(Address, Address, String)> {
        env.storage()
            .instance()
            .get(&FUNDS)
            .unwrap_or(Vec::new(&env))
    }

    /// Get all funds registered by a specific donor
    pub fn get_funds_by_donor(env: Env, donor: Address) -> Vec<(Address, Address, String)> {
        let funds: Vec<(Address, Address, String)> = env
            .storage()
            .instance()
            .get(&FUNDS)
            .unwrap_or(Vec::new(&env));

        let mut result: Vec<(Address, Address, String)> = Vec::new(&env);
        for fund in funds.iter() {
            if fund.0 == donor {
                result.push_back(fund);
            }
        }
        result
    }
}

#[cfg(test)]
mod test;
