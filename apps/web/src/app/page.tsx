"use client";

import React, { useState } from "react";
import {
  PlusCircle,
  HeartHandshake,
  Building2,
  Loader2,
  RefreshCw,
  Users,
  Clock,
} from "lucide-react";
import { Button, Card, Status, LedgerRow, Modal, Constellation } from "@/components/ui";
import { WalletButton } from "@/components/layout/WalletButton";
import { DepositModal } from "@/components/layout/DepositModal";
import { ManageAdvisors } from "@/components/layout/ManageAdvisors";
import { PendingGrants } from "@/components/layout/PendingGrants";
import { useWallet } from "@/lib/WalletContext";
import { MOCK_NONPROFITS, Nonprofit } from "@/lib/stellar";
import { verifyNonprofit, formatEIN, getVerificationStatusText } from "@/lib/verification";
import {
  useUserFunds,
  useAccountBalances,
  createDAFFund,
  recommendGrant,
} from "@/lib/hooks";
import { DAF_FACTORY_CONTRACT_ID } from "@/lib/stellar";
import type { NonprofitVerification } from "@/lib/verification";

export default function Home() {
  const { connected, address } = useWallet();

  // Data fetching with SWR
  const {
    data: userFunds,
    error: fundsError,
    isLoading: fundsLoading,
    mutate: refreshFunds,
  } = useUserFunds();

  const {
    data: balances,
    isLoading: balancesLoading,
  } = useAccountBalances(connected ? address : null);

  // Local state for funds (fallback to mock data)
  const [localFunds, setLocalFunds] = useState([
    {
      id: "fund-101",
      name: "Stellar Climate & Education DAF",
      donor: "GAK4...8821",
      balanceXLM: 12500,
      balanceUSDC: 4500,
      createdAt: "2026-07-15",
    },
  ]);

  // Use on-chain funds if available, otherwise local
  const funds = userFunds?.length ? userFunds : localFunds;

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newFundName, setNewFundName] = useState("");

  const [showGrantModal, setShowGrantModal] = useState(false);
  const [selectedNonprofit, setSelectedNonprofit] = useState<Nonprofit | null>(null);
  const [grantAmount, setGrantAmount] = useState("");
  const [grantMemo, setGrantMemo] = useState("");

  // Deposit modal state
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [selectedFund, setSelectedFund] = useState<{ name: string; address: string } | null>(null);

  // Manage advisors modal
  const [showManageAdvisors, setShowManageAdvisors] = useState(false);
  const [selectedFundAdvisors, setSelectedFundAdvisors] = useState<{
    name: string;
    address: string;
  } | null>(null);

  // Pending grants modal
  const [showPendingGrants, setShowPendingGrants] = useState(false);
  const [selectedFundGrants, setSelectedFundGrants] = useState<{
    name: string;
    address: string;
  } | null>(null);

  // Verification states
  const [verifyingNonprofit, setVerifyingNonprofit] = useState<string | null>(null);
  const [verificationResults, setVerificationResults] = useState<Record<string, NonprofitVerification>>({});

  // Form submission states
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const isDonorOfFund = (fundDonor: string): boolean =>
    Boolean(connected && address && fundDonor === address);

  // Verify nonprofit handler
  const handleVerifyNonprofit = async (nonprofit: Nonprofit) => {
    setVerifyingNonprofit(nonprofit.id);
    try {
      const ein = nonprofit.stellarAddress.replace(/[^0-9]/g, "").slice(0, 9) || "123456789";
      const result = await verifyNonprofit(ein);
      if (result.success && result.data) {
        setVerificationResults((prev) => ({
          ...prev,
          [nonprofit.id]: result.data!,
        }));
      }
    } catch (err) {
      console.error("Verification failed:", err);
    } finally {
      setVerifyingNonprofit(null);
    }
  };

  // Handle DAF Fund Creation
  const handleCreateFund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFundName.trim()) return;

    if (!connected || !address) {
      setSubmitError("Please connect your wallet first");
      return;
    }
    if (!DAF_FACTORY_CONTRACT_ID) {
      setSubmitError(
        "Factory contract ID is not configured. Set NEXT_PUBLIC_DAF_FACTORY_CONTRACT_ID after deploy."
      );
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      const { fundAddress, txHash } = await createDAFFund(
        address,
        newFundName.trim()
      );

      setLocalFunds([
        {
          id: fundAddress,
          name: newFundName.trim(),
          donor: address,
          balanceXLM: 0,
          balanceUSDC: 0,
          createdAt: new Date().toISOString().split("T")[0],
        },
        ...localFunds,
      ]);
      setSubmitSuccess(`DAF deployed at ${fundAddress.slice(0, 8)}… (tx ${txHash.slice(0, 8)}…)`);
      setNewFundName("");

      refreshFunds();

      setTimeout(() => {
        setShowCreateModal(false);
        setSubmitSuccess(null);
      }, 2000);
    } catch (err: any) {
      setSubmitError(err.message || "Failed to create fund");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Grant Recommendation
  const handleRecommendGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNonprofit || !grantAmount) return;

    if (!connected || !address) {
      setSubmitError("Please connect your wallet first");
      return;
    }
    if (!selectedFund) {
      setSubmitError("Select a DAF fund before recommending a grant");
      return;
    }

    const amount = parseFloat(grantAmount);
    if (isNaN(amount) || amount <= 0) {
      setSubmitError("Please enter a valid grant amount");
      return;
    }
    if (amount > 1000000) {
      setSubmitError("Grant amount exceeds maximum allowed");
      return;
    }
    if (grantMemo.length > 256) {
      setSubmitError("Memo must be 256 characters or less");
      return;
    }
    if (
      !selectedNonprofit.stellarAddress.startsWith("G") ||
      selectedNonprofit.stellarAddress.length !== 56
    ) {
      setSubmitError("Nonprofit Stellar address is invalid");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      const { grantId, txHash } = await recommendGrant(
        address,
        selectedFund.address,
        selectedNonprofit.stellarAddress,
        grantAmount,
        grantMemo || `Grant to ${selectedNonprofit.name}`,
        "XLM"
      );

      setSubmitSuccess(
        `Grant #${grantId} recommended to "${selectedNonprofit.name}" (tx ${txHash.slice(0, 8)}…)`
      );

      refreshFunds();

      setTimeout(() => {
        setShowGrantModal(false);
        setGrantAmount("");
        setGrantMemo("");
        setSubmitSuccess(null);
      }, 2000);
    } catch (err: any) {
      setSubmitError(err.message || "Failed to submit grant recommendation");
    } finally {
      setSubmitting(false);
    }
  };

  const xlmBalance = balances?.find((b) => b.asset_type === "native")?.balance || "0";

  return (
    <main
      style={{
        maxWidth: "1100px",
        margin: "0 auto",
        padding: "0 var(--space-lg) var(--space-3xl)",
      }}
    >
      {/* Navigation */}
      <nav
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "var(--space-lg) 0",
          borderBottom: "1px solid var(--border-hairline)",
          marginBottom: "var(--space-3xl)",
        }}
      >
        <div className="flex items-center gap-md">
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 600,
              fontSize: "1.2rem",
              color: "var(--text-main)",
            }}
          >
            EndowStellar
          </span>
        </div>

        <div className="flex items-center gap-md">
          <Status status="pending">Testnet</Status>
          <WalletButton />
        </div>
      </nav>

      {/* Hero Section */}
      <section style={{ marginBottom: "var(--space-3xl)" }}>
        <h1
          style={{
            fontSize: "2.75rem",
            fontWeight: 600,
            lineHeight: 1.15,
            marginBottom: "var(--space-md)",
            maxWidth: "600px",
          }}
        >
          Give with permanence.
        </h1>
        <p
          style={{
            color: "var(--text-muted)",
            fontSize: "1.05rem",
            lineHeight: 1.6,
            maxWidth: "520px",
            marginBottom: "var(--space-xl)",
          }}
        >
          Tax-deductible donor-advised funds on Stellar. Deposit XLM or USDC,
          grow your impact, and disburse grants to 501(c)(3) charities with
          instant finality.
        </p>

        {/* Constellation - signature motif */}
        <div style={{ margin: "var(--space-xl) 0" }}>
          <Constellation />
        </div>

        <div className="flex gap-md">
          <Button
            variant="primary"
            onClick={() => setShowCreateModal(true)}
            disabled={!connected}
          >
            <PlusCircle size={18} />
            Start a DAF Fund
          </Button>
          <Button variant="secondary">
            <Building2 size={18} />
            Explore Nonprofits
          </Button>
        </div>

        {!connected && (
          <p
            className="text-dim"
            style={{ marginTop: "var(--space-md)", fontSize: "0.85rem" }}
          >
            Connect your wallet to create a DAF fund or recommend grants.
          </p>
        )}
      </section>

      {/* Main Content Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))",
          gap: "var(--space-xl)",
          marginBottom: "var(--space-3xl)",
        }}
      >
        {/* Your DAFs Column */}
        <section>
          <div
            className="flex justify-between items-center"
            style={{ marginBottom: "var(--space-lg)" }}
          >
            <h2 style={{ fontSize: "1.15rem", fontWeight: 600 }}>
              Your Donor-Advised Funds
            </h2>
            <div className="flex gap-sm">
              <Button
                variant="secondary"
                onClick={() => refreshFunds()}
                disabled={fundsLoading}
                style={{ padding: "8px 12px", fontSize: "0.85rem" }}
              >
                <RefreshCw
                  size={14}
                  className={fundsLoading ? "animate-spin" : ""}
                />
              </Button>
              <Button
                variant="secondary"
                onClick={() => setShowCreateModal(true)}
                disabled={!connected}
                style={{ padding: "8px 16px", fontSize: "0.85rem" }}
              >
                <PlusCircle size={14} />
                New Fund
              </Button>
            </div>
          </div>

          {/* Loading state */}
          {fundsLoading && (
            <Card
              className="w-full"
              style={{ padding: "var(--space-xl)", textAlign: "center" }}
            >
              <Loader2
                size={24}
                className="animate-spin text-verdigris"
                style={{ margin: "0 auto" }}
              />
              <p className="text-muted" style={{ marginTop: "var(--space-md)" }}>
                Loading your funds...
              </p>
            </Card>
          )}

          {/* Error state */}
          {fundsError && !fundsLoading && (
            <Card
              className="w-full"
              style={{ padding: "var(--space-xl)", textAlign: "center" }}
            >
              <Status status="error" style={{ marginBottom: "var(--space-md)" }}>
                Failed to load funds
              </Status>
              <Button variant="secondary" onClick={() => refreshFunds()}>
                <RefreshCw size={16} />
                Retry
              </Button>
            </Card>
          )}

          {/* Empty state */}
          {!fundsLoading && !fundsError && funds.length === 0 && (
            <Card
              className="w-full"
              style={{ padding: "var(--space-xl)", textAlign: "center" }}
            >
              <p className="text-muted">No active DAF funds found.</p>
              {connected && (
                <Button
                  variant="primary"
                  onClick={() => setShowCreateModal(true)}
                  style={{ marginTop: "var(--space-md)" }}
                >
                  <PlusCircle size={16} />
                  Create Your First Fund
                </Button>
              )}
            </Card>
          )}

          {/* Fund cards */}
          {!fundsLoading &&
            !fundsError &&
            funds.map((fund) => {
              const isOwner = isDonorOfFund(fund.donor);

              return (
                <Card
                  key={fund.id}
                  className="w-full"
                  style={{
                    padding: "var(--space-lg)",
                    marginBottom: "var(--space-md)",
                  }}
                >
                  <div
                    className="flex justify-between items-center"
                    style={{ marginBottom: "var(--space-md)" }}
                  >
                    <div>
                      <h3 style={{ fontSize: "1.05rem", fontWeight: 600 }}>
                        {fund.name}
                      </h3>
                      <span className="text-dim" style={{ fontSize: "0.85rem" }}>
                        Advisor: {fund.donor}
                      </span>
                    </div>
                    <Status status="verified">Active DAF</Status>
                  </div>

                  {/* Pending grants indicator */}
                  <div
                    className="flex items-center gap-sm"
                    style={{ marginBottom: "var(--space-md)" }}
                  >
                    <Clock size={14} className="text-dim" />
                    <span className="text-dim" style={{ fontSize: "0.8rem" }}>
                      2 pending grants
                    </span>
                  </div>

                  {/* Ledger-style balance display */}
                  <div
                    style={{
                      background: "var(--bg-main)",
                      padding: "var(--space-md)",
                      borderRadius: "var(--radius-sm)",
                      marginBottom: "var(--space-md)",
                    }}
                  >
                    <div
                      className="flex justify-between"
                      style={{ marginBottom: "var(--space-xs)" }}
                    >
                      <span className="text-muted" style={{ fontSize: "0.85rem" }}>
                        XLM Balance
                      </span>
                      <strong className="text-brass ledger-row__amount">
                        {fund.balanceXLM.toLocaleString()} XLM
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted" style={{ fontSize: "0.85rem" }}>
                        USDC Balance
                      </span>
                      <strong className="text-verdigris ledger-row__amount">
                        ${fund.balanceUSDC.toLocaleString()} USDC
                      </strong>
                    </div>
                  </div>

                  <div className="flex gap-sm">
                    <Button
                      variant="secondary"
                      className="w-full"
                      style={{ justifyContent: "center" }}
                      onClick={() => {
                        setSelectedFund({
                          name: fund.name,
                          address: fund.id,
                        });
                        setShowDepositModal(true);
                      }}
                    >
                      Deposit Assets
                    </Button>
                    <Button
                      variant="protocol"
                      className="w-full"
                      style={{ justifyContent: "center" }}
                      onClick={() => {
                        setSelectedFundAdvisors({
                          name: fund.name,
                          address: fund.id,
                        });
                        setShowManageAdvisors(true);
                      }}
                    >
                      <Users size={16} />
                      Advisors
                    </Button>
                    <Button
                      variant="primary"
                      className="w-full"
                      style={{ justifyContent: "center" }}
                      onClick={() => {
                        setSelectedFund({
                          name: fund.name,
                          address: fund.id,
                        });
                        setSelectedNonprofit(MOCK_NONPROFITS[0]);
                        setShowGrantModal(true);
                      }}
                    >
                      <HeartHandshake size={16} />
                      Recommend Grant
                    </Button>
                  </div>

                  {/* Pending grants button for advisors */}
                  {isOwner && (
                    <Button
                      variant="secondary"
                      style={{ width: "100%", marginTop: "var(--space-sm)", justifyContent: "center" }}
                      onClick={() => {
                        setSelectedFundGrants({
                          name: fund.name,
                          address: fund.id,
                        });
                        setShowPendingGrants(true);
                      }}
                    >
                      <Clock size={16} />
                      Review Pending Grants
                    </Button>
                  )}
                </Card>
              );
            })}
        </section>

        {/* Impact Overview Column */}
        <section>
          <h2
            style={{
              fontSize: "1.15rem",
              fontWeight: 600,
              marginBottom: "var(--space-lg)",
            }}
          >
            Philanthropic Impact
          </h2>

          <Card className="w-full" style={{ padding: "var(--space-lg)" }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "var(--space-lg)",
                marginBottom: "var(--space-lg)",
              }}
            >
              <div>
                <span
                  className="text-muted"
                  style={{ fontSize: "0.85rem", display: "block" }}
                >
                  Total Granted
                </span>
                <span
                  className="text-verdigris"
                  style={{
                    fontSize: "1.5rem",
                    fontWeight: 500,
                    fontFamily: "var(--font-body)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  35,000 XLM
                </span>
              </div>
              <div>
                <span
                  className="text-muted"
                  style={{ fontSize: "0.85rem", display: "block" }}
                >
                  Charities Supported
                </span>
                <span
                  style={{
                    fontSize: "1.5rem",
                    fontWeight: 500,
                    color: "var(--text-main)",
                    fontFamily: "var(--font-body)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  12
                </span>
              </div>
            </div>

            {/* Wallet balance display */}
            {connected && (
              <div
                style={{
                  borderTop: "1px solid var(--border-hairline)",
                  paddingTop: "var(--space-md)",
                  marginBottom: "var(--space-md)",
                }}
              >
                <span
                  className="text-muted"
                  style={{ fontSize: "0.85rem", display: "block" }}
                >
                  Wallet Balance
                </span>
                <span
                  className="text-brass"
                  style={{
                    fontSize: "1.25rem",
                    fontWeight: 500,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {balancesLoading ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    `${Number(xlmBalance).toLocaleString()} XLM`
                  )}
                </span>
              </div>
            )}

            {/* Recent Activity Ledger */}
            <div
              style={{
                borderTop: "1px solid var(--border-hairline)",
                paddingTop: "var(--space-md)",
              }}
            >
              <h4
                style={{
                  fontSize: "0.85rem",
                  fontWeight: 500,
                  color: "var(--text-muted)",
                  marginBottom: "var(--space-md)",
                }}
              >
                Recent Activity
              </h4>
              <LedgerRow
                date="Aug 29"
                description="Deposit"
                amount="2,400 USDC"
                type="in"
              />
              <LedgerRow
                date="Aug 24"
                description="Grant to Clean Ocean"
                amount="500 USDC"
                type="out"
              />
              <LedgerRow
                date="Aug 18"
                description="Deposit"
                amount="1,200 XLM"
                type="in"
              />
            </div>
          </Card>
        </section>
      </div>

      {/* Nonprofits Directory Section */}
      <section style={{ marginTop: "var(--space-3xl)" }}>
        <div style={{ marginBottom: "var(--space-lg)" }}>
          <h2 style={{ fontSize: "1.4rem", fontWeight: 600 }}>
            Verified Nonprofits
          </h2>
          <p className="text-muted" style={{ fontSize: "0.9rem" }}>
            Recommend DAF grants directly to 501(c)(3) tax-exempt organizations.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: "var(--space-md)",
          }}
        >
          {MOCK_NONPROFITS.map((np) => {
            const verification = verificationResults[np.id];
            const isVerifying = verifyingNonprofit === np.id;

            return (
              <Card
                key={np.id}
                variant="protocol"
                className="w-full"
                style={{ padding: "var(--space-lg)" }}
              >
                <div style={{ marginBottom: "var(--space-md)" }}>
                  <div
                    className="flex gap-sm items-center"
                    style={{ marginBottom: "var(--space-sm)" }}
                  >
                    <Status status="verified">Verified nonprofit</Status>
                    {verification && (
                      <Status
                        status={
                          verification.status === "verified"
                            ? "verified"
                            : "error"
                        }
                      >
                        {getVerificationStatusText(verification)}
                      </Status>
                    )}
                  </div>
                  <h3
                    style={{
                      fontSize: "1.1rem",
                      fontWeight: 600,
                      marginBottom: "var(--space-xs)",
                    }}
                  >
                    {np.name}
                  </h3>
                  <p
                    className="text-muted"
                    style={{ fontSize: "0.9rem", lineHeight: 1.5 }}
                  >
                    {np.description}
                  </p>

                  {/* Verification details */}
                  {verification && verification.status === "verified" && (
                    <div
                      style={{
                        marginTop: "var(--space-sm)",
                        padding: "var(--space-sm)",
                        background: "var(--bg-main)",
                        borderRadius: "var(--radius-sm)",
                      }}
                    >
                      <div className="flex gap-sm items-center text-dim">
                        <span style={{ fontSize: "0.75rem" }}>
                          EIN: {formatEIN(verification.ein)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-sm">
                  <Button
                    variant="secondary"
                    onClick={() => handleVerifyNonprofit(np)}
                    disabled={isVerifying}
                    style={{ padding: "8px 12px", fontSize: "0.8rem" }}
                  >
                    {isVerifying ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Building2 size={14} />
                    )}
                    Verify
                  </Button>
                  <Button
                    variant="primary"
                    className="w-full"
                    style={{ justifyContent: "center" }}
                    onClick={() => {
                      if (!funds.length) {
                        setSubmitError("Create a DAF fund first, then recommend a grant");
                        return;
                      }
                      setSelectedFund({
                        name: funds[0].name,
                        address: funds[0].id,
                      });
                      setSelectedNonprofit(np);
                      setShowGrantModal(true);
                    }}
                    disabled={!connected || !funds.length}
                  >
                    <HeartHandshake size={16} />
                    Recommend Grant
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Start DAF Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          setSubmitError(null);
          setSubmitSuccess(null);
        }}
        title="Start a New DAF Fund"
        subtitle="Instantiate a brand new Soroban DAF smart contract. You will hold donor advisory rights for grant distributions."
      >
        <form onSubmit={handleCreateFund}>
          <div style={{ marginBottom: "var(--space-lg)" }}>
            <label
              style={{
                display: "block",
                fontSize: "0.85rem",
                color: "var(--text-muted)",
                marginBottom: "var(--space-sm)",
              }}
            >
              DAF Fund Name
            </label>
            <input
              type="text"
              placeholder="e.g. Hope & Innovation Foundation"
              value={newFundName}
              onChange={(e) => setNewFundName(e.target.value)}
              className="input"
              disabled={submitting}
              required
            />
          </div>

          {submitError && (
            <Status status="error" style={{ marginBottom: "var(--space-md)" }}>
              {submitError}
            </Status>
          )}
          {submitSuccess && (
            <Status status="verified" style={{ marginBottom: "var(--space-md)" }}>
              {submitSuccess}
            </Status>
          )}

          <div className="flex gap-sm" style={{ justifyContent: "flex-end" }}>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setShowCreateModal(false);
                setSubmitError(null);
                setSubmitSuccess(null);
              }}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting ? "Deploying..." : "Deploy Soroban DAF"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Recommend Grant Modal */}
      <Modal
        isOpen={showGrantModal}
        onClose={() => {
          setShowGrantModal(false);
          setSubmitError(null);
          setSubmitSuccess(null);
        }}
        title="Recommend a Grant"
        subtitle={
          selectedNonprofit
            ? `Recipient: ${selectedNonprofit.name}`
            : undefined
        }
      >
        <form onSubmit={handleRecommendGrant}>
          <div style={{ marginBottom: "var(--space-md)" }}>
            <label
              style={{
                display: "block",
                fontSize: "0.85rem",
                color: "var(--text-muted)",
                marginBottom: "var(--space-sm)",
              }}
            >
              Grant Amount (XLM)
            </label>
            <input
              type="number"
              placeholder="e.g. 500"
              value={grantAmount}
              onChange={(e) => setGrantAmount(e.target.value)}
              className="input"
              disabled={submitting}
              min="1"
              max="1000000"
              required
            />
          </div>

          <div style={{ marginBottom: "var(--space-lg)" }}>
            <label
              style={{
                display: "block",
                fontSize: "0.85rem",
                color: "var(--text-muted)",
                marginBottom: "var(--space-sm)",
              }}
            >
              Grant Purpose / Note
            </label>
            <input
              type="text"
              placeholder="e.g. Annual clean water initiative support"
              value={grantMemo}
              onChange={(e) => setGrantMemo(e.target.value)}
              className="input"
              disabled={submitting}
              maxLength={256}
            />
          </div>

          {submitError && (
            <Status status="error" style={{ marginBottom: "var(--space-md)" }}>
              {submitError}
            </Status>
          )}
          {submitSuccess && (
            <Status status="verified" style={{ marginBottom: "var(--space-md)" }}>
              {submitSuccess}
            </Status>
          )}

          <div className="flex gap-sm" style={{ justifyContent: "flex-end" }}>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setShowGrantModal(false);
                setSubmitError(null);
                setSubmitSuccess(null);
              }}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting ? "Submitting..." : "Submit Grant Recommendation"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Deposit Modal */}
      {selectedFund && (
        <DepositModal
          isOpen={showDepositModal}
          onClose={() => {
            setShowDepositModal(false);
            setSelectedFund(null);
          }}
          fundName={selectedFund.name}
          fundAddress={selectedFund.address}
          onSuccess={() => refreshFunds()}
        />
      )}

      {/* Manage Advisors Modal */}
      {selectedFundAdvisors && (
        <ManageAdvisors
          isOpen={showManageAdvisors}
          onClose={() => {
            setShowManageAdvisors(false);
            setSelectedFundAdvisors(null);
          }}
          fundName={selectedFundAdvisors.name}
          fundId={selectedFundAdvisors.address}
          isDonor={isDonorOfFund(
            funds.find((f) => f.id === selectedFundAdvisors.address)?.donor || ""
          )}
          onSuccess={() => refreshFunds()}
        />
      )}

      {/* Pending Grants Modal */}
      {selectedFundGrants && (
        <PendingGrants
          isOpen={showPendingGrants}
          onClose={() => {
            setShowPendingGrants(false);
            setSelectedFundGrants(null);
          }}
          fundName={selectedFundGrants.name}
          fundAddress={selectedFundGrants.address}
          isAdvisor={isDonorOfFund(
            funds.find((f) => f.id === selectedFundGrants.address)?.donor || ""
          )}
          onSuccess={() => refreshFunds()}
        />
      )}
    </main>
  );
}

