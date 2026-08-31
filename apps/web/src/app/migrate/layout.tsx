"use client";

import React from "react";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button, Card, Status } from "@/components/ui";
import { Constellation } from "@/components/ui";
import { WalletButton } from "@/components/layout/WalletButton";
import MigrationWizard from "./page";

export default function MigrateLayout() {
  return (
    <main
      style={{
        maxWidth: "1100px",
        margin: "0 auto",
        padding: "0 var(--space-lg) var(--space-3xl)",
      }}
    >
      {/* Navigation */}
      <nav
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
          <Link href="/" passHref>
            <Button variant="secondary" style={{ padding: "8px 12px", fontSize: "0.8rem" }}>
              <ArrowLeft size={14} />
              Back
            </Button>
          </Link>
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

      {/* Hero */}
      <section style={{ marginBottom: "var(--space-3xl)" }}>
        <h1
          style={{
            fontSize: "2.25rem",
            fontWeight: 600,
            lineHeight: 1.15,
            marginBottom: "var(--space-md)",
          }}
        >
          Migrate Your Legacy DAF
        </h1>
        <p
          className="text-muted"
          style={{
            fontSize: "1.05rem",
            lineHeight: 1.6,
            maxWidth: "520px",
            marginBottom: "var(--space-xl)",
          }}
        >
          Import your donor-advised fund from Fidelity Charitable or Schwab
          Charitable. Review your historical grants and deposits, then execute
          the migration on-chain with instant finality.
        </p>

        {/* Constellation - signature motif */}
        <div style={{ marginBottom: "var(--space-xl)" }}>
          <Constellation />
        </div>
      </section>

      {/* Migration Wizard */}
      <MigrationWizard />

      {/* Migration Benefits */}
      <section style={{ marginTop: "var(--space-3xl)" }}>
        <h2
          style={{
            fontSize: "1.4rem",
            fontWeight: 600,
            marginBottom: "var(--space-lg)",
          }}
        >
          Why Migrate to EndowStellar?
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "var(--space-md)",
          }}
        >
          <Card style={{ padding: "var(--space-lg)" }}>
            <h3
              style={{
                fontSize: "1rem",
                fontWeight: 600,
                marginBottom: "var(--space-sm)",
                color: "var(--text-brass)",
              }}
            >
              Near-Zero Fees
            </h3>
            <p className="text-dim" style={{ fontSize: "0.85rem" }}>
              Stellar network fees are fractions of a cent, not dollars.
            </p>
          </Card>
          <Card style={{ padding: "var(--space-lg)" }}>
            <h3
              style={{
                fontSize: "1rem",
                fontWeight: 600,
                marginBottom: "var(--space-sm)",
                color: "var(--verdigris)",
              }}
            >
              Instant Finality
            </h3>
            <p className="text-dim" style={{ fontSize: "0.85rem" }}>
              3-5 second transaction finality on Stellar.
            </p>
          </Card>
          <Card style={{ padding: "var(--space-lg)" }}>
            <h3
              style={{
                fontSize: "1rem",
                fontWeight: 600,
                marginBottom: "var(--space-sm)",
                color: "var(--text-brass)",
              }}
            >
              Full Transparency
            </h3>
            <p className="text-dim" style={{ fontSize: "0.85rem" }}>
              All grants and deposits are on-chain and auditable.
            </p>
          </Card>
          <Card style={{ padding: "var(--space-lg)" }}>
            <h3
              style={{
                fontSize: "1rem",
                fontWeight: 600,
                marginBottom: "var(--space-sm)",
                color: "var(--verdigris)",
              }}
            >
              No Account Minimums
            </h3>
            <p className="text-dim" style={{ fontSize: "0.85rem" }}>
              Start with any amount — no minimum balance required.
            </p>
          </Card>
        </div>
      </section>
    </main>
  );
}

