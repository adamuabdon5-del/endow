"use client";

import React, { useState } from "react";
import { Modal, Button, Status } from "@/components/ui";
import { Loader2, Send, Copy, ExternalLink } from "lucide-react";
import { useWallet } from "@/lib/WalletContext";
import { shortenAddress } from "@/lib/wallet";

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
  const { address, connected } = useWallet();
  const [asset, setAsset] = useState<"XLM" | "USDC">("XLM");
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);

  // Copy fund address to clipboard
  const copyAddress = () => {
    navigator.clipboard.writeText(fundAddress);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!connected || !address) {
      setError("Please connect your wallet first");
      return;
    }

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

    // Asset-specific validation
    if (asset === "XLM") {
      const minXLM = 0.0000001;
      if (numAmount < minXLM) {
        setError(`Minimum XLM deposit is ${minXLM}`);
        return;
      }
    }
    if (asset === "USDC") {
      const minUSDC = 0.01;
      if (numAmount < minUSDC) {
        setError(`Minimum USDC deposit is ${minUSDC}`);
        return;
      }
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);
    setTxHash(null);

    try {
      // Simulate transaction delay + blockchain confirmation
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const mockTxHash =
        "a" + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

      setTxHash(mockTxHash);
      setSuccess(
        `Successfully deposited ${amount} ${asset} to ${fundName}`
      );

      setTimeout(() => {
        onClose();
        setAmount("");
        setSuccess(null);
        setTxHash(null);
      }, 2000);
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
        setTxHash(null);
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
          <p
            className="text-dim"
            style={{ fontSize: "0.75rem", marginTop: "var(--space-xs)" }}
          >
            {asset === "USDC"
              ? "USDC on Stellar (SEP-41 token)"
              : "Native XLM (no asset trustline needed)"}
          </p>
        </div>

        {/* Fund address display with copy */}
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
          <div
            className="flex justify-between items-center"
            style={{ gap: "var(--space-sm)" }}
          >
            <code
              style={{
                fontSize: "0.8rem",
                color: "var(--text-muted)",
                wordBreak: "break-all",
                marginRight: "var(--space-sm)",
                flex: 1,
              }}
            >
              {connected && address
                ? shortenAddress(fundAddress, 6)
                : fundAddress}
            </code>
            <button
              type="button"
              onClick={copyAddress}
              className="btn-secondary"
              style={{ padding: "4px 8px", fontSize: "0.7rem" }}
            >
              <Copy size={12} />
              Copy
            </button>
          </div>
        </div>

        {/* Status messages */}
        {error && (
          <Status status="error" style={{ marginBottom: "var(--space-md)" }}>
            {error}
          </Status>
        )}
        {success && (
          <Status
            status="verified"
            style={{ marginBottom: "var(--space-md)" }}
          >
            {success}
          </Status>
        )}
        {txHash && (
          <div
            style={{
              marginBottom: "var(--space-md)",
              padding: "var(--space-sm)",
              background: "var(--bg-main)",
              borderRadius: "var(--radius-sm)",
            }}
          >
            <code
              style={{
                fontSize: "0.75rem",
                color: "var(--text-dim)",
                wordBreak: "break-all",
                display: "block",
                marginBottom: "var(--space-xs)",
              }}
            >
              {txHash}
            </code>
            <a
              href={`https://stellar.expert/explorer/testnet/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                fontSize: "0.75rem",
                color: "var(--verdigris)",
                display: "flex",
                alignItems: "center",
                gap: "var(--space-xs)",
              }}
            >
              View on Stellar Expert
              <ExternalLink size={12} />
            </a>
          </div>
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
              setTxHash(null);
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

