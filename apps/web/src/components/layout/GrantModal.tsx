"use client";

import React, { useEffect, useState } from "react";
import { Modal, Button, Status, Field, useToast } from "@/components/ui";
import { useWallet } from "@/lib/WalletContext";
import { recommendGrant } from "@/lib/hooks";
import { isValidStellarAddress } from "@/lib/contracts";
import { tokenContractId } from "@/lib/contracts";
import { MOCK_NONPROFITS } from "@/lib/stellar";
import type { Nonprofit, DAFund } from "@/lib/stellar";

type RecipientMode = "directory" | "custom";

interface GrantModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Optional nonprofit prefilled when the modal is opened from the directory. */
  nonprofit?: Nonprofit | null;
  fund: DAFund | null;
  funds: DAFund[];
  onFundChange: (fund: DAFund) => void;
  onSuccess: () => void;
}

export function GrantModal({ isOpen, onClose, nonprofit, fund, funds, onFundChange, onSuccess }: GrantModalProps) {
  const { connected, address } = useWallet();
  const toast = useToast();
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [asset, setAsset] = useState<"XLM" | "USDC">("XLM");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | null>(null);

  // Recipient selection state
  const [recipientMode, setRecipientMode] = useState<RecipientMode>("directory");
  const [selectedRecipient, setSelectedRecipient] = useState<Nonprofit | null>(null);
  const [customAddress, setCustomAddress] = useState("");
  const [addressError, setAddressError] = useState<string | null>(null);

  // Reset / prefill the recipient whenever the modal (re)opens so that
  // opening from FundCard starts clean, while opening from
  // NonprofitsSection prefills the chosen nonprofit.
  useEffect(() => {
    if (isOpen) {
      setRecipientMode("directory");
      setSelectedRecipient(nonprofit ?? null);
      setCustomAddress("");
      setAddressError(null);
    }
  }, [isOpen, nonprofit]);

  const effectiveRecipient = selectedRecipient ?? nonprofit ?? null;

  const resolveRecipient = (): { address: string; name: string } | null => {
    if (recipientMode === "custom") {
      if (!customAddress.trim()) {
        setAddressError("Enter a Stellar recipient address (starts with G)");
        return null;
      }
      if (!isValidStellarAddress(customAddress.trim())) {
        setAddressError("Invalid Stellar address — must be a valid 56-character G... key with checksum");
        return null;
      }
      setAddressError(null);
      return { address: customAddress.trim(), name: customAddress.trim() };
    }
    if (!selectedRecipient) {
      setAddressError("Select a nonprofit recipient or switch to a custom address");
      return null;
    }
    if (!isValidStellarAddress(selectedRecipient.stellarAddress)) {
      setAddressError("Nonprofit Stellar address is a placeholder — set a real G... address first");
      return null;
    }
    setAddressError(null);
    return { address: selectedRecipient.stellarAddress, name: selectedRecipient.name };
  };

  const close = () => {
    onClose();
    setError(null);
    setAmountError(null);
    setAddressError(null);
  };

  const validate = (): boolean => {
    const num = parseFloat(amount);
    if (!amount || Number.isNaN(num) || num <= 0) {
      setAmountError("Enter a valid amount greater than zero");
      return false;
    }
    if (num > 1000000) {
      setAmountError("Grant amount exceeds maximum (1,000,000)");
      return false;
    }
    if (asset === "XLM" && num < 0.0000001) {
      setAmountError("Minimum XLM grant is 0.0000001");
      return false;
    }
    if (memo.length > 256) {
      setError("Memo must be 256 characters or less");
      return false;
    }
    if (effectiveRecipient && !isValidStellarAddress(effectiveRecipient.stellarAddress)) {
      setError("Nonprofit Stellar address is a placeholder — set a real G... address first");
      return false;
    }
    try {
      tokenContractId(asset);
    } catch (e: any) {
      setError(e.message);
      return false;
    }
    setAmountError(null);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveRecipient || !fund) {
      setError("Select a fund and recipient first");
      return;
    }
    if (!connected || !address) {
      setError("Please connect your wallet first");
      return;
    }
    if (!validate()) return;

    setSubmitting(true);
    setError(null);
    try {
      const { grantId, txHash } = await recommendGrant(
        address,
        fund.id,
        effectiveRecipient.stellarAddress,
        amount,
        memo || `Grant to ${effectiveRecipient.name}`,
        asset
      );
      toast.success(`Grant #${grantId} recommended`, `${amount} ${asset} → ${effectiveRecipient.name}`, txHash);
      setAmount("");
      setMemo("");
      onSuccess();
      close();
    } catch (err: any) {
      const msg = err.message || "Failed to submit grant recommendation";
      setError(msg);
      toast.error("Grant failed", msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      title="Recommend a Grant"
      subtitle={effectiveRecipient ? `Recipient: ${effectiveRecipient.name}` : undefined}
    >
      <form onSubmit={handleSubmit} noValidate>
        {funds.length > 1 && (
          <Field label="Source Fund" htmlFor="grant-fund">
            <select
              id="grant-fund"
              className="input"
              value={fund?.id ?? ""}
              onChange={(e) => {
                const next = funds.find((f) => f.id === e.target.value);
                if (next) onFundChange(next);
              }}
              disabled={submitting}
            >
              {funds.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </Field>
        )}

        <Field label="Recipient" htmlFor="grant-recipient" error={addressError}>
          <div className="flex gap-sm" role="group" aria-label="Recipient type" style={{ marginBottom: "var(--space-sm)" }}>
            <button
              type="button"
              onClick={() => { setRecipientMode("directory"); setAddressError(null); }}
              className={recipientMode === "directory" ? "btn-primary" : "btn-secondary"}
              style={{ flex: 1, justifyContent: "center" }}
              aria-pressed={recipientMode === "directory"}
              disabled={submitting}
            >
              Nonprofit Directory
            </button>
            <button
              type="button"
              onClick={() => { setRecipientMode("custom"); setAddressError(null); }}
              className={recipientMode === "custom" ? "btn-primary" : "btn-secondary"}
              style={{ flex: 1, justifyContent: "center" }}
              aria-pressed={recipientMode === "custom"}
              disabled={submitting}
            >
              Custom Address
            </button>
          </div>

          {recipientMode === "directory" ? (
            <select
              id="grant-recipient"
              className="input"
              value={selectedRecipient?.id ?? nonprofit?.id ?? ""}
              onChange={(e) => {
                const np = MOCK_NONPROFITS.find((n) => n.id === e.target.value) ?? null;
                setSelectedRecipient(np);
                setAddressError(null);
              }}
              disabled={submitting}
            >
              <option value="">— Select a nonprofit —</option>
              {MOCK_NONPROFITS.map((np) => (
                <option key={np.id} value={np.id}>
                  {np.name}{np.verified501c3 ? " ✓" : ""}
                </option>
              ))}
            </select>
          ) : (
            <input
              id="grant-recipient"
              type="text"
              placeholder="GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF"
              value={customAddress}
              onChange={(e) => { setCustomAddress(e.target.value.trim()); setAddressError(null); }}
              className="input"
              disabled={submitting}
              maxLength={56}
              spellCheck={false}
              autoComplete="off"
              aria-invalid={Boolean(addressError) || undefined}
            />
          )}
          {recipientMode === "custom" && (
            <span style={{ display: "block", fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "var(--space-xs)" }}>
              Enter a valid 56-character Stellar public key starting with G
            </span>
          )}
        </Field>

        <div style={{ marginBottom: "var(--space-md)" }}>
          <span style={{ display: "block", fontSize: "0.85rem", fontWeight: 500, color: "var(--text-muted)", marginBottom: "var(--space-sm)" }}>
            Asset
          </span>
          <div className="flex gap-sm" role="group" aria-label="Grant asset">
            {(["XLM", "USDC"] as const).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAsset(a)}
                className={asset === a ? "btn-primary" : "btn-secondary"}
                style={{ flex: 1, justifyContent: "center" }}
                aria-pressed={asset === a}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <Field label={`Grant Amount (${asset})`} htmlFor="grant-amount" error={amountError}>
          <input
            id="grant-amount"
            type="number"
            placeholder="e.g. 500"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="input"
            disabled={submitting}
            min="0.0000001"
            max="1000000"
            step="any"
            required
            aria-invalid={Boolean(amountError) || undefined}
          />
        </Field>

        <Field label="Grant Purpose / Note" htmlFor="grant-memo" hint={`${memo.length}/256 characters`}>
          <input
            id="grant-memo"
            type="text"
            placeholder="e.g. Annual clean water initiative support"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            className="input"
            disabled={submitting}
            maxLength={256}
          />
        </Field>

        {error && (
          <Status status="error" style={{ marginBottom: "var(--space-md)" }}>
            {error}
          </Status>
        )}

        <div className="flex gap-sm" style={{ justifyContent: "flex-end" }}>
          <Button type="button" variant="secondary" onClick={close} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            {submitting ? "Submitting..." : "Submit Grant Recommendation"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
