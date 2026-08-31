"use client";

import useSWR, { SWRConfiguration } from "swr";
import { ContractService, getContractService } from "@/lib/contracts";
import { sorobanServer, horizonServer, DAFund, Nonprofit } from "@/lib/stellar";
import { useWallet } from "@/lib/WalletContext";

/**
 * Fetcher function for SWR
 */
const fetcher = (fn: () => Promise<any>) => fn();

// ============================================================
// Hooks for Factory Contract
// ============================================================

/**
 * Fetch all registered DAF funds from the factory
 */
export function useAllFunds(config?: SWRConfiguration) {
  const contractService = getContractService();

  return useSWR(
    "all-funds",
    () => contractService.getAllFunds(),
    {
      refreshInterval: 30000, // Poll every 30 seconds
      ...config,
    }
  );
}

// ============================================================
// Hooks for Individual DAF Fund
// ============================================================

/**
 * Fetch donor address for a specific fund
 */
export function useFundDonor(fundAddress: string | null, config?: SWRConfiguration) {
  const contractService = getContractService();

  return useSWR(
    fundAddress ? `fund-donor-${fundAddress}` : null,
    () => contractService.getDonor(fundAddress!),
    {
      refreshInterval: 30000,
      ...config,
    }
  );
}

/**
 * Fetch name for a specific fund
 */
export function useFundName(fundAddress: string | null, config?: SWRConfiguration) {
  const contractService = getContractService();

  return useSWR(
    fundAddress ? `fund-name-${fundAddress}` : null,
    () => contractService.getName(fundAddress!),
    {
      refreshInterval: 30000,
      ...config,
    }
  );
}

/**
 * Fetch grant history for a specific fund
 */
export function useFundGrants(fundAddress: string | null, config?: SWRConfiguration) {
  const contractService = getContractService();

  return useSWR(
    fundAddress ? `fund-grants-${fundAddress}` : null,
    () => contractService.getGrants(fundAddress!),
    {
      refreshInterval: 15000, // Grant history changes more frequently
      ...config,
    }
  );
}

// ============================================================
// Hooks for Account Balances
// ============================================================

/**
 * Fetch XLM balance for an address
 */
export function useXLMBalance(address: string | null, config?: SWRConfiguration) {
  return useSWR(
    address ? `xlm-balance-${address}` : null,
    async () => {
      if (!address) return "0";
      try {
        const account = await horizonServer.loadAccount(address);
        const balance = account.balances.find((b) => b.asset_type === "native");
        return balance?.balance || "0";
      } catch {
        return "0";
      }
    },
    {
      refreshInterval: 15000,
      ...config,
    }
  );
}

/**
 * Fetch all balances for an address
 */
export function useAccountBalances(address: string | null, config?: SWRConfiguration) {
  return useSWR(
    address ? `account-balances-${address}` : null,
    async () => {
      if (!address) return [];
      try {
        const account = await horizonServer.loadAccount(address);
        return account.balances;
      } catch {
        return [];
      }
    },
    {
      refreshInterval: 15000,
      ...config,
    }
  );
}

// ============================================================
// Hooks for User Funds (combined data)
// ============================================================

/**
 * Fetch all data for a user's DAF funds
 * Combines on-chain data with local state
 */
export function useUserFunds(config?: SWRConfiguration) {
  const { address, connected } = useWallet();
  const contractService = getContractService();

  return useSWR(
    connected && address ? `user-funds-${address}` : null,
    async () => {
      if (!connected || !address) return [];

      try {
        // Get all funds from factory
        const allFunds = await contractService.getAllFunds();

        // Filter funds belonging to current user
        const userFunds = allFunds.filter(
          (fund: any) => fund.donor === address
        );

        // Enrich with additional data
        const enrichedFunds: DAFund[] = await Promise.all(
          userFunds.map(async (fund: any) => {
            const [donor, name, grants] = await Promise.all([
              contractService.getDonor(fund.fund_address).catch(() => fund.donor),
              contractService.getName(fund.fund_address).catch(() => fund.fund_name),
              contractService.getGrants(fund.fund_address).catch(() => []),
            ]);

            // Calculate balance from grants (simplified)
            const totalGranted = grants.reduce(
              (sum: number, g: any) => sum + Number(g.amount),
              0
            );

            return {
              id: fund.fund_address,
              name,
              donor,
              balanceXLM: 0, // Would need token contract calls
              balanceUSDC: 0,
              createdAt: new Date().toISOString().split("T")[0],
              grants,
            };
          })
        );

        return enrichedFunds;
      } catch (error) {
        console.error("Failed to fetch user funds:", error);
        return [];
      }
    },
    {
      refreshInterval: 30000,
      ...config,
    }
  );
}

// ============================================================
// Mutation Helpers
// ============================================================

/**
 * Create a new DAF fund
 * This is a mutation - call it directly, not via SWR
 */
export async function createDAFFund(
  donorAddress: string,
  fundName: string,
  signTransaction: (xdr: string) => Promise<string>
): Promise<{ fundAddress: string; txHash: string }> {
  // This would deploy a new DAF contract
  // For now, return mock data
  throw new Error("Contract deployment not yet implemented");
}

/**
 * Recommend a grant
 * This is a mutation - call it directly, not via SWR
 */
export async function recommendGrant(
  fundAddress: string,
  tokenAddress: string,
  recipient: string,
  amount: string,
  memo: string,
  signTransaction: (xdr: string) => Promise<string>
): Promise<{ txHash: string }> {
  const contractService = getContractService();
  const txHash = await contractService.recommendGrant(
    fundAddress,
    tokenAddress,
    recipient,
    amount,
    memo
  );

  return { txHash: String(txHash) };
}

