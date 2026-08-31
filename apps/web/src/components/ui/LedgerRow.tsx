import React from "react";

interface LedgerRowProps {
  date: string;
  description: string;
  amount: string;
  type: "in" | "out";
}

export function LedgerRow({ date, description, amount, type }: LedgerRowProps) {
  return (
    <div className="ledger-row">
      <span className="ledger-row__date">{date}</span>
      <span className="ledger-row__desc">{description}</span>
      <span className={`ledger-row__amount ledger-row__amount--${type}`}>
        {type === "in" ? "+" : "−"}{amount}
      </span>
    </div>
  );
}

