"use client";

import React, { useState } from "react";
import { Modal, Button, Status } from "@/components/ui";
import { Loader2, ShieldCheck, Send } from "lucide-react";

interface PendingGrant {
  id: number;
  recipient: string;
  amount: string;
  token: string;
  memo: string;
  approvals: number;
  required: number;
  createdAt: string;
}

interface PendingGrantsProps {
  isOpen: boolean;
  onClose: () => void;
  fundName: string;
  isAdvisor: boolean;
}

export function PendingGrants({
  isOpen,
  onClose,
  fundName,
  isAdvisor = false,
}: PendingGrantsProps) {
  const [approving, setApproving] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Mock pending grants
  const [pendingGrants, setPendingGrants] = useState<PendingGrant[]>([
    {
      id: 1,
      recipient: "GCLN1...OCEAN",
      amount: "500",
      token: "USDC",
      memo: "Annual clean water initiative support",
      approvals: 1,
      required: 2,
      createdAt: "2026-08-25",
    },
    {
      id: 2,
      recipient: "GBSDF1...EDUCATE",
      amount: "1,200",
      token: "XLM",
      memo: "Tech scholarship program Q3",
      approvals: 1,
      required: 2,
      createdAt: "2026-08-26",
    },
  ]);

  const handleApprove = async (grantId: number) => {
    setApproving(grantId);
    setError(null);
    setSuccess(null);

    try {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      setSuccess(`Grant ${grantId} approved!`);

      setPendingGrants((prev) =>
        prev.map((g) =>
          g.id === grantId ? { ...g, approvals: g.approvals + 1 } : g
        )
      );
    } catch (err: any) {
      setError(err.message || "Failed to approve grant");
    } finally {
      setApproving(null);
    }
  };

  const isFullyApproved = (grant: PendingGrant) =>
    grant.approvals >= grant.required;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        onClose();
        setError(null);
        setSuccess(null);
      }}
      title="Pending Grant Recommendations"
      subtitle={`Awaiting co-signer approval in ${fundName}`}
    >
      <div style={{ marginBottom: "var(--space-lg)" }}>
        {pendingGrants.length === 0 ? (
          <p
            className="text-muted"
            style={{ textAlign: "center", padding: "var(--space-xl) 0" }}
          >
            No pending grants.
          </p>
        ) : (
          pendingGrants.map((grant) => (
            <div
              key={grant.id}
              style={{
                padding: "var(--space-md)",
                marginBottom: "var(--space-md)",
                background:
                  isFullyApproved(grant)
                    ? "var(--verified-bg)"
                    : "var(--pending-bg)",
                borderRadius: "var(--radius-sm)",
                border: "1px solid",
                borderColor: isFullyApproved(grant)
                  ? "rgba(127, 179, 163, 0.3)"
                  : "rgba(192, 138, 62, 0.3)",
              }}
            >
              <div
                className="flex justify-between items-start"
                style={{ marginBottom: "var(--space-sm)" }}
              >
                <div>
                  <h4
                    style={{
                      fontSize: "1rem",
                      fontWeight: 600,
                      marginBottom: "var(--space-xs)",
                    }}
                  >
                    Grant #{grant.id}
                  </h4>
                  <p className="text-dim" style={{ fontSize: "0.85rem" }}>
                    Created {grant.createdAt}
                  </p>
                </div>

                <Status status={isFullyApproved(grant) ? "verified" : "pending"}>
                  {isFullyApproved(grant)
                    ? "Ready to Execute"
                    : `Approval ${grant.approvals}/${grant.required}`}
                </Status>
              </div>

              {/* Grant details */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "var(--space-sm)",
                  marginBottom: "var(--space-md)",
                  fontSize: "0.85rem",
                }}
              >
                <div>
                  <span className="text-muted">Recipient:</span>
                  <span style={{ color: "var(--text-main)" }}>
                    {" "}
                    {grant.recipient}
                  </span>
                </div>
                <div>
                  <span className="text-muted">Amount:</span>
                  <span
                    className={
                      grant.token === "XLM" ? "text-brass" : "text-verdigris"
                    }
                  >
                    {" "}
                    {grant.amount} {grant.token}
                  </span>
                </div>
              </div>

              {/* Memo */}
              {grant.memo && (
                <p
                  className="text-dim"
                  style={{ fontSize: "0.8rem", marginBottom: "var(--space-md)" }}
                >
                  {grant.memo}
                </p>
              )}

              {/* Action */}
              {isAdvisor && !isFullyApproved(grant) && (
                <Button
                  variant="primary"
                  style={{ width: "100%", justifyContent: "center" }}
                  onClick={() => handleApprove(grant.id)}
                  disabled={approving === grant.id}
                >
                  {approving === grant.id ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <ShieldCheck size={16} />
                  )}
                  {approving === grant.id ? "Approving..." : "Approve Grant"}
                </Button>
              )}

              {isFullyApproved(grant) && (
                <Button
                  variant="secondary"
                  style={{
                    width: "100%",
                    color: "var(--verified-text)",
                    justifyContent: "center",
                  }}
                >
                  <Send size={16} />
                  Executing on chain...
                </Button>
              )}
            </div>
          ))
        )}
      </div>

      {/* Status messages */}
      {error && (
        <Status status="error" style={{ marginBottom: "var(--space-md)" }}>
          {error}
        </Status>
      )}
      {success && (
        <Status status="verified" style={{ marginBottom: "var(--space-md)" }}>
          {success}
        </Status>
      )}

      <Button variant="secondary" onClick={onClose} className="w-full">
        Close
      </Button>
    </Modal>
  );
}

