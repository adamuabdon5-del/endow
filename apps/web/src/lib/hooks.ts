"use client";

import useSWR, { SWRConfiguration, mutate as globalMutate } from "swr";
import { getContractService, toStroops, tokenContractId } from "@/lib/contracts";
import { horizonServer, DAFund } from "@/lib/stellar";
import { useWallet } from "@/lib/WalletContext";
import { signTransaction } from "@/lib/wallet";

// ============================================================
// Hooks for Factory Contract
// ============================================================

export function useAllFunds(config?: SWRConfiguration) {
  const contractService = getContractService();

  return useSWR("all-funds", () => contractService.getAllFunds(), {
    refreshInterval: 30000,
    ...config,
  });
}

export function useFundDonor(fundAddress: string | null, config?: SWRConfiguration) {
  const contractService = getContractService();

  return useSWR(
    fundAddress ? `fund-donor-${fundAddress}` : null,
    () => contractService.getDonor(fundAddress!),
    { refreshInterval: 30000, ...config }
  );
}

export function useFundName(fundAddress: string | null, config?: SWRConfiguration) {
  const contractService = getContractService();

  return useSWR(
    fundAddress ? `fund-name-${fundAddress}` : null,
    () => contractService.getName(fundAddress!),
    { refreshInterval: 30000, ...config }
  );
}

export function useFundGrants(fundAddress: string | null, config?: SWRConfiguration) {
  const contractService = getContractService();

  return useSWR(
    fundAddress ? `fund-grants-${fundAddress}` : null,
    () => contractService.getGrants(fundAddress!),
    { refreshInterval: 15000, ...config }
  );
}

export function usePendingGrants(fundAddress: string | null, config?: SWRConfiguration) {
  const contractService = getContractService();

  return useSWR(
    fundAddress ? `pending-grants-${fundAddress}` : null,
    async () => {
      const [pending, required] = await Promise.all([
        contractService.getPendingGrants(fundAddress!),
        contractService.getRequiredApprovals(fundAddress!),
      ]);
      return { pending, required };
    },
    { refreshInterval: 15000, ...config }
  );
}

export function useFundAdvisors(fundAddress: string | null, config?: SWRConfiguration) {
  const contractService = getContractService();

  return useSWR(
    fundAddress ? `fund-advisors-${fundAddress}` : null,
    () => contractService.getAdvisors(fundAddress!),
    { refreshInterval: 30000, ...config }
  );
}

// ============================================================
// Hooks for Account Balances
// ============================================================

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
    { refreshInterval: 15000, ...config }
  );
}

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
    { refreshInterval: 15000, ...config }
  );
}

// ============================================================
// Hooks for User Funds
// ============================================================

export function useUserFunds(config?: SWRConfiguration) {
  const { address, connected } = useWallet();
  const contractService = getContractService();

  return useSWR(
    connected && address ? `user-funds-${address}` : null,
    async () => {
      if (!connected || !address) return [];

      try {
        const userFunds = await contractService.getFundsByDonor(address);

        const enrichedFunds: DAFund[] = await Promise.all(
          userFunds.map(async (fund) => {
            const [donor, name, grants] = await Promise.all([
              contractService.getDonor(fund.fundAddress).catch(() => fund.donor),
              contractService.getName(fund.fundAddress).catch(() => fund.fundName),
              contractService.getGrants(fund.fundAddress).catch(() => []),
            ]);

            return {
              id: fund.fundAddress,
              name,
              donor,
              balanceXLM: 0,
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
    { refreshInterval: 30000, ...config }
  );
}

export function refreshUserFunds(address: string) {
  return globalMutate(`user-funds-${address}`);
}

// ============================================================
// Mutation Helpers
// ============================================================

export async function createDAFFund(
  donorAddress: string,
  fundName: string
): Promise<{ fundAddress: string; txHash: string }> {
  const contractService = getContractService();
  return contractService.createFund(donorAddress, fundName, signTransaction);
}

export async function depositToFund(
  fromAddress: string,
  fundAddress: string,
  asset: "XLM" | "USDC",
  amount: string
): Promise<{ txHash: string }> {
  const contractService = getContractService();
  const tokenAddress = tokenContractId(asset);
  const amountStroops = toStroops(amount);
  return contractService.deposit(
    fromAddress,
    fundAddress,
    tokenAddress,
    amountStroops,
    signTransaction
  );
}

export async function recommendGrant(
  callerAddress: string,
  fundAddress: string,
  recipient: string,
  amount: string,
  memo: string,
  asset: "XLM" | "USDC" = "XLM"
): Promise<{ grantId: number; txHash: string }> {
  const contractService = getContractService();
  const tokenAddress = tokenContractId(asset);
  const amountStroops = toStroops(amount);
  return contractService.recommendGrant(
    callerAddress,
    fundAddress,
    tokenAddress,
    recipient,
    amountStroops,
    memo,
    signTransaction
  );
}

export async function approveGrant(
  callerAddress: string,
  fundAddress: string,
  grantId: number
): Promise<{ txHash: string }> {
  const contractService = getContractService();
  return contractService.approveGrant(
    callerAddress,
    fundAddress,
    grantId,
    signTransaction
  );
}

export async function addAdvisor(
  callerAddress: string,
  fundAddress: string,
  advisorAddress: string
): Promise<{ txHash: string }> {
  const contractService = getContractService();
  return contractService.addAdvisor(
    callerAddress,
    fundAddress,
    advisorAddress,
    signTransaction
  );
}

export async function removeAdvisor(
  callerAddress: string,
  fundAddress: string,
  advisorAddress: string
): Promise<{ txHash: string }> {
  const contractService = getContractService();
  return contractService.removeAdvisor(
    callerAddress,
    fundAddress,
    advisorAddress,
    signTransaction
  );
}
