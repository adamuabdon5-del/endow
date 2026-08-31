import {
  SorobanRpc,
  xdr,
  Contract,
  Address,
  nativeToScVal,
  scValToNative,
  TransactionBuilder,
  Operation,
} from "@stellar/stellar-sdk";
import { sorobanServer, STELLAR_NETWORK_PASSPHRASE } from "./stellar";

/**
 * Service for interacting with EndowStellar smart contracts
 */
export class ContractService {
  private server: SorobanRpc.Server;
  private contractId: string;

  constructor(contractId: string) {
    this.server = sorobanServer;
    this.contractId = contractId;
  }

  /**
   * Get the donor address for a DAF fund
   */
  async getDonor(fundAddress: string): Promise<string> {
    const contract = new Contract(fundAddress);

    const result = await this.simulateCall(contract, "get_donor");
    return scValToNative(result);
  }

  /**
   * Get the name of a DAF fund
   */
  async getName(fundAddress: string): Promise<string> {
    const contract = new Contract(fundAddress);

    const result = await this.simulateCall(contract, "get_name");
    return scValToNative(result);
  }

  /**
   * Get grant history for a DAF fund
   */
  async getGrants(fundAddress: string): Promise<any[]> {
    const contract = new Contract(fundAddress);

    const result = await this.simulateCall(contract, "get_grants");
    return scValToNative(result);
  }

  /**
   * Recommend a grant disbursement
   */
  async recommendGrant(
    fundAddress: string,
    tokenAddress: string,
    recipient: string,
    amount: string,
    memo: string
  ): Promise<string> {
    const contract = new Contract(fundAddress);

    const result = await this.simulateCall(
      contract,
      "recommend_grant",
      nativeToScVal(Address.fromString(tokenAddress)),
      nativeToScVal(Address.fromString(recipient)),
      nativeToScVal(amount, { type: "i128" }),
      nativeToScVal(memo, { type: "string" })
    );

    return scValToNative(result);
  }

  /**
   * Get all funds registered in the factory
   */
  async getAllFunds(): Promise<any[]> {
    const contract = new Contract(this.contractId);

    const result = await this.simulateCall(contract, "get_all_funds");
    return scValToNative(result);
  }

  /**
   * Register a new fund in the factory
   */
  async registerFund(
    donorAddress: string,
    fundAddress: string,
    fundName: string
  ): Promise<string> {
    const contract = new Contract(this.contractId);

    const result = await this.simulateCall(
      contract,
      "register_fund",
      nativeToScVal(Address.fromString(donorAddress)),
      nativeToScVal(Address.fromString(fundAddress)),
      nativeToScVal(fundName, { type: "string" })
    );

    return scValToNative(result);
  }

  /**
   * Simulate a contract call
   */
  private async simulateCall(
    contract: Contract,
    method: string,
    ...args: any[]
  ): Promise<xdr.ScVal> {
    // Build the operation
    const operation = contract.call(method, ...args);

    // Create a dummy account for simulation
    const dummyAccount = {
      accountId: () =>
        "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
      sequenceNumber: () => "0",
      incrementSequenceNumber: () => {},
    } as any;

    // Build transaction for simulation
    const transaction = new TransactionBuilder(dummyAccount, {
      fee: "100000",
      networkPassphrase: STELLAR_NETWORK_PASSPHRASE,
    })
      .addOperation(operation as any)
      .setTimeout(30)
      .build();

    // Simulate the transaction
    const response = await this.server.simulateTransaction(transaction as any);

    if (SorobanRpc.Api.isSimulationError(response)) {
      throw new Error(`Simulation failed: ${response.error}`);
    }

    if (!response.result) {
      throw new Error("No result from simulation");
    }

    return response.result.retval;
  }
}

// Factory singleton
let contractService: ContractService | null = null;

export function getContractService(): ContractService {
  if (!contractService) {
    const contractId = process.env.NEXT_PUBLIC_DAF_FACTORY_CONTRACT_ID || "";
    contractService = new ContractService(contractId);
  }
  return contractService;
}

