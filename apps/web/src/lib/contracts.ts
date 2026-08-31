import {
  SorobanRpc,
  xdr,
  Contract,
  Address,
  nativeToScVal,
  scValToNative,
  TransactionBuilder,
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

  // ============================================================
  // DAF Factory Functions
  // ============================================================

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

  // ============================================================
  // DAF Fund Functions
  // ============================================================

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
   * Get all advisors for a fund (multi-sig)
   */
  async getAdvisors(fundAddress: string): Promise<string[]> {
    const contract = new Contract(fundAddress);
    const result = await this.simulateCall(contract, "get_advisors");
    return scValToNative(result);
  }

  /**
   * Get required approvals threshold
   */
  async getRequiredApprovals(fundAddress: string): Promise<number> {
    const contract = new Contract(fundAddress);
    const result = await this.simulateCall(contract, "get_required_approvals");
    return Number(scValToNative(result));
  }

  /**
   * Add a co-advisor to the fund
   */
  async addAdvisor(fundAddress: string, advisorAddress: string): Promise<void> {
    const contract = new Contract(fundAddress);
    await this.simulateCall(
      contract,
      "add_advisor",
      nativeToScVal(Address.fromString(advisorAddress))
    );
  }

  /**
   * Remove a co-advisor from the fund
   */
  async removeAdvisor(fundAddress: string, advisorAddress: string): Promise<void> {
    const contract = new Contract(fundAddress);
    await this.simulateCall(
      contract,
      "remove_advisor",
      nativeToScVal(Address.fromString(advisorAddress))
    );
  }

  /**
   * Set required approvals threshold
   */
  async setRequiredApprovals(fundAddress: string, threshold: number): Promise<void> {
    const contract = new Contract(fundAddress);
    await this.simulateCall(
      contract,
      "set_required_approvals",
      nativeToScVal(threshold, { type: "u32" })
    );
  }

  /**
   * Deposit assets into a DAF fund
   */
  async deposit(fundAddress: string, tokenAddress: string, amount: string): Promise<void> {
    const contract = new Contract(fundAddress);
    await this.simulateCall(
      contract,
      "deposit",
      nativeToScVal(Address.fromString(tokenAddress)),
      nativeToScVal(amount, { type: "i128" })
    );
  }

  /**
   * Get deposit history for a fund
   */
  async getDeposits(fundAddress: string): Promise<any[]> {
    const contract = new Contract(fundAddress);
    const result = await this.simulateCall(contract, "get_deposits");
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
   * Get pending grants for a fund
   */
  async getPendingGrants(fundAddress: string): Promise<any[]> {
    const contract = new Contract(fundAddress);
    const result = await this.simulateCall(contract, "get_pending_grants");
    return scValToNative(result);
  }

  /**
   * Recommend a grant disbursement (creates pending grant)
   */
  async recommendGrant(
    fundAddress: string,
    tokenAddress: string,
    recipient: string,
    amount: string,
    memo: string
  ): Promise<number> {
    const contract = new Contract(fundAddress);
    const result = await this.simulateCall(
      contract,
      "recommend_grant",
      nativeToScVal(Address.fromString(tokenAddress)),
      nativeToScVal(Address.fromString(recipient)),
      nativeToScVal(amount, { type: "i128" }),
      nativeToScVal(memo, { type: "string" })
    );
    return Number(scValToNative(result));
  }

  /**
   * Approve a pending grant (multi-sig)
   */
  async approveGrant(fundAddress: string, grantId: number): Promise<void> {
    const contract = new Contract(fundAddress);
    await this.simulateCall(
      contract,
      "approve_grant",
      nativeToScVal(grantId, { type: "u64" })
    );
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
      sequenceNumber: () => 0,
      incrementSequenceNumber: () => {},
    } as any;

    // Build transaction for simulation
    const transaction = new TransactionBuilder(dummyAccount, {
      fee: "1000",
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

