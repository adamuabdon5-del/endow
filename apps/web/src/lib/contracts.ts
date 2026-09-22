import {
  SorobanRpc,
  xdr,
  Contract,
  Address,
  Account,
  nativeToScVal,
  scValToNative,
  TransactionBuilder,
  Transaction,
  BASE_FEE,
} from "@stellar/stellar-sdk";
import {
  sorobanServer,
  horizonServer,
  STELLAR_NETWORK_PASSPHRASE,
  DAF_FACTORY_CONTRACT_ID,
  NATIVE_TOKEN_CONTRACT_ID,
  USDC_TOKEN_CONTRACT_ID,
} from "./stellar";
import { signTransaction as freighterSign } from "./wallet";

export type SignFn = (xdr: string) => Promise<string>;

export interface FundRecord {
  donor: string;
  fundAddress: string;
  fundName: string;
}

function toAddressScVal(address: string) {
  return nativeToScVal(Address.fromString(address));
}

function toI128ScVal(amount: bigint | string | number) {
  return nativeToScVal(BigInt(amount), { type: "i128" });
}

function toU64ScVal(value: number | bigint) {
  return nativeToScVal(BigInt(value), { type: "u64" });
}

function toU32ScVal(value: number) {
  return nativeToScVal(value, { type: "u32" });
}

function toStringScVal(value: string) {
  return nativeToScVal(value, { type: "string" });
}

function toBytesScVal(bytes: Uint8Array) {
  return xdr.ScVal.scvBytes(Buffer.from(bytes));
}

/** Convert a human-readable token amount to stroops (7 decimals). */
export function toStroops(amount: string | number, decimals = 7): bigint {
  const raw = String(amount).trim();
  if (!raw || Number(raw) <= 0) {
    throw new Error("Amount must be greater than zero");
  }
  const [whole, frac = ""] = raw.split(".");
  const padded = (frac + "0".repeat(decimals)).slice(0, decimals);
  return BigInt(whole || "0") * BigInt(10 ** decimals) + BigInt(padded || "0");
}

export function randomSalt(): Uint8Array {
  const salt = new Uint8Array(32);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(salt);
  } else {
    for (let i = 0; i < 32; i++) salt[i] = Math.floor(Math.random() * 256);
  }
  return salt;
}

export function tokenContractId(asset: "XLM" | "USDC"): string {
  if (asset === "XLM") {
    if (!NATIVE_TOKEN_CONTRACT_ID) {
      throw new Error(
        "NEXT_PUBLIC_NATIVE_TOKEN_CONTRACT_ID is not set. Deploy/configure the native SAC first."
      );
    }
    return NATIVE_TOKEN_CONTRACT_ID;
  }
  if (!USDC_TOKEN_CONTRACT_ID) {
    throw new Error(
      "NEXT_PUBLIC_USDC_TOKEN_CONTRACT_ID is not set. Configure the USDC SAC address."
    );
  }
  return USDC_TOKEN_CONTRACT_ID;
}

function parseFundTuple(raw: unknown): FundRecord {
  if (Array.isArray(raw) && raw.length >= 3) {
    return {
      donor: String(raw[0]),
      fundAddress: String(raw[1]),
      fundName: String(raw[2]),
    };
  }
  const obj = raw as Record<string, string>;
  return {
    donor: String(obj.donor ?? obj[0]),
    fundAddress: String(obj.fund_address ?? obj.fundAddress ?? obj[1]),
    fundName: String(obj.fund_name ?? obj.fundName ?? obj[2]),
  };
}

/**
 * Service for interacting with EndowStellar smart contracts
 */
export class ContractService {
  private server: SorobanRpc.Server;
  private factoryId: string;

  constructor(factoryId: string = DAF_FACTORY_CONTRACT_ID) {
    this.server = sorobanServer;
    this.factoryId = factoryId;
  }

  requireFactory(): string {
    if (!this.factoryId) {
      throw new Error(
        "NEXT_PUBLIC_DAF_FACTORY_CONTRACT_ID is not set. Deploy the factory first."
      );
    }
    return this.factoryId;
  }

  // ============================================================
  // Transaction pipeline
  // ============================================================

  /**
   * Simulate a read-only contract call (no signature required).
   */
  async simulateCall(
    contractId: string,
    method: string,
    ...args: xdr.ScVal[]
  ): Promise<xdr.ScVal> {
    const contract = new Contract(contractId);
    const operation = contract.call(method, ...args);

    const dummyAccount = new Account(
      "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
      "0"
    );

    const transaction = new TransactionBuilder(dummyAccount, {
      fee: BASE_FEE,
      networkPassphrase: STELLAR_NETWORK_PASSPHRASE,
    })
      .addOperation(operation)
      .setTimeout(30)
      .build();

    const response = await this.server.simulateTransaction(transaction);

    if (SorobanRpc.Api.isSimulationError(response)) {
      throw new Error(`Simulation failed: ${response.error}`);
    }
    if (!response.result) {
      throw new Error("No result from simulation");
    }
    return response.result.retval;
  }

  /**
   * Build, simulate, sign (Freighter), submit, and poll a contract invocation.
   */
  async invoke(
    sourceAddress: string,
    contractId: string,
    method: string,
    args: xdr.ScVal[],
    sign: SignFn = freighterSign
  ): Promise<{ txHash: string; result: unknown }> {
    const accountResponse = await horizonServer.loadAccount(sourceAddress);
    const account = new Account(sourceAddress, accountResponse.sequence);

    const contract = new Contract(contractId);
    const transaction = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: STELLAR_NETWORK_PASSPHRASE,
    })
      .addOperation(contract.call(method, ...args))
      .setTimeout(180)
      .build();

    const simulated = await this.server.simulateTransaction(transaction);
    if (SorobanRpc.Api.isSimulationError(simulated)) {
      throw new Error(`Simulation failed: ${simulated.error}`);
    }
    if (SorobanRpc.Api.isSimulationRestore(simulated)) {
      throw new Error(
        "Account/contract state needs restore before this call. Try again shortly."
      );
    }

    const prepared = SorobanRpc.assembleTransaction(
      transaction,
      simulated
    ).build();

    const signedXdr = await sign(prepared.toXDR());
    const signedTx = new Transaction(signedXdr, STELLAR_NETWORK_PASSPHRASE);

    const sendResponse = await this.server.sendTransaction(signedTx);
    if (sendResponse.status === "ERROR") {
      throw new Error(
        `Submit failed: ${JSON.stringify(sendResponse.errorResult) || sendResponse.status}`
      );
    }

    const txHash = sendResponse.hash;
    const result = await this.pollTransaction(txHash);

    let retval: unknown = null;
    if (
      simulated.result?.retval &&
      !SorobanRpc.Api.isSimulationError(simulated)
    ) {
      try {
        retval = scValToNative(simulated.result.retval);
      } catch {
        retval = null;
      }
    }

    // Prefer on-chain return if available from getTransaction meta is complex;
    // simulation retval is fine for create_fund address when auth succeeds.
    if (result.status === "SUCCESS" && result.returnValue) {
      try {
        retval = scValToNative(result.returnValue);
      } catch {
        // keep simulated retval
      }
    }

    return { txHash, result: retval };
  }

  private async pollTransaction(
    hash: string,
    attempts = 30
  ): Promise<SorobanRpc.Api.GetSuccessfulTransactionResponse> {
    for (let i = 0; i < attempts; i++) {
      const tx = await this.server.getTransaction(hash);
      if (tx.status === SorobanRpc.Api.GetTransactionStatus.SUCCESS) {
        return tx as SorobanRpc.Api.GetSuccessfulTransactionResponse;
      }
      if (tx.status === SorobanRpc.Api.GetTransactionStatus.FAILED) {
        throw new Error(`Transaction failed on-chain: ${hash}`);
      }
      await new Promise((r) => setTimeout(r, 2000));
    }
    throw new Error(`Timed out waiting for transaction ${hash}`);
  }

  // ============================================================
  // DAF Factory
  // ============================================================

  async getAllFunds(): Promise<FundRecord[]> {
    const factory = this.requireFactory();
    const result = await this.simulateCall(factory, "get_all_funds");
    const native = scValToNative(result) as unknown[];
    return (native || []).map(parseFundTuple);
  }

  async getFundsByDonor(donorAddress: string): Promise<FundRecord[]> {
    const factory = this.requireFactory();
    const result = await this.simulateCall(
      factory,
      "get_funds_by_donor",
      toAddressScVal(donorAddress)
    );
    const native = scValToNative(result) as unknown[];
    return (native || []).map(parseFundTuple);
  }

  async registerFund(
    donorAddress: string,
    fundAddress: string,
    fundName: string,
    sign?: SignFn
  ): Promise<{ txHash: string }> {
    const factory = this.requireFactory();
    const { txHash } = await this.invoke(
      donorAddress,
      factory,
      "register_fund",
      [
        toAddressScVal(donorAddress),
        toAddressScVal(fundAddress),
        toStringScVal(fundName),
      ],
      sign
    );
    return { txHash };
  }

  /**
   * Deploy + init + register a new DAF via the factory.
   * Requires admin to have called set_fund_wasm_hash first.
   */
  async createFund(
    donorAddress: string,
    fundName: string,
    sign?: SignFn,
    salt: Uint8Array = randomSalt()
  ): Promise<{ fundAddress: string; txHash: string }> {
    const factory = this.requireFactory();
    const { txHash, result } = await this.invoke(
      donorAddress,
      factory,
      "create_fund",
      [toAddressScVal(donorAddress), toStringScVal(fundName), toBytesScVal(salt)],
      sign
    );

    const fundAddress =
      typeof result === "string"
        ? result
        : result != null
          ? String(result)
          : "";

    if (!fundAddress) {
      throw new Error(
        `Fund created (tx ${txHash}) but address could not be parsed from result`
      );
    }

    return { fundAddress, txHash };
  }

  // ============================================================
  // DAF Fund reads
  // ============================================================

  async getDonor(fundAddress: string): Promise<string> {
    const result = await this.simulateCall(fundAddress, "get_donor");
    return String(scValToNative(result));
  }

  async getName(fundAddress: string): Promise<string> {
    const result = await this.simulateCall(fundAddress, "get_name");
    return String(scValToNative(result));
  }

  async getAdvisors(fundAddress: string): Promise<string[]> {
    const result = await this.simulateCall(fundAddress, "get_advisors");
    return (scValToNative(result) as string[]) || [];
  }

  async getRequiredApprovals(fundAddress: string): Promise<number> {
    const result = await this.simulateCall(fundAddress, "get_required_approvals");
    return Number(scValToNative(result));
  }

  async isPaused(fundAddress: string): Promise<boolean> {
    const result = await this.simulateCall(fundAddress, "is_paused");
    return Boolean(scValToNative(result));
  }

  async getDeposits(fundAddress: string): Promise<any[]> {
    const result = await this.simulateCall(fundAddress, "get_deposits");
    return (scValToNative(result) as any[]) || [];
  }

  async getGrants(fundAddress: string): Promise<any[]> {
    const result = await this.simulateCall(fundAddress, "get_grants");
    return (scValToNative(result) as any[]) || [];
  }

  async getPendingGrants(fundAddress: string): Promise<any[]> {
    const result = await this.simulateCall(fundAddress, "get_pending_grants");
    return (scValToNative(result) as any[]) || [];
  }

  // ============================================================
  // DAF Fund mutations (match new contract signatures)
  // ============================================================

  async addAdvisor(
    callerAddress: string,
    fundAddress: string,
    advisorAddress: string,
    sign?: SignFn
  ): Promise<{ txHash: string }> {
    const { txHash } = await this.invoke(
      callerAddress,
      fundAddress,
      "add_advisor",
      [toAddressScVal(advisorAddress)],
      sign
    );
    return { txHash };
  }

  async removeAdvisor(
    callerAddress: string,
    fundAddress: string,
    advisorAddress: string,
    sign?: SignFn
  ): Promise<{ txHash: string }> {
    const { txHash } = await this.invoke(
      callerAddress,
      fundAddress,
      "remove_advisor",
      [toAddressScVal(advisorAddress)],
      sign
    );
    return { txHash };
  }

  async setRequiredApprovals(
    callerAddress: string,
    fundAddress: string,
    threshold: number,
    sign?: SignFn
  ): Promise<{ txHash: string }> {
    const { txHash } = await this.invoke(
      callerAddress,
      fundAddress,
      "set_required_approvals",
      [toU32ScVal(threshold)],
      sign
    );
    return { txHash };
  }

  async setPaused(
    callerAddress: string,
    fundAddress: string,
    paused: boolean,
    sign?: SignFn
  ): Promise<{ txHash: string }> {
    const { txHash } = await this.invoke(
      callerAddress,
      fundAddress,
      "set_paused",
      [nativeToScVal(paused, { type: "bool" })],
      sign
    );
    return { txHash };
  }

  async deposit(
    fromAddress: string,
    fundAddress: string,
    tokenAddress: string,
    amountStroops: bigint | string,
    sign?: SignFn
  ): Promise<{ txHash: string }> {
    const { txHash } = await this.invoke(
      fromAddress,
      fundAddress,
      "deposit",
      [
        toAddressScVal(fromAddress),
        toAddressScVal(tokenAddress),
        toI128ScVal(amountStroops),
      ],
      sign
    );
    return { txHash };
  }

  async recommendGrant(
    callerAddress: string,
    fundAddress: string,
    tokenAddress: string,
    recipient: string,
    amountStroops: bigint | string,
    memo: string,
    sign?: SignFn
  ): Promise<{ grantId: number; txHash: string }> {
    const { txHash, result } = await this.invoke(
      callerAddress,
      fundAddress,
      "recommend_grant",
      [
        toAddressScVal(callerAddress),
        toAddressScVal(tokenAddress),
        toAddressScVal(recipient),
        toI128ScVal(amountStroops),
        toStringScVal(memo),
      ],
      sign
    );
    return { grantId: Number(result ?? 0), txHash };
  }

  async approveGrant(
    callerAddress: string,
    fundAddress: string,
    grantId: number,
    sign?: SignFn
  ): Promise<{ txHash: string }> {
    const { txHash } = await this.invoke(
      callerAddress,
      fundAddress,
      "approve_grant",
      [toAddressScVal(callerAddress), toU64ScVal(grantId)],
      sign
    );
    return { txHash };
  }
}

let contractService: ContractService | null = null;

export function getContractService(): ContractService {
  if (!contractService) {
    contractService = new ContractService();
  }
  return contractService;
}
