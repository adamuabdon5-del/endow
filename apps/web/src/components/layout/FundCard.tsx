"use client";

import React from "react";
import { Crown, HeartHandshake, Users, Clock } from "lucide-react";
import { Button, Card, Status } from "@/components/ui";
import { useFundDetails, isFundAdvisor } from "@/lib/hooks";
import { useWallet } from "@/lib/WalletContext";
import { shortenAddress } from "@/lib/wallet";
import type { DAFund } from "@/lib/stellar";

interface FundCardProps {
  fund: DAFund;
  isOwner: boolean;
  onDeposit: () => void;
  onManageAdvisors: () => void;
  onRecommendGrant: () => void;
  onReviewGrants: () => void;
}

export function FundCard({ fund, isOwner, onDeposit, onManageAdvisors, onRecommendGrant, onReviewGrants }: FundCardProps) {
  const { connected, address } = useWallet();
  const { data: details } = useFundDetails(fund.id);

  const advisors = details?.advisors ?? fund.advisors;
  const isPrimaryDonor = Boolean(
    connected && address && (fund.donor === address || fund.userRole === "Primary Donor")
  );
  const isAdvisor = Boolean(
    connected && (isOwner || isFundAdvisor(address, advisors, fund.donor))
  );

  const xlm = details?.balances.xlm ?? fund.balanceXLM;
  const usdc = details?.balances.usdc ?? fund.balanceUSDC;
  const pendingCount = details
    ? details.grants.filter((g: any) => Number(g.approvals ?? 0) < (details.required ?? 1)).length
    : null;
  const paused = details?.paused ?? false;

  return (
    <Card className="w-full fund-card" style={{ padding: "var(--space-lg)", marginBottom: "var(--space-md)" }}>
      <div className="flex justify-between items-center" style={{ marginBottom: "var(--space-md)" }}>
        <div>
          <h3 style={{ fontSize: "1.05rem", fontWeight: 600 }}>{fund.name}</h3>
          <span className="text-dim" style={{ fontSize: "0.85rem" }} title={fund.donor}>
            Advisor: {shortenAddress(fund.donor, 4)}
          </span>
          {connected && (
            <div
              className="flex items-center gap-sm"
              style={{ marginTop: "var(--space-xs)" }}
              title={
                isPrimaryDonor
                  ? "You created this fund and are its primary donor."
                  : "You were added as a co-advisor on this fund by its primary donor."
              }
            >
              <Crown
                size={13}
                aria-hidden="true"
                className={isPrimaryDonor ? "text-brass" : "text-dim"}
                fill={isPrimaryDonor ? "currentColor" : "none"}
              />
              <span
                className={isPrimaryDonor ? "text-brass" : "text-verdigris"}
                style={{ fontSize: "0.78rem", fontWeight: 600, letterSpacing: "0.02em" }}
              >
                {isPrimaryDonor ? "You are the Primary Donor" : `You are a Co-Advisor${!isPrimaryDonor && fund.donor ? ` · ${shortenAddress(fund.donor, 4)}` : ""}`}
              </span>
            </div>
          )}
        </div>
        <Status status={paused ? "error" : "verified"}>{paused ? "Paused" : "Active DAF"}</Status>
      </div>

      {pendingCount !== null && pendingCount > 0 && (
        <div className="flex items-center gap-sm" style={{ marginBottom: "var(--space-md)" }}>
          <Clock size={14} className="text-dim" aria-hidden="true" />
          <span className="text-dim" style={{ fontSize: "0.8rem" }}>
            {pendingCount} pending grant{pendingCount !== 1 ? "s" : ""}
            {details ? ` · ${details.required} approval${details.required !== 1 ? "s" : ""} required` : ""}
          </span>
        </div>
      )}

      <div
        style={{
          background: "var(--bg-main)",
          padding: "var(--space-md)",
          borderRadius: "var(--radius-sm)",
          marginBottom: "var(--space-md)",
        }}
      >
        <div className="flex justify-between" style={{ marginBottom: "var(--space-xs)" }}>
          <span className="text-muted" style={{ fontSize: "0.85rem" }}>XLM Balance</span>
          <strong className="text-brass ledger-row__amount">{xlm.toLocaleString()} XLM</strong>
        </div>
        <div className="flex justify-between">
          <span className="text-muted" style={{ fontSize: "0.85rem" }}>USDC Balance</span>
          <strong className="text-verdigris ledger-row__amount">${usdc.toLocaleString()} USDC</strong>
        </div>
      </div>

      <div className="flex gap-sm fund-card__actions">
        <Button variant="secondary" className="w-full" style={{ justifyContent: "center" }} onClick={onDeposit}>
          Deposit Assets
        </Button>
        <Button variant="protocol" className="w-full" style={{ justifyContent: "center" }} onClick={onManageAdvisors}>
          <Users size={16} aria-hidden="true" />
          Advisors &amp; Settings
        </Button>
        <Button variant="primary" className="w-full" style={{ justifyContent: "center" }} onClick={onRecommendGrant} disabled={paused}>
          <HeartHandshake size={16} aria-hidden="true" />
          Recommend Grant
        </Button>
      </div>

      {isAdvisor && (
        <Button
          variant="secondary"
          style={{ width: "100%", marginTop: "var(--space-sm)", justifyContent: "center" }}
          onClick={onReviewGrants}
        >
          <Clock size={16} aria-hidden="true" />
          Review Pending Grants
        </Button>
      )}
    </Card>
  );
}
