/**
 * Backwards-compatible re-exports over the JSON network registry.
 *
 * Contract addresses now live in `networks.json` (see `./network.ts`).
 * These getters/proxies stay live across network switches — prefer the
 * `get*` functions from `./network` in new code over the const snapshots.
 */
import {
  getActiveNetworkName,
  getFactoryContractId,
  getHorizonServer,
  getHorizonUrl,
  getNativeTokenContractId,
  getNetworkPassphrase,
  getRpcUrl,
  getSorobanServer,
  getUsdcTokenContractId,
} from "./network";

export const STELLAR_NETWORK: string = getActiveNetworkName();
export const STELLAR_RPC_URL: string = getRpcUrl();
export const STELLAR_NETWORK_PASSPHRASE: string = getNetworkPassphrase();

export const DAF_FACTORY_CONTRACT_ID: string = getFactoryContractId();

/** Native XLM Stellar Asset Contract (SAC) on the target network */
export const NATIVE_TOKEN_CONTRACT_ID: string = getNativeTokenContractId();

/** USDC (or other SEP-41) token contract ID */
export const USDC_TOKEN_CONTRACT_ID: string = getUsdcTokenContractId();

export const HORIZON_URL: string = getHorizonUrl();

export const sorobanServer = getSorobanServer();
export const horizonServer = getHorizonServer();

export {
  getActiveNetworkName,
  getFactoryContractId,
  getHorizonServer,
  getNativeTokenContractId,
  getNetworkPassphrase,
  getRpcUrl,
  getSorobanServer,
  getUsdcTokenContractId,
} from "./network";

/** Role of the connected wallet relative to a fund. */
export type FundRole = "Primary Donor" | "Co-Advisor";

/**
 * Interface representing a Donor-Advised Fund
 */
export interface DAFund {
  id: string;
  name: string;
  donor: string;
  advisors?: string[];
  /** Role of the connected wallet for this fund (set by useUserFunds). */
  userRole?: FundRole;
  balanceXLM: number;
  balanceUSDC: number;
  createdAt: string;
  grants?: any[];
  deposits?: any[];
}

/**
 * Interface representing a nonprofit recipient
 */
export interface Nonprofit {
  id: string;
  name: string;
  category: string;
  stellarAddress: string;
  description: string;
  verified501c3: boolean;
}

// Mock non-profit database for demonstration.
// Replace stellarAddress values with real G... addresses before sending grants.
export const MOCK_NONPROFITS: Nonprofit[] = [
  {
    id: "org-1",
    name: "Stellar Education Foundation",
    category: "Education & Literacy",
    stellarAddress: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
    description:
      "Empowering underserved global communities through open blockchain literacy and tech scholarships.",
    verified501c3: true,
  },
  {
    id: "org-2",
    name: "Clean Ocean Action",
    category: "Environment & Wildlife",
    stellarAddress: "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
    description:
      "Removing plastics and protecting coastal ecosystems using transparent, auditable grant tracking.",
    verified501c3: true,
  },
  {
    id: "org-3",
    name: "Global Relief Initiative",
    category: "Humanitarian Aid",
    stellarAddress: "GDQNY3P67TNH92F5NNWTDUB6CJVV3NGNPAVGIVGYESTLHPQU3AAEG3P6",
    description:
      "Rapid disaster response and medical supplies delivery with instant sub-second payout finality.",
    verified501c3: true,
  },
];
