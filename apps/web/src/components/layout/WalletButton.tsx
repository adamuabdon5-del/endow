"use client";

import React from "react";
import { Wallet, Loader2 } from "lucide-react";
import { useWallet } from "@/lib/WalletContext";
import { Status } from "@/components/ui";

export function WalletButton() {
  const { connected, address, shortAddress, connecting, error, freighterInstalled, connect, disconnect } =
    useWallet();

  const handleClick = () => {
    if (connected) {
      disconnect();
    } else {
      connect();
    }
  };

  if (!freighterInstalled) {
    return (
      <a
        href="https://www.freighter.app/"
        target="_blank"
        rel="noopener noreferrer"
        className="btn-protocol"
        style={{ fontSize: "0.9rem", padding: "10px 18px" }}
      >
        <Wallet size={16} />
        Install Freighter
      </a>
    );
  }

  return (
    <div className="flex gap-sm items-center">
      {connecting && (
        <Loader2 size={16} className="text-verdigris" style={{ animation: "spin 1s linear infinite" }} />
      )}
      {error && (
        <Status status="error" style={{ fontSize: "0.75rem" }}>
          {error}
        </Status>
      )}
      <button
        onClick={handleClick}
        className={connected ? "btn-secondary" : "btn-protocol"}
        style={{ fontSize: "0.9rem", padding: "10px 18px" }}
        disabled={connecting}
      >
        <Wallet size={16} />
        {connected ? shortAddress : "Connect Wallet"}
      </button>
    </div>
  );
}

