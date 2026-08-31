"use client";

import React, { useState } from "react";
import { Modal, Button, Status } from "@/components/ui";
import { Loader2, Plus, Trash2, Users, ShieldCheck, Shield } from "lucide-react";

interface ManageAdvisorsProps {
  isOpen: boolean;
  onClose: () => void;
  fundName: string;
  fundId: string;
  currentAdvisors: string[];
  isDonor: boolean;
}

export function ManageAdvisors({
  isOpen,
  onClose,
  fundName,
  fundId,
  currentAdvisors = [],
  isDonor = false,
}: ManageAdvisorsProps) {
  const [newAdvisorAddress, setNewAdvisorAddress] = useState("");
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleAddAdvisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdvisorAddress.trim()) return;

    // Basic address validation
    if (!newAdvisorAddress.startsWith("G") || newAdvisorAddress.length < 50) {
      setError("Please enter a valid Stellar address starting with G");
      return;
    }

    setSubmitting("add");
    setError(null);
    setSuccess(null);

    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setSuccess(`Added ${newAdvisorAddress.slice(0, 8)}... as co-advisor`);
      setNewAdvisorAddress("");
    } catch (err: any) {
      setError(err.message || "Failed to add advisor");
    } finally {
      setSubmitting(null);
    }
  };

  const handleRemoveAdvisor = async (address: string) => {
    setSubmitting(address);
    setError(null);
    setSuccess(null);

    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setSuccess(`Removed ${address.slice(0, 8)}... as co-advisor`);
    } catch (err: any) {
      setError(err.message || "Failed to remove advisor");
    } finally {
      setSubmitting(null);
    }
  };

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
      {/* Current advisors list */}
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
          {currentAdvisors.length} Co-Advisor
          {currentAdvisors.length !== 1 ? "s" : ""}
        </h4>

        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-xs)" }}>
          {currentAdvisors.map((advisor) => (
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
                  {advisor.slice(0, 8)}...{advisor.slice(-4)}
                </span>
              </div>

              {isDonor && advisor !== currentAdvisors[0] && (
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

      {/* Add advisor form */}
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
              placeholder="e.g. GABC1234...XYZ"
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

      {/* Non-donor notice */}
      {!isDonor && (
        <p className="text-dim" style={{ fontSize: "0.85rem" }}>
          Only the primary donor can add or remove co-advisors.
        </p>
      )}
    </Modal>
  );
}

