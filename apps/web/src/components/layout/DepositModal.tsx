"use client";

import React, { useState } from "react";
import { Modal, Button, Status } from "@/components/ui";
import { Loader2 } from "lucide-react";

interface DepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  fundName: string;
  fundAddress: string;
}

export function DepositModal({
  isOpen,
  onClose,
  fundName,
  fundAddress,
}: DepositModalProps) {
  const [asset, setAsset] = useState<"XLM" | "USDC">("XLM");
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError("Please enter a valid amount");
      return;
    }
    if (numAmount > 10000000) {
      setError("Amount exceeds maximum deposit limit");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      // Simulate transaction delay
      await new Promise((resolve) => setTimeout(resolve, 2000));

      setSuccess(`Successfully deposited ${amount} ${asset} to ${fundName}`);

      setTimeout(() => {
        onClose();
        setAmount("");
        setSuccess(null);
      }, 1500);
    } catch (err: any) {
      setError(err.message || "Deposit failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        onClose();
        setError(null);
        setSuccess(null);
        setAmount("");
      }}
      title="Deposit Assets"
      subtitle={`Deposit to: ${fundName}`}
    >
      <form onSubmit={handleSubmit}>
        {/* Asset selector */}
        <div style={{ marginBottom: "var(--space-md)" }}>
          <label
            style={{
              display: "block",
              fontSize: "0.85rem",
              color: "var(--text-muted)",
              marginBottom: "var(--space-sm)",
            }}
          >
            Asset
          </label>
          <div className="flex gap-sm">
            <button
              type="button"
              onClick={() => setAsset("XLM")}
              className={asset === "XLM" ? "btn-primary" : "btn-secondary"}
              style={{ flex: 1, justifyContent: "center" }}
            >
              XLM
            </button>
            <button
              type="button"
              onClick={() => setAsset("USDC")}
              className={asset === "USDC" ? "btn-primary" : "btn-secondary"}
              style={{ flex: 1, justifyContent: "center" }}
            >
              USDC
            </button>
          </div>
        </div>

        {/* Amount input */}
        <div style={{ marginBottom: "var(--space-lg)" }}>
          <label
            style={{
              display: "block",
              fontSize: "0.85rem",
              color: "var(--text-muted)",
              marginBottom: "var(--space-sm)",
            }}
          >
            Amount
          </label>
          <input
            type="number"
            placeholder={`Enter ${asset} amount`}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="input"
            disabled={submitting}
            min="0.0000001"
            step="0.0000001"
            required
          />
          {asset === "USDC" && (
            <p className="text-dim" style={{ fontSize: "0.75rem", marginTop: "var(--space-xs)" }}>
              USDC on Stellar (SEP-41 token)
            </p>
          )}
        </div>

        {/* Fund address display */}
        <div
          style={{
            background: "var(--bg-main)",
            padding: "var(--space-md)",
            borderRadius: "var(--radius-sm)",
            marginBottom: "var(--space-lg)",
          }}
        >
          <label
            style={{
              display: "block",
              fontSize: "0.75rem",
              color: "var(--text-dim)",
              marginBottom: "var(--space-xs)",
            }}
          >
            Fund Contract Address
          </label>
          <code
            style={{
              fontSize: "0.8rem",
              color: "var(--text-muted)",
              wordBreak: "break-all",
            }}
          >
            {fundAddress}
          </code>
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

        {/* Actions */}
        <div className="flex gap-sm" style={{ justifyContent: "flex-end" }}>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              onClose();
              setError(null);
              setSuccess(null);
              setAmount("");
            }}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting && <Loader2 size={16} className="animate-spin" />}
            {submitting ? "Depositing..." : `Deposit ${asset}`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

