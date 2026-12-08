"use client";

import React from "react";
import { PlusCircle, RefreshCw, Wallet } from "lucide-react";
import { Button, Card, Status, EmptyState, ConfigBanner, FundCardSkeleton } from "@/components/ui";
import { FundCard } from "@/components/layout/FundCard";
import { useWallet } from "@/lib/WalletContext";
import type { DAFund } from "@/lib/stellar";

interface FundsSectionProps {
  funds: DAFund[];
  isLoading: boolean;
  error: unknown;
  configMissing: string[];
  configNetwork: string;
  onRefresh: () => void;
  onCreate: () => void;
  onDeposit: (fund: DAFund) => void;
  onManageAdvisors: (fund: DAFund) => void;
  onRecommendGrant: (fund: DAFund) => void;
  onReviewGrants: (fund: DAFund) => void;
}

export function FundsSection({
  funds,
  isLoading,
  error,
  configMissing,
  configNetwork,
  onRefresh,
  onCreate,
  onDeposit,
  onManageAdvisors,
  onRecommendGrant,
  onReviewGrants,
}: FundsSectionProps) {
  const { connected, address } = useWallet();
  const notConfigured = configMissing.length > 0;

  // Primary-donor funds first, co-advised funds after.
  const sortedFunds = React.useMemo(
    () =>
      [...funds].sort((a, b) => {
        const aPrimary = a.userRole === "Primary Donor" || a.donor === address;
        const bPrimary = b.userRole === "Primary Donor" || b.donor === address;
        if (aPrimary === bPrimary) return 0;
        return aPrimary ? -1 : 1;
      }),
    [funds, address]
  );

  return (
    <section aria-labelledby="funds-heading">
      <div className="flex justify-between items-center" style={{ marginBottom: "var(--space-lg)" }}>
        <h2 id="funds-heading" style={{ fontSize: "1.15rem", fontWeight: 600 }}>
          Your Donor-Advised Funds
        </h2>
        <div className="flex gap-sm">
          <Button
            variant="secondary"
            onClick={onRefresh}
            disabled={isLoading}
            aria-label="Refresh funds"
            style={{ padding: "8px 12px", fontSize: "0.85rem" }}
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} aria-hidden="true" />
          </Button>
          <Button
            variant="secondary"
            onClick={onCreate}
            disabled={!connected || notConfigured}
            style={{ padding: "8px 16px", fontSize: "0.85rem" }}
          >
            <PlusCircle size={14} aria-hidden="true" />
            New Fund
          </Button>
        </div>
      </div>

      {notConfigured && <ConfigBanner missing={configMissing} network={configNetwork} />}

      {isLoading && (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-md)" }}>
          <FundCardSkeleton />
          <FundCardSkeleton />
        </div>
      )}

      {!isLoading && Boolean(error) && (
        <Card className="w-full" style={{ padding: "var(--space-xl)", textAlign: "center" }}>
          <Status status="error" style={{ marginBottom: "var(--space-md)" }}>
            {error instanceof Error ? error.message : "Failed to load funds"}
          </Status>
          <div>
            <Button variant="secondary" onClick={onRefresh}>
              <RefreshCw size={16} aria-hidden="true" />
              Retry
            </Button>
          </div>
        </Card>
      )}

      {!isLoading && !error && funds.length === 0 && (
        <Card className="w-full" style={{ padding: "var(--space-xl)" }}>
          <EmptyState
            title={connected ? "No DAF funds yet" : "Connect to view your funds"}
            description={
              notConfigured
                ? "Contract addresses are not configured. Deploy contracts and set env vars first."
                : connected
                  ? "Create your first donor-advised fund to start giving on Stellar."
                  : "Connect your Freighter wallet to load on-chain funds."
            }
            actionLabel={connected && !notConfigured ? "Create Your First Fund" : undefined}
            onAction={connected && !notConfigured ? onCreate : undefined}
            icon={<Wallet size={28} aria-hidden="true" />}
          />
        </Card>
      )}

      {!isLoading && !error && sortedFunds.length > 0 && sortedFunds.map((fund) => (
        <FundCard
          key={fund.id}
          fund={fund}
          isOwner={Boolean(connected && address && fund.donor === address)}
          onDeposit={() => onDeposit(fund)}
          onManageAdvisors={() => onManageAdvisors(fund)}
          onRecommendGrant={() => onRecommendGrant(fund)}
          onReviewGrants={() => onReviewGrants(fund)}
        />
      ))}
    </section>
  );
}
