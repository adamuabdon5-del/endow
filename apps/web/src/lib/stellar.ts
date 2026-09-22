import { SorobanRpc, Horizon } from "@stellar/stellar-sdk";

export const STELLAR_NETWORK = process.env.NEXT_PUBLIC_STELLAR_NETWORK || "testnet";
export const STELLAR_RPC_URL =
  process.env.NEXT_PUBLIC_STELLAR_RPC_URL || "https://soroban-testnet.stellar.org:443";
export const STELLAR_NETWORK_PASSPHRASE =
  process.env.NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE ||
  "Test SDF Network ; September 2015";

export const DAF_FACTORY_CONTRACT_ID =
  process.env.NEXT_PUBLIC_DAF_FACTORY_CONTRACT_ID || "";

/** Native XLM Stellar Asset Contract (SAC) on the target network */
export const NATIVE_TOKEN_CONTRACT_ID =
  process.env.NEXT_PUBLIC_NATIVE_TOKEN_CONTRACT_ID || "";

/** USDC (or other SEP-41) token contract ID */
export const USDC_TOKEN_CONTRACT_ID =
  process.env.NEXT_PUBLIC_USDC_TOKEN_CONTRACT_ID || "";

export const sorobanServer = new SorobanRpc.Server(STELLAR_RPC_URL);
export const horizonServer = new Horizon.Server(
  "https://horizon-testnet.stellar.org"
);

/**
 * Interface representing a Donor-Advised Fund
 */
export interface DAFund {
  id: string;
  name: string;
  donor: string;
  balanceXLM: number;
  balanceUSDC: number;
  createdAt: string;
  grants?: any[];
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
