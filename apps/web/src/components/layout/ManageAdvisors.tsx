"use client";

import React, { useEffect, useState } from "react";
import { Modal, Button, Status, useToast } from "@/components/ui";
import { Loader2, Trash2, Users, ShieldCheck, SlidersHorizontal, Pause, Play } from "lucide-react";
import { useWallet } from "@/lib/WalletContext";
import {
  useFundAdvisors,
  useFundSettings,
  addAdvisor,
  removeAdvisor,
  setRequiredApprovals,
  setPaused,
} from "@/lib/hooks";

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
  const toast = useToast();
  const {
    data: advisors = [],
    error: loadError,
    isLoading,
    mutate: mutateAdvisors,
  } = useFundAdvisors(isOpen ? fundId : null);
  const {
    data: settings,
    mutate: mutateSettings,
  } = useFundSettings(isOpen ? fundId : null);

  const requiredApprovals = settings?.requiredApprovals;
  const fundPaused = settings?.paused ?? false;

  const [newAdvisorAddress, setNewAdvisorAddress] = useState("");
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Fund Settings state
  const [threshold, setThreshold] = useState<number>(1);
  const [confirmPause, setConfirmPause] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  // Keep the local threshold input in sync with on-chain state.
  useEffect(() => {
    if (settings && !submitting) {
      setThreshold(settings.requiredApprovals);
    }
  }, [settings?.requiredApprovals]);

  useEffect(() => {
    if (!isOpen) {
      setConfirmPause(false);
      setSettingsError(null);
    }
  }, [isOpen]);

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
      await mutateAdvisors();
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
      await mutateAdvisors();
      onSuccess?.();
    } catch (err: any) {
      setError(err.message || "Failed to remove advisor");
    } finally {
      setSubmitting(null);
    }
  };

  const handleSaveThreshold = async () => {
    if (!connected || !address) {
      setSettingsError("Please connect your wallet first");
      return;
    }

    // Client-side validation: 1 <= threshold <= advisors.length
    if (!Number.isInteger(threshold) || threshold < 1 || threshold > advisors.length) {
      setSettingsError(
        `Approval threshold must be between 1 and ${advisors.length || 1} (the number of advisors)`
      );
      return;
    }
    if (threshold === requiredApprovals) {
      setSettingsError("Threshold is already set to this value");
      return;
    }

    setSubmitting("threshold");
    setSettingsError(null);

    try {
      const { txHash } = await setRequiredApprovals(address, fundId, threshold);
      toast.success(
        "Approval threshold updated",
        `Grants now require ${threshold} of ${advisors.length} advisor approval${threshold !== 1 ? "s" : ""}.`,
        txHash
      );
      setSuccess(`Required approvals set to ${threshold}`);
      await mutateSettings();
      onSuccess?.();
    } catch (err: any) {
      const message = err.message || "Failed to update approval threshold";
      setSettingsError(message);
      toast.error("Could not update threshold", message);
    } finally {
      setSubmitting(null);
    }
  };

  const handleTogglePause = async (nextPaused: boolean) => {
    if (!connected || !address) {
      setSettingsError("Please connect your wallet first");
      return;
    }

    setSubmitting("pause");
    setSettingsError(null);
    setConfirmPause(false);

    try {
      const { txHash } = await setPaused(address, fundId, nextPaused);
      toast.success(
        nextPaused ? "Fund paused" : "Fund unpaused",
        nextPaused
          ? "Grant recommendations are blocked until the fund is unpaused."
          : "Grant recommendations are active again.",
        txHash
      );
      setSuccess(nextPaused ? "Fund paused" : "Fund unpaused");
      await mutateSettings();
      onSuccess?.();
    } catch (err: any) {
      const message = err.message || "Failed to update fund pause state";
      setSettingsError(message);
      toast.error("Could not update pause state", message);
    } finally {
      setSubmitting(null);
    }
  };

  const primaryDonor = advisors[0];
  const sectionLabel = { marginBottom: "var(--space-sm)" } as const;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        onClose();
        setError(null);
        setSuccess(null);
        setNewAdvisorAddress("");
        setConfirmPause(false);
        setSettingsError(null);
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

      {/* ================================================
          Fund Settings: multi-sig threshold + pause toggle
          ================================================ */}
      <div
        style={{
          marginBottom: "var(--space-lg)",
          padding: "var(--space-md)",
          background: "var(--bg-main)",
          borderRadius: "var(--radius-sm)",
          border: "1px solid var(--border-hairline)",
        }}
      >
        <h4
          style={{
            fontSize: "0.85rem",
            fontWeight: 500,
            color: "var(--text-muted)",
            marginBottom: "var(--space-md)",
            display: "flex",
            alignItems: "center",
            gap: "var(--space-xs)",
          }}
        >
          <SlidersHorizontal size={14} />
          Fund Settings
        </h4>

        {/* Current multi-sig threshold — visible to everyone */}
        <div
          className="flex justify-between items-center"
          style={{ ...sectionLabel, fontSize: "0.9rem" }}
        >
          <span className="text-muted">Required approvals per grant</span>
          {settings ? (
            <strong className="text-brass">
              {requiredApprovals} of {advisors.length || "…"}
            </strong>
          ) : (
            <span className="text-dim">…</span>
          )}
        </div>

        {/* Threshold control — primary donor only */}
        {isDonor && (
          <div style={{ marginTop: "var(--space-sm)" }}>
            <label
              style={{
                display: "block",
                fontSize: "0.85rem",
                color: "var(--text-muted)",
                marginBottom: "var(--space-xs)",
              }}
            >
              Update approval threshold (1 – {Math.max(advisors.length, 1)})
            </label>
            <div className="flex gap-sm" style={{ alignItems: "center" }}>
              <select
                className="input"
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                disabled={submitting === "threshold" || advisors.length < 1}
                style={{ flex: 1, padding: "var(--space-xs) var(--space-sm)" }}
              >
                {Array.from({ length: Math.max(advisors.length, 1) }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} approval{n !== 1 ? "s" : ""}
                  </option>
                ))}
              </select>
              <Button
                variant="primary"
                onClick={handleSaveThreshold}
                disabled={
                  submitting !== null ||
                  advisors.length < 1 ||
                  threshold === requiredApprovals
                }
                style={{ padding: "6px 14px", fontSize: "0.8rem" }}
              >
                {submitting === "threshold" && <Loader2 size={14} className="animate-spin" />}
                Save
              </Button>
            </div>
          </div>
        )}

        {/* Pause / Unpause — primary donor only */}
        <div
          className="flex justify-between items-center"
          style={{ marginTop: "var(--space-md)" }}
        >
          <span className="text-muted" style={{ fontSize: "0.9rem" }}>
            Fund status
          </span>
          <Status status={fundPaused ? "error" : "verified"}>
            {fundPaused ? "Paused" : "Active"}
          </Status>
        </div>

        {isDonor && (
          <div className="flex gap-sm" style={{ marginTop: "var(--space-sm)", justifyContent: "flex-end" }}>
            {confirmPause ? (
              <>
                <Button
                  variant="secondary"
                  onClick={() => setConfirmPause(false)}
                  disabled={submitting !== null}
                  style={{ padding: "6px 14px", fontSize: "0.8rem" }}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={() => handleTogglePause(!fundPaused)}
                  disabled={submitting !== null}
                  style={{ padding: "6px 14px", fontSize: "0.8rem" }}
                >
                  {submitting === "pause" && <Loader2 size={14} className="animate-spin" />}
                  {fundPaused ? "Confirm Unpause" : "Confirm Pause"}
                </Button>
              </>
            ) : (
              <Button
                variant={fundPaused ? "primary" : "secondary"}
                onClick={() => setConfirmPause(true)}
                disabled={submitting !== null}
                style={{ padding: "6px 14px", fontSize: "0.8rem" }}
              >
                {fundPaused ? <Play size={14} /> : <Pause size={14} />}
                {fundPaused ? "Unpause Fund" : "Pause Fund"}
              </Button>
            )}
          </div>
        )}

        {!isDonor && (
          <p className="text-dim" style={{ fontSize: "0.78rem", marginTop: "var(--space-sm)" }}>
            Only the primary donor can change these settings.
          </p>
        )}

        {settingsError && (
          <Status status="error" style={{ marginTop: "var(--space-sm)" }}>
            {settingsError}
          </Status>
        )}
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
