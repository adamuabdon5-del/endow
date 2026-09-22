/**
 * Freighter Wallet Integration for Stellar
 * 
 * Freighter is a non-custodial Stellar wallet browser extension.
 * API docs: https://docs.freighter.app/docs/guide/usingFreighterWebApp
 */

export interface WalletState {
  connected: boolean;
  address: string;
  network: string;
}

export interface WalletError {
  code: string;
  message: string;
}

/**
 * Check if Freighter is installed
 */
export function isFreighterInstalled(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(
    (window as any).freighter ||
    (window as any).stellar ||
    document.querySelector("[data-freighter]")
  );
}

/**
 * Get Freighter API instance
 */
async function getFreighterApi() {
  // Freighter exposes `window.freighter` after injection
  if (typeof window === "undefined") {
    throw new Error("Window not available");
  }

  // Wait for Freighter to inject (up to 3 seconds)
  const startTime = Date.now();
  while (!(window as any).freighter) {
    if (Date.now() - startTime > 3000) {
      throw new Error("Freighter not detected. Please install Freighter extension.");
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  return (window as any).freighter;
}

/**
 * Connect to Freallet wallet
 * Returns the public address on success
 */
export async function connectWallet(): Promise<string> {
  const freighter = await getFreighterApi();

  try {
    // Request connection permission
    const isAllowed = await freighter.isAllowed();
    if (!isAllowed) {
      await freighter.setAllowed();
    }

    // Get public key
    const publicKey = await freighter.getPublicKey();
    return publicKey;
  } catch (error: any) {
    if (error?.code === "CONNECTION_DENIED") {
      throw new Error("Connection denied. Please approve the request in Freighter.");
    }
    throw new Error(error?.message || "Failed to connect wallet");
  }
}

/**
 * Disconnect wallet (clear session)
 */
export function disconnectWallet(): void {
  // Freighter doesn't have a disconnect method
  // We clear app state instead
}

/**
 * Get current connected address
 */
export async function getConnectedAddress(): Promise<string | null> {
  if (!isFreighterInstalled()) return null;

  try {
    const freighter = await getFreighterApi();
    const isAllowed = await freighter.isAllowed();
    if (!isAllowed) return null;

    return await freighter.getPublicKey();
  } catch {
    return null;
  }
}

/**
 * Sign a transaction with Freighter
 */
export async function signTransaction(
  xdr: string,
  network: string = "TESTNET"
): Promise<string> {
  const freighter = await getFreighterApi();

  try {
    // Support both Freighter API shapes (legacy string network + options object)
    let signed: any;
    try {
      signed = await freighter.signTransaction(xdr, {
        network,
        networkPassphrase:
          network === "TESTNET" || network === "Test SDF Network ; September 2015"
            ? "Test SDF Network ; September 2015"
            : network,
      });
    } catch {
      signed = await freighter.signTransaction(xdr, network);
    }

    return typeof signed === "string" ? signed : signed?.signedTxXdr || signed;
  } catch (error: any) {
    if (error?.code === "SIGNATURE_REJECTED") {
      throw new Error("Transaction rejected by user");
    }
    throw new Error(error?.message || "Failed to sign transaction");
  }
}

/**
 * Get network passphrase from Freighter
 */
export async function getNetwork(): Promise<string> {
  const freighter = await getFreighterApi();
  return await freighter.getNetwork();
}

/**
 * Shorten address for display
 */
export function shortenAddress(address: string, chars: number = 4): string {
  if (!address) return "";
  if (address.length <= chars * 2 + 3) return address;
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

