/**
 * Network + contract registry loader.
 *
 * Single source of truth for contract addresses: `networks.json`.
 * Contract IDs are NO LONGER read from env vars — edit networks.json
 * (or run scripts/deploy_contracts.sh, which updates it automatically).
 *
 * The only env var still honored is NEXT_PUBLIC_STELLAR_NETWORK, which
 * selects which network entry is active. On the client, a localStorage
 * override (`endowstellar-network`) takes precedence so testers can
 * switch networks without rebuilding.
 */
import { SorobanRpc, Horizon } from "@stellar/stellar-sdk";
import registry from "./networks.json";

export type NetworkName = keyof typeof registry.networks;

export interface NetworkContracts {
  factory: string;
  nativeToken: string;
  usdcToken: string;
}

export interface NetworkConfig {
  label: string;
  rpcUrl: string;
  horizonUrl: string;
  passphrase: string;
  explorerBase: string;
  contracts: NetworkContracts;
}

const STORAGE_KEY = "endowstellar-network";
const ENV_NETWORK =
  typeof process !== "undefined"
    ? process.env.NEXT_PUBLIC_STELLAR_NETWORK
    : undefined;

function availableNetworks(): string[] {
  return Object.keys(registry.networks);
}

function isKnownNetwork(name: string | undefined | null): name is NetworkName {
  return !!name && name in registry.networks;
}

/** Resolve the active network name: localStorage > env > registry default. */
export function getActiveNetworkName(): NetworkName {
  if (typeof window !== "undefined") {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (isKnownNetwork(stored)) return stored;
    } catch {
      // ignore storage errors (private mode etc.)
    }
  }
  if (isKnownNetwork(ENV_NETWORK)) return ENV_NETWORK;
  const fallback = (registry as { activeNetwork?: string }).activeNetwork;
  if (isKnownNetwork(fallback)) return fallback;
  return "testnet";
}

/** Persist a network switch (client-side only, takes effect immediately). */
export function setActiveNetwork(name: string): void {
  if (!isKnownNetwork(name)) {
    throw new Error(`Unknown network "${name}". Known: ${availableNetworks().join(", ")}`);
  }
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, name);
  }
  // Reset lazy servers so the next getter rebuilds for the new network.
  sorobanServerCache = null;
  horizonServerCache = null;
}

export function getNetworkConfig(name?: string): NetworkConfig {
  const key = isKnownNetwork(name) ? name : getActiveNetworkName();
  return (registry.networks as Record<string, NetworkConfig>)[key];
}

export function getFactoryContractId(name?: string): string {
  return getNetworkConfig(name).contracts.factory || "";
}

export function getNativeTokenContractId(name?: string): string {
  return getNetworkConfig(name).contracts.nativeToken || "";
}

export function getUsdcTokenContractId(name?: string): string {
  return getNetworkConfig(name).contracts.usdcToken || "";
}

export function getRpcUrl(name?: string): string {
  return getNetworkConfig(name).rpcUrl;
}

export function getHorizonUrl(name?: string): string {
  return getNetworkConfig(name).horizonUrl;
}

export function getNetworkPassphrase(name?: string): string {
  return getNetworkConfig(name).passphrase;
}

export function getExplorerBase(name?: string): string {
  const base = getNetworkConfig(name).explorerBase;
  if (base) return base;
  const active = isKnownNetwork(name) ? name : getActiveNetworkName();
  return `https://stellar.expert/explorer/${active}`;
}

// Lazy singletons so a runtime network switch rebuilds clients.
let sorobanServerCache: SorobanRpc.Server | null = null;
let horizonServerCache: Horizon.Server | null = null;
let cachedForNetwork: string | null = null;

export function getSorobanServer(name?: string): SorobanRpc.Server {
  const active = isKnownNetwork(name) ? name : getActiveNetworkName();
  if (!sorobanServerCache || cachedForNetwork !== active) {
    sorobanServerCache = new SorobanRpc.Server(getRpcUrl(active));
    cachedForNetwork = active;
  }
  return sorobanServerCache;
}

export function getHorizonServer(name?: string): Horizon.Server {
  const active = isKnownNetwork(name) ? name : getActiveNetworkName();
  if (!horizonServerCache || cachedForNetwork !== active) {
    horizonServerCache = new Horizon.Server(getHorizonUrl(active));
    cachedForNetwork = active;
  }
  return horizonServerCache;
}

export function listNetworks(): { name: string; label: string }[] {
  return availableNetworks().map((name) => ({
    name,
    label: (registry.networks as Record<string, NetworkConfig>)[name].label,
  }));
}
