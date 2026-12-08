"use client";

import React, { useState } from "react";
import { Modal, Button, Status } from "@/components/ui";
import { Loader2, ShieldCheck, Send, CheckCircle2 } from "lucide-react";
import { useWallet } from "@/lib/WalletContext";
import { usePendingGrants, useFundAdvisors, isFundAdvisor, approveGrant } from "@/lib/hooks";
import { shortenAddress } from "@/lib/wallet";
import { fromStroops } from "@/lib/contracts";
import { resolveAssetSymbol } from "@/lib/network";

interface PendingGrantsProps {
  isOpen: boolean;
  onClose: () => void;
  fundName: string;
  fundAddress: string;
  isAdvisor: boolean;
  onSuccess?: () => void;
}

export function PendingGrants({
  isOpen,
  onClose,
  fundName,
  fundAddress,
  isAdvisor = false,
  onSuccess,
}: PendingGrantsProps) {
  const { address, connected } = useWallet();
  const { data, error: loadError, isLoading, mutate } = usePendingGrants(
    isOpen ? fundAddress : null
  );
  const { data: advisors } = useFundAdvisors(isOpen ? fundAddress : null);
  const [approving, setApproving] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const pendingGrants = data?.pending ?? [];
  const required = data?.required ?? 1;
  const authorizedAdvisor = Boolean(
    connected &&
      address &&
      (advisors !== undefined ? isFundAdvisor(address, advisors) : isAdvisor)
  );

  const handleApprove = async (grantId: number) => {
    if (!connected || !address) {
      setError("Please connect your wallet first");
      return;
    }

    const targetGrant = pendingGrants.find((g: any) => Number(g.id) === grantId);
    const targetApprovers: string[] = Array.isArray(targetGrant?.approvers)
      ? targetGrant.approvers.map(String)
      : [];
    if (targetApprovers.includes(address)) {
      setError("You have already approved this grant");
      return;
    }

    setApproving(grantId);
    setError(null);
    setSuccess(null);

    try {
      const { txHash } = await approveGrant(address, fundAddress, grantId);
      setSuccess(`Grant ${grantId} approved (tx ${txHash.slice(0, 8)}…)`);
      await mutate();
      onSuccess?.();
    } catch (err: any) {
      setError(err.message || "Failed to approve grant");
    } finally {
      setApproving(null);
    }
  };

  const isFullyApproved = (approvals: number) => approvals >= required;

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
        {isLoading && (
          <p className="text-muted" style={{ textAlign: "center" }}>
            <Loader2 size={16} className="animate-spin" /> Loading pending grants…
          </p>
        )}

        {loadError && (
          <Status status="error" style={{ marginBottom: "var(--space-md)" }}>
            Failed to load pending grants
          </Status>
        )}

        {!isLoading && pendingGrants.length === 0 ? (
          <p
            className="text-muted"
            style={{ textAlign: "center", padding: "var(--space-xl) 0" }}
          >
            No pending grants.
          </p>
        ) : (
          pendingGrants.map((grant: any) => {
            const approvals = Number(grant.approvals ?? 0);
            const id = Number(grant.id);
            const fullyApproved = isFullyApproved(approvals);
            const approvers: string[] = Array.isArray(grant.approvers)
              ? grant.approvers.map(String)
              : [];
            const hasApproved = Boolean(connected && address && approvers.includes(address));

            return (
              <div
                key={id}
                style={{
                  padding: "var(--space-md)",
                  marginBottom: "var(--space-md)",
                  background: fullyApproved
                    ? "var(--verified-bg)"
                    : "var(--pending-bg)",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid",
                  borderColor: fullyApproved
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
                      Grant #{id}
                    </h4>
                    <p className="text-dim" style={{ fontSize: "0.85rem" }}>
                      {grant.created_at
                        ? new Date(Number(grant.created_at) * 1000).toLocaleDateString()
                        : "—"}
                    </p>
                  </div>

                  <Status status={fullyApproved ? "verified" : "pending"}>
                    {fullyApproved
                      ? "Executed / Ready"
                      : `Approval ${approvals}/${required}`}
                  </Status>
                </div>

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
                      {shortenAddress(String(grant.recipient || ""), 4)}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted">Amount:</span>
                    <span className="text-brass">
                      {" "}
                      {fromStroops(grant.amount ?? 0).toLocaleString()}{" "}
                      {resolveAssetSymbol(grant.token_address)}
                    </span>
                  </div>
                </div>

                {grant.memo && (
                  <p
                    className="text-dim"
                    style={{ fontSize: "0.8rem", marginBottom: "var(--space-md)" }}
                  >
                    {String(grant.memo)}
                  </p>
                )}

                {approvers.length > 0 && (
                  <p
                    className="text-dim"
                    style={{ fontSize: "0.75rem", marginBottom: "var(--space-md)" }}
                  >
                    Approved by:{" "}
                    {approvers
                      .map((approver) =>
                        approver === address
                          ? `${shortenAddress(approver, 4)} (you)`
                          : shortenAddress(approver, 4)
                      )
                      .join(", ")}
                  </p>
                )}

                {authorizedAdvisor && !fullyApproved && !hasApproved && (
                  <Button
                    variant="primary"
                    style={{ width: "100%", justifyContent: "center" }}
                    onClick={() => handleApprove(id)}
                    disabled={approving === id}
                  >
                    {approving === id ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <ShieldCheck size={16} />
                    )}
                    {approving === id ? "Approving..." : "Approve Grant"}
                  </Button>
                )}

                {authorizedAdvisor && !fullyApproved && hasApproved && (
                  <Button
                    variant="secondary"
                    style={{
                      width: "100%",
                      color: "var(--verified-text)",
                      justifyContent: "center",
                    }}
                    disabled
                  >
                    <CheckCircle2 size={16} aria-hidden="true" />
                    Already approved by you
                  </Button>
                )}

                {!authorizedAdvisor && !fullyApproved && (
                  <p className="text-dim" style={{ fontSize: "0.8rem", textAlign: "center" }}>
                    Only authorized fund advisors can approve this grant.
                  </p>
                )}

                {fullyApproved && (
                  <Button
                    variant="secondary"
                    style={{
                      width: "100%",
                      color: "var(--verified-text)",
                      justifyContent: "center",
                    }}
                    disabled
                  >
                    <Send size={16} />
                    Threshold reached
                  </Button>
                )}
              </div>
            );
          })
        )}
      </div>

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
