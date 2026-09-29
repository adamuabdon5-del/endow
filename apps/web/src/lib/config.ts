import {
  getActiveNetworkName,
  getFactoryContractId,
  getNativeTokenContractId,
  getUsdcTokenContractId,
  getRpcUrl,
  getExplorerBase,
} from "./network";
import { isValidStellarAddress } from "./contracts";

export interface ContractConfigStatus {
  factoryConfigured: boolean;
  nativeTokenConfigured: boolean;
  usdcTokenConfigured: boolean;
  fullyConfigured: boolean;
  network: string;
  rpcUrl: string;
  missing: string[];
}

const CONFIG_FILE = "apps/web/src/lib/networks.json";

export function getContractConfig(): ContractConfigStatus {
  const factoryConfigured = isValidStellarAddress(getFactoryContractId());
  const nativeTokenConfigured = isValidStellarAddress(getNativeTokenContractId());
  const usdcTokenConfigured = isValidStellarAddress(getUsdcTokenContractId());

  const missing: string[] = [];
  if (!factoryConfigured) missing.push(`${CONFIG_FILE} → networks.${getActiveNetworkName()}.contracts.factory`);
  if (!nativeTokenConfigured) missing.push(`${CONFIG_FILE} → networks.${getActiveNetworkName()}.contracts.nativeToken`);
  if (!usdcTokenConfigured) missing.push(`${CONFIG_FILE} → networks.${getActiveNetworkName()}.contracts.usdcToken`);

  return {
    factoryConfigured,
    nativeTokenConfigured,
    usdcTokenConfigured,
    fullyConfigured: missing.length === 0,
    network: getActiveNetworkName(),
    rpcUrl: getRpcUrl(),
    missing,
  };
}

export const EXPLORER_TX_URL = (txHash: string) =>
  `${getExplorerBase()}/tx/${txHash}`;

export const EXPLORER_ACCOUNT_URL = (address: string) =>
  `${getExplorerBase()}/account/${address}`;

export const EXPLORER_CONTRACT_URL = (contractId: string) =>
  `${getExplorerBase()}/contract/${contractId}`;
