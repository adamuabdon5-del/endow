"use client";

import React, { useState } from "react";
import { Modal, Button, Status, Field } from "@/components/ui";
import { useWallet } from "@/lib/WalletContext";
import { useToast } from "@/components/ui";
import { createDAFFund } from "@/lib/hooks";
import { getContractConfig, EXPLORER_TX_URL } from "@/lib/config";

interface CreateFundModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (fundAddress: string) => void;
}

export function CreateFundModal({ isOpen, onClose, onCreated }: CreateFundModalProps) {
  const { connected, address } = useWallet();
  const toast = useToast();
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  const config = getContractConfig();

  const close = () => {
    onClose();
    setError(null);
    setNameError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 3) {
      setNameError("Fund name must be at least 3 characters");
      return;
    }
    if (trimmed.length > 64) {
      setNameError("Fund name must be 64 characters or less");
      return;
    }
    setNameError(null);

    if (!connected || !address) {
      setError("Please connect your wallet first");
      return;
    }
    if (!config.factoryConfigured) {
      setError(`Factory contract not configured. Deploy first — see ${config.missing.join(", ")}.`);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const { fundAddress, txHash } = await createDAFFund(address, trimmed);
      toast.success("DAF fund deployed", `${trimmed} · ${fundAddress.slice(0, 8)}…`, txHash);
      setName("");
      onCreated(fundAddress);
      close();
    } catch (err: any) {
      const msg = err.message || "Failed to create fund";
      setError(msg);
      toast.error("Deployment failed", msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      title="Start a New DAF Fund"
      subtitle="Instantiate a brand new Soroban DAF smart contract. You will hold donor advisory rights for grant distributions."
    >
      <form onSubmit={handleSubmit} noValidate>
        <Field label="DAF Fund Name" htmlFor="fund-name" error={nameError} hint="3–64 characters. This is stored on-chain.">
          <input
            id="fund-name"
            type="text"
            placeholder="e.g. Hope & Innovation Foundation"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input"
            disabled={submitting}
            required
            minLength={3}
            maxLength={64}
            aria-invalid={Boolean(nameError) || undefined}
            aria-describedby={nameError ? "fund-name-error" : undefined}
          />
        </Field>

        {!config.factoryConfigured && (
          <Status status="error" style={{ marginBottom: "var(--space-md)" }}>
            Factory not configured — run scripts/deploy_contracts.sh or set contracts.factory in networks.json.
          </Status>
        )}
        {error && (
          <Status status="error" style={{ marginBottom: "var(--space-md)" }}>
            {error}
          </Status>
        )}

        <div className="flex gap-sm" style={{ justifyContent: "flex-end" }}>
          <Button type="button" variant="secondary" onClick={close} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={submitting} disabled={!config.factoryConfigured}>
            {submitting ? "Deploying..." : "Deploy Soroban DAF"}
          </Button>
        </div>
        <p className="text-dim" style={{ fontSize: "0.75rem", marginTop: "var(--space-md)" }}>
          You will sign with Freighter. Deployment may take ~10–30s on testnet.{" "}
          <a href={EXPLORER_TX_URL("")} target="_blank" rel="noopener noreferrer" style={{ display: "none" }}>explorer</a>
        </p>
      </form>
    </Modal>
  );
}
