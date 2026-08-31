"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  connectWallet,
  disconnectWallet,
  getConnectedAddress,
  shortenAddress,
  isFreighterInstalled,
} from "./wallet";

interface WalletContextType {
  connected: boolean;
  address: string;
  shortAddress: string;
  connecting: boolean;
  error: string | null;
  freighterInstalled: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  clearError: () => void;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [connected, setConnected] = useState(false);
  const [address, setAddress] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [freighterInstalled, setFreighterInstalled] = useState(false);

  // Check if Freighter is installed on mount
  useEffect(() => {
    const installed = isFreighterInstalled();
    setFreighterInstalled(installed);

    // Auto-connect if previously connected
    if (installed) {
      getConnectedAddress().then((addr) => {
        if (addr) {
          setAddress(addr);
          setConnected(true);
        }
      });
    }
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    setError(null);

    try {
      const publicKey = await connectWallet();
      setAddress(publicKey);
      setConnected(true);
    } catch (err: any) {
      setError(err.message || "Failed to connect wallet");
      setConnected(false);
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    disconnectWallet();
    setAddress("");
    setConnected(false);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const shortAddress = shortenAddress(address);

  return (
    <WalletContext.Provider
      value={{
        connected,
        address,
        shortAddress,
        connecting,
        error,
        freighterInstalled,
        connect,
        disconnect,
        clearError,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error("useWallet must be used within a WalletProvider");
  }
  return context;
}

