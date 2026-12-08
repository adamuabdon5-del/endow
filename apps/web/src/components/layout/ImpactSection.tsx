"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { Card, LedgerRow, LedgerSkeleton } from "@/components/ui";
import { useWallet } from "@/lib/WalletContext";
import { useAccountBalances } from "@/lib/hooks";
import type { DAFund } from "@/lib/stellar";
import { fromStroops } from "@/lib/contracts";
import { resolveAssetSymbol } from "@/lib/network";

interface ImpactSectionProps {
  funds: DAFund[];
}

function formatDate(ts: number | string): string {
  if (!ts) return "—";
  const ms = Number(ts) > 1e12 ? Number(ts) : Number(ts) * 1000;
  if (!ms || Number.isNaN(ms)) return "—";
  return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function ImpactSection({ funds }: ImpactSectionProps) {
  const { connected, address } = useWallet();
  const { data: balances, isLoading: balancesLoading } = useAccountBalances(connected ? address : null);

  const xlmBalance = balances?.find((b: any) => b.asset_type === "native")?.balance || "0";

  // Aggregate on-chain activity across funds (deposits + grants)
  const activity = React.useMemo(() => {
    const rows: { ts: number; date: string; description: string; amount: string; type: "in" | "out" }[] = [];
    for (const f of funds) {
      for (const d of f.deposits ?? []) {
        rows.push({
          ts: Number(d.timestamp ?? d.created_at ?? 0),
          date: formatDate(d.timestamp ?? d.created_at ?? 0),
          description: `Deposit → ${f.name}`,
          amount: `${fromStroops(d.amount ?? 0).toLocaleString()} ${resolveAssetSymbol(d.token_address)}`,
          type: "in",
        });
      }
      for (const g of f.grants ?? []) {
        const executed = Boolean(g.executed);
        rows.push({
          ts: Number(g.created_at ?? 0),
          date: formatDate(g.created_at ?? 0),
          description: `${g.memo ? String(g.memo).slice(0, 42) : `Grant #${g.id}`} · ${executed ? "executed" : "pending approval"}`,
          amount: `${fromStroops(g.amount ?? 0).toLocaleString()} ${resolveAssetSymbol(g.token_address)}`,
          type: "out",
        });
      }
    }
    return rows.sort((a, b) => b.ts - a.ts).slice(0, 6);
  }, [funds]);

  const totalXlm = funds.reduce((s, f) => s + (f.balanceXLM || 0), 0);
  const totalUsdc = funds.reduce((s, f) => s + (f.balanceUSDC || 0), 0);
  const executedGrants = funds
    .flatMap((f) => f.grants ?? [])
    .filter((g) => Boolean(g.executed)).length;

  return (
    <section aria-labelledby="impact-heading">
      <h2 id="impact-heading" style={{ fontSize: "1.15rem", fontWeight: 600, marginBottom: "var(--space-lg)" }}>
        Philanthropic Impact
      </h2>

      <Card className="w-full" style={{ padding: "var(--space-lg)" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "var(--space-lg)",
            marginBottom: "var(--space-lg)",
          }}
        >
          <div>
            <span className="text-muted" style={{ fontSize: "0.85rem", display: "block" }}>
              Total in Funds
            </span>
            <span className="text-verdigris" style={{ fontSize: "1.5rem", fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>
              {totalXlm.toLocaleString()} XLM
            </span>
            <span className="text-muted" style={{ fontSize: "0.85rem", display: "block", marginTop: "4px" }}>
              ${totalUsdc.toLocaleString()} USDC · {executedGrants} executed grants
            </span>
          </div>
          <div>
            <span className="text-muted" style={{ fontSize: "0.85rem", display: "block" }}>
              Funds
            </span>
            <span style={{ fontSize: "1.5rem", fontWeight: 500, color: "var(--text-main)", fontVariantNumeric: "tabular-nums" }}>
              {funds.length}
            </span>
          </div>
        </div>

        {connected && (
          <div style={{ borderTop: "1px solid var(--border-hairline)", paddingTop: "var(--space-md)", marginBottom: "var(--space-md)" }}>
            <span className="text-muted" style={{ fontSize: "0.85rem", display: "block" }}>
              Wallet Balance
            </span>
            <span className="text-brass" style={{ fontSize: "1.25rem", fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>
              {balancesLoading ? <Loader2 size={16} className="animate-spin" aria-label="Loading balance" /> : `${Number(xlmBalance).toLocaleString()} XLM`}
            </span>
          </div>
        )}

        <div style={{ borderTop: "1px solid var(--border-hairline)", paddingTop: "var(--space-md)" }}>
          <h4 style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--text-muted)", marginBottom: "var(--space-md)" }}>
            Recent Activity
          </h4>
          {activity.length === 0 ? (
            funds.length === 0 ? (
              <LedgerSkeleton rows={3} />
            ) : (
              <p className="text-dim" style={{ fontSize: "0.85rem" }}>
                No on-chain deposits or grants yet for these funds.
              </p>
            )
          ) : (
            activity.map((row, i) => (
              <LedgerRow key={`${row.ts}-${i}`} date={row.date} description={row.description} amount={row.amount} type={row.type} />
            ))
          )}
        </div>
      </Card>
    </section>
  );
}
