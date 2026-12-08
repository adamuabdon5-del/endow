"use client";

import useSWR, { SWRConfiguration, mutate as globalMutate } from "swr";
import { getContractService, toStroops, tokenContractId } from "@/lib/contracts";
import { DAFund, FundRole } from "@/lib/stellar";
import { getHorizonServer, getFactoryContractId } from "@/lib/network";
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

export function isFundAdvisor(
  walletAddress: string | null | undefined,
  advisors?: string[],
  donor?: string
): boolean {
  if (!walletAddress) return false;
  if (donor && donor === walletAddress) return true;
  return Array.isArray(advisors) && advisors.includes(walletAddress);
}

export function useFundAdvisors(fundAddress: string | null, config?: SWRConfiguration) {
  const contractService = getContractService();

  return useSWR(
    fundAddress ? `fund-advisors-${fundAddress}` : null,
    () => contractService.getAdvisors(fundAddress!),
    { refreshInterval: 30000, ...config }
  );
}

/**
 * Fund governance settings: multi-sig approval threshold + paused state.
 * Used by the Fund Settings UI so the donor can view/adjust them.
 */
export function useFundSettings(fundAddress: string | null, config?: SWRConfiguration) {
  const contractService = getContractService();

  return useSWR(
    fundAddress ? `fund-settings-${fundAddress}` : null,
    async () => {
      const [requiredApprovals, paused] = await Promise.all([
        contractService.getRequiredApprovals(fundAddress!),
        contractService.isPaused(fundAddress!),
      ]);
      return { requiredApprovals, paused };
    },
    { refreshInterval: 30000, ...config }
  );
}

export function useFundBalances(fundAddress: string | null, config?: SWRConfiguration) {
  const contractService = getContractService();

  return useSWR(
    fundAddress ? `fund-balances-${fundAddress}` : null,
    () => contractService.getFundBalances(fundAddress!),
    { refreshInterval: 15000, ...config }
  );
}

export function useFundDeposits(fundAddress: string | null, config?: SWRConfiguration) {
  const contractService = getContractService();

  return useSWR(
    fundAddress ? `fund-deposits-${fundAddress}` : null,
    () => contractService.getDeposits(fundAddress!),
    { refreshInterval: 15000, ...config }
  );
}

/**
 * Combined fund detail: balances + grants + pending + deposits + advisors.
 * Single hook for fund cards / detail views so page components stay thin.
 */
export function useFundDetails(fundAddress: string | null, config?: SWRConfiguration) {
  const contractService = getContractService();

  return useSWR(
    fundAddress ? `fund-details-${fundAddress}` : null,
    async () => {
      const [balances, grants, deposits, advisors, required, paused] = await Promise.all([
        contractService.getFundBalances(fundAddress!).catch(() => ({ xlm: 0, usdc: 0 })),
        contractService.getGrants(fundAddress!).catch(() => []),
        contractService.getDeposits(fundAddress!).catch(() => []),
        contractService.getAdvisors(fundAddress!).catch(() => []),
        contractService.getRequiredApprovals(fundAddress!).catch(() => 1),
        contractService.isPaused(fundAddress!).catch(() => false),
      ]);
      return { balances, grants, deposits, advisors, required, paused };
    },
    { refreshInterval: 15000, ...config }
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
        const account = await getHorizonServer().loadAccount(address);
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
        const account = await getHorizonServer().loadAccount(address);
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

      if (!getFactoryContractId()) {
        throw new Error(
          "Factory contract not configured. Run scripts/deploy_contracts.sh or set contracts.factory in apps/web/src/lib/networks.json."
        );
      }

      const allFunds = await contractService.getAllFunds();

      const matchingFunds = (
        await Promise.all(
          allFunds.map(async (fund) => {
            const advisors = await contractService
              .getAdvisors(fund.fundAddress)
              .catch(() => (fund.donor === address ? [fund.donor] : []));
            if (!isFundAdvisor(address, advisors, fund.donor)) {
              return null;
            }
            return { fund, advisors };
          })
        )
      ).filter((entry): entry is { fund: (typeof allFunds)[number]; advisors: string[] } => entry !== null);

      const enrichedFunds: DAFund[] = await Promise.all(
        matchingFunds.map(async ({ fund, advisors }) => {
          const [donor, name, grants, balances, deposits] = await Promise.all([
            contractService.getDonor(fund.fundAddress).catch(() => fund.donor),
            contractService.getName(fund.fundAddress).catch(() => fund.fundName),
            contractService.getGrants(fund.fundAddress).catch(() => []),
            contractService.getFundBalances(fund.fundAddress).catch(() => ({ xlm: 0, usdc: 0 })),
            contractService.getDeposits(fund.fundAddress).catch(() => []),
          ]);

          // Annotate the connected wallet's role on this fund so the UI can
          // distinguish primary-donor funds from funds where the wallet was
          // added as a co-advisor by someone else.
          const resolvedDonor = donor || fund.donor;
          const userRole: FundRole =
            resolvedDonor === address ? "Primary Donor" : "Co-Advisor";

          return {
            id: fund.fundAddress,
            name,
            donor: resolvedDonor,
            advisors,
            userRole,
            balanceXLM: balances.xlm,
            balanceUSDC: balances.usdc,
            createdAt: new Date().toISOString().split("T")[0],
            grants,
            deposits,
          };
        })
      );

      return enrichedFunds;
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
  const result = await contractService.recommendGrant(
    callerAddress,
    fundAddress,
    tokenAddress,
    recipient,
    amountStroops,
    memo,
    signTransaction
  );
  await Promise.all([
    globalMutate(`pending-grants-${fundAddress}`),
    globalMutate(`fund-details-${fundAddress}`),
  ]);
  return result;
}

export async function approveGrant(
  callerAddress: string,
  fundAddress: string,
  grantId: number
): Promise<{ txHash: string }> {
  const contractService = getContractService();
  const result = await contractService.approveGrant(
    callerAddress,
    fundAddress,
    grantId,
    signTransaction
  );
  await Promise.all([
    globalMutate(`pending-grants-${fundAddress}`),
    globalMutate(`fund-details-${fundAddress}`),
  ]);
  return result;
}

export async function addAdvisor(
  callerAddress: string,
  fundAddress: string,
  advisorAddress: string
): Promise<{ txHash: string }> {
  const contractService = getContractService();
  const result = await contractService.addAdvisor(
    callerAddress,
    fundAddress,
    advisorAddress,
    signTransaction
  );
  await Promise.all([
    globalMutate(`fund-advisors-${fundAddress}`),
    globalMutate(`fund-details-${fundAddress}`),
  ]);
  return result;
}

export async function removeAdvisor(
  callerAddress: string,
  fundAddress: string,
  advisorAddress: string
): Promise<{ txHash: string }> {
  const contractService = getContractService();
  const result = await contractService.removeAdvisor(
    callerAddress,
    fundAddress,
    advisorAddress,
    signTransaction
  );
  await Promise.all([
    globalMutate(`fund-advisors-${fundAddress}`),
    globalMutate(`fund-details-${fundAddress}`),
  ]);
  return result;
}

/**
 * Update the fund's multi-sig approval threshold (set_required_approvals).
 * Caller must be the fund's primary donor. Threshold is validated
 * client-side to sit within 1..advisors.length before signing.
 */
export async function setRequiredApprovals(
  callerAddress: string,
  fundAddress: string,
  threshold: number
): Promise<{ txHash: string }> {
  const contractService = getContractService();
  const result = await contractService.setRequiredApprovals(
    callerAddress,
    fundAddress,
    threshold,
    signTransaction
  );
  await Promise.all([
    globalMutate(`fund-settings-${fundAddress}`),
    globalMutate(`pending-grants-${fundAddress}`),
    globalMutate(`fund-details-${fundAddress}`),
  ]);
  return result;
}

/**
 * Pause or unpause a fund (set_paused). Caller must be the fund's
 * primary donor. While paused, grant recommendations are blocked.
 */
export async function setPaused(
  callerAddress: string,
  fundAddress: string,
  paused: boolean
): Promise<{ txHash: string }> {
  const contractService = getContractService();
  const result = await contractService.setPaused(
    callerAddress,
    fundAddress,
    paused,
    signTransaction
  );
  await Promise.all([
    globalMutate(`fund-settings-${fundAddress}`),
    globalMutate(`fund-details-${fundAddress}`),
  ]);
  return result;
}
