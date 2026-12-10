"use client";

import React from "react";
import { Status } from "@/components/ui";
import { WalletButton } from "@/components/layout/WalletButton";

// Step 1: Identify the problem
// The original Navbar has a hardcoded <Status status="pending">Testnet</Status>
// pill. This never changes even when the user switches networks via localStorage.
// Issue #9 requires replacing it with a live, interactive network selector.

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
