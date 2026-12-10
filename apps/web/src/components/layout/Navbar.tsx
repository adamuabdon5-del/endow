"use client";

import React from "react";
import { Status } from "@/components/ui";
import { WalletButton } from "@/components/layout/WalletButton";

// Step 2: Plan — import the three network utilities we need from network.ts:
//   listNetworks()        → array of { name, label } for all entries in networks.json
//   getActiveNetworkName() → reads localStorage > env > json default
//   setActiveNetwork()    → writes localStorage, resets SDK singleton caches
// These will replace the hardcoded "Testnet" string.

export function Navbar() {
  return (
    <nav
      className="navbar"
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "var(--space-lg) 0",
        borderBottom: "1px solid var(--border-hairline)",
        marginBottom: "var(--space-3xl)",
      }}
    >
      <div className="flex items-center gap-md">
        <span
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 600,
            fontSize: "1.2rem",
            color: "var(--text-main)",
          }}
        >
          EndowStellar
        </span>
      </div>

      <div className="flex items-center gap-md">
        <Status status="pending">Testnet</Status>
        <WalletButton />
      </div>
    </nav>
  );
}
