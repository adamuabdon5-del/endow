"use client";

import React, { useState } from "react";
import { Modal, Button, Status } from "@/components/ui";
import { Loader2, Trash2, Users, ShieldCheck } from "lucide-react";
import { useWallet } from "@/lib/WalletContext";
import { useFundAdvisors, addAdvisor, removeAdvisor } from "@/lib/hooks";

interface ManageAdvisorsProps {
  isOpen: boolean;
  onClose: () => void;
  fundName: string;
  fundId: string;
  isDonor: boolean;
  onSuccess?: () => void;
}

export function ManageAdvisors({
  isOpen,
  onClose,
  fundName,
  fundId,
  isDonor = false,
  onSuccess,
}: ManageAdvisorsProps) {
  const { address, connected } = useWallet();
  const {
    data: advisors = [],
    error: loadError,
    isLoading,
    mutate,
  } = useFundAdvisors(isOpen ? fundId : null);

  const [newAdvisorAddress, setNewAdvisorAddress] = useState("");
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleAddAdvisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connected || !address) {
      setError("Please connect your wallet first");
      return;
    }
    if (!newAdvisorAddress.trim()) return;

    if (!newAdvisorAddress.startsWith("G") || newAdvisorAddress.length !== 56) {
      setError("Please enter a valid 56-character Stellar address starting with G");
      return;
    }

    setSubmitting("add");
    setError(null);
    setSuccess(null);

    try {
      await addAdvisor(address, fundId, newAdvisorAddress.trim());
      setSuccess(`Added ${newAdvisorAddress.slice(0, 8)}… as co-advisor`);
      setNewAdvisorAddress("");
      await mutate();
      onSuccess?.();
    } catch (err: any) {
      setError(err.message || "Failed to add advisor");
    } finally {
      setSubmitting(null);
    }
  };

  const handleRemoveAdvisor = async (advisor: string) => {
    if (!connected || !address) {
      setError("Please connect your wallet first");
      return;
    }

    setSubmitting(advisor);
    setError(null);
    setSuccess(null);

    try {
      await removeAdvisor(address, fundId, advisor);
      setSuccess(`Removed ${advisor.slice(0, 8)}… as co-advisor`);
      await mutate();
      onSuccess?.();
    } catch (err: any) {
      setError(err.message || "Failed to remove advisor");
    } finally {
      setSubmitting(null);
    }
  };

  const primaryDonor = advisors[0];

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        onClose();
        setError(null);
        setSuccess(null);
        setNewAdvisorAddress("");
      }}
      title="Manage Co-Advisors"
      subtitle={`Advisors for: ${fundName}`}
    >
      <div style={{ marginBottom: "var(--space-lg)" }}>
        <h4
          style={{
            fontSize: "0.85rem",
            fontWeight: 500,
            color: "var(--text-muted)",
            marginBottom: "var(--space-sm)",
            display: "flex",
            alignItems: "center",
            gap: "var(--space-xs)",
          }}
        >
          <Users size={14} />
          {isLoading ? "…" : advisors.length} Co-Advisor
          {advisors.length !== 1 ? "s" : ""}
        </h4>

        {loadError && (
          <Status status="error" style={{ marginBottom: "var(--space-md)" }}>
            Failed to load advisors
          </Status>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-xs)" }}>
          {advisors.map((advisor) => (
            <div
              key={advisor}
              className="flex justify-between items-center"
              style={{
                padding: "var(--space-sm) var(--space-md)",
                background: "var(--bg-main)",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              <div className="flex items-center gap-sm">
                <ShieldCheck size={14} className="text-verdigris" />
                <span style={{ fontSize: "0.9rem", fontFamily: "monospace" }}>
                  {advisor.slice(0, 8)}…{advisor.slice(-4)}
                  {advisor === primaryDonor ? " (donor)" : ""}
                </span>
              </div>

              {isDonor && advisor !== primaryDonor && (
                <Button
                  variant="secondary"
                  onClick={() => handleRemoveAdvisor(advisor)}
                  disabled={submitting === advisor}
                  style={{ padding: "4px 12px", fontSize: "0.75rem" }}
                >
                  {submitting === advisor ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <Trash2 size={12} />
                  )}
                  Remove
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>

      {isDonor && (
        <form onSubmit={handleAddAdvisor}>
          <div style={{ marginBottom: "var(--space-md)" }}>
            <label
              style={{
                display: "block",
                fontSize: "0.85rem",
                color: "var(--text-muted)",
                marginBottom: "var(--space-sm)",
              }}
            >
              Add Co-Advisor Address
            </label>
            <input
              type="text"
              placeholder="e.g. GABC1234…XYZ"
              value={newAdvisorAddress}
              onChange={(e) => setNewAdvisorAddress(e.target.value)}
              className="input"
              disabled={submitting === "add"}
              required
            />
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

          <div className="flex gap-sm" style={{ justifyContent: "flex-end" }}>
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={submitting !== null}
            >
              Close
            </Button>
            <Button type="submit" variant="primary" disabled={submitting !== null}>
              {submitting === "add" && <Loader2 size={16} className="animate-spin" />}
              Add Advisor
            </Button>
          </div>
        </form>
      )}

      {!isDonor && (
        <p className="text-dim" style={{ fontSize: "0.85rem" }}>
          Only the primary donor can add or remove co-advisors.
        </p>
      )}
    </Modal>
  );
}
