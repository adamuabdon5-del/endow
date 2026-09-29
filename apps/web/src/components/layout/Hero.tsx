"use client";

import React from "react";
import { PlusCircle, Building2 } from "lucide-react";
import { Button, Constellation } from "@/components/ui";
import { useWallet } from "@/lib/WalletContext";

interface HeroProps {
  onCreateFund: () => void;
  onExplore: () => void;
}

export function Hero({ onCreateFund, onExplore }: HeroProps) {
  const { connected } = useWallet();

  return (
    <section className="hero" style={{ marginBottom: "var(--space-3xl)" }}>
      <h1
        style={{
          fontSize: "clamp(2rem, 5vw, 2.75rem)",
          fontWeight: 600,
          lineHeight: 1.15,
          marginBottom: "var(--space-md)",
          maxWidth: "600px",
        }}
      >
        Give with permanence.
      </h1>
      <p
        style={{
          color: "var(--text-muted)",
          fontSize: "1.05rem",
          lineHeight: 1.6,
          maxWidth: "520px",
          marginBottom: "var(--space-xl)",
        }}
      >
        Tax-deductible donor-advised funds on Stellar. Deposit XLM or USDC,
        grow your impact, and disburse grants to 501(c)(3) charities with
        instant finality.
      </p>

      <div style={{ margin: "var(--space-xl) 0" }} aria-hidden="true">
        <Constellation />
      </div>

      <div className="flex gap-md hero__actions">
        <Button variant="primary" onClick={onCreateFund} disabled={!connected}>
          <PlusCircle size={18} aria-hidden="true" />
          Start a DAF Fund
        </Button>
        <Button variant="secondary" onClick={onExplore}>
          <Building2 size={18} aria-hidden="true" />
          Explore Nonprofits
        </Button>
      </div>

      {!connected && (
        <p className="text-dim" style={{ marginTop: "var(--space-md)", fontSize: "0.85rem" }}>
          Connect your wallet to create a DAF fund or recommend grants.
        </p>
      )}
    </section>
  );
}
