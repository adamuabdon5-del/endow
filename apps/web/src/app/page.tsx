"use client";

import React, { useMemo, useRef, useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Hero } from "@/components/layout/Hero";
import { FundsSection } from "@/components/layout/FundsSection";
import { ImpactSection } from "@/components/layout/ImpactSection";
import { NonprofitsSection } from "@/components/layout/NonprofitsSection";
import { CreateFundModal } from "@/components/layout/CreateFundModal";
import { GrantModal } from "@/components/layout/GrantModal";
import { DepositModal } from "@/components/layout/DepositModal";
import { ManageAdvisors } from "@/components/layout/ManageAdvisors";
import { PendingGrants } from "@/components/layout/PendingGrants";
import { useToast } from "@/components/ui";
import { useWallet } from "@/lib/WalletContext";
import { Nonprofit } from "@/lib/stellar";
import { verifyNonprofit } from "@/lib/verification";
import { useUserFunds, useFundAdvisors, isFundAdvisor } from "@/lib/hooks";
import { getContractConfig } from "@/lib/config";
import type { NonprofitVerification } from "@/lib/verification";
import type { DAFund } from "@/lib/stellar";

export default function Home() {
  const { connected, address } = useWallet();
  const toast = useToast();
  const config = useMemo(() => getContractConfig(), []);

  const { data: onChainFunds, error: fundsError, isLoading: fundsLoading, mutate: refreshFunds } = useUserFunds();
  const funds: DAFund[] = onChainFunds ?? [];

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showGrantModal, setShowGrantModal] = useState(false);
  const [selectedNonprofit, setSelectedNonprofit] = useState<Nonprofit | null>(null);
  const [selectedFund, setSelectedFund] = useState<DAFund | null>(null);

  const [showDepositModal, setShowDepositModal] = useState(false);
  const [showManageAdvisors, setShowManageAdvisors] = useState(false);
  const [showPendingGrants, setShowPendingGrants] = useState(false);

  const { data: selectedFundAdvisors } = useFundAdvisors(selectedFund?.id ?? null);

  const [verifyingNonprofit, setVerifyingNonprofit] = useState<string | null>(null);
  const [verificationResults, setVerificationResults] = useState<Record<string, NonprofitVerification>>({});

  const nonprofitsRef = useRef<HTMLElement>(null);
  const scrollToNonprofits = () => nonprofitsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const isDonorOfFund = (fundDonor: string): boolean =>
    Boolean(connected && address && fundDonor === address);

  const isAdvisorOfFund = (fund: DAFund): boolean => {
    if (!connected || !address) return false;
    const advisors =
      selectedFund?.id === fund.id && selectedFundAdvisors !== undefined
        ? selectedFundAdvisors
        : fund.advisors;
    return isFundAdvisor(address, advisors, fund.donor);
  };

  const handleVerifyNonprofit = async (nonprofit: Nonprofit) => {
    setVerifyingNonprofit(nonprofit.id);
    try {
      const digits = nonprofit.stellarAddress.replace(/[^0-9]/g, "").slice(0, 9);
      const ein = digits.length === 9 ? digits : "123456789";
      const result = await verifyNonprofit(ein);
      if (result.success && result.data) {
        setVerificationResults((prev) => ({ ...prev, [nonprofit.id]: result.data! }));
        toast.success(
          result.data.status === "verified" ? "501(c)(3) verified" : "Verification complete",
          `${nonprofit.name} · EIN ${result.data.ein}`
        );
      } else {
        toast.error("Verification failed", result.error ?? "Unknown error");
      }
    } catch (err: any) {
      toast.error("Verification failed", err.message);
    } finally {
      setVerifyingNonprofit(null);
    }
  };

  const openGrantFor = (np: Nonprofit, fundOverride?: DAFund) => {
    const fund = fundOverride ?? selectedFund ?? funds[0] ?? null;
    if (!fund) {
      toast.info("Create a DAF fund first", "You need an on-chain fund before recommending a grant.");
      return;
    }
    setSelectedFund(fund);
    setSelectedNonprofit(np);
    setShowGrantModal(true);
  };

  return (
    <main
      style={{
        maxWidth: "1100px",
        margin: "0 auto",
        padding: "0 var(--space-lg) var(--space-3xl)",
      }}
    >
      <Navbar />

      <Hero onCreateFund={() => setShowCreateModal(true)} onExplore={scrollToNonprofits} />

      <div className="content-grid">
        <FundsSection
          funds={funds}
          isLoading={fundsLoading}
          error={fundsError}
          configMissing={config.missing}
          configNetwork={config.network}
          onRefresh={() => refreshFunds()}
          onCreate={() => setShowCreateModal(true)}
          onDeposit={(f) => {
            setSelectedFund(f);
            setShowDepositModal(true);
          }}
          onManageAdvisors={(f) => {
            setSelectedFund(f);
            setShowManageAdvisors(true);
          }}
          onRecommendGrant={(f) => {
            setSelectedFund(f);
            // Opening from a FundCard: no recipient chosen yet — let the
            // user pick one (or enter a custom address) inside GrantModal.
            setSelectedNonprofit(null);
            setShowGrantModal(true);
          }}
          onReviewGrants={(f) => {
            setSelectedFund(f);
            setShowPendingGrants(true);
          }}
        />

        <ImpactSection funds={funds} />
      </div>

      <NonprofitsSection
        connected={connected}
        hasFunds={funds.length > 0}
        verifyingId={verifyingNonprofit}
        verificationResults={verificationResults}
        onVerify={handleVerifyNonprofit}
        onRecommendGrant={(np) => openGrantFor(np)}
        sectionRef={nonprofitsRef}
      />

      <CreateFundModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={() => refreshFunds()}
      />

      <GrantModal
        isOpen={showGrantModal}
        onClose={() => setShowGrantModal(false)}
        nonprofit={selectedNonprofit}
        fund={selectedFund ?? funds[0] ?? null}
        funds={funds}
        onFundChange={setSelectedFund}
        onSuccess={() => refreshFunds()}
      />

      {selectedFund && (
        <DepositModal
          isOpen={showDepositModal}
          onClose={() => {
            setShowDepositModal(false);
          }}
          fundName={selectedFund.name}
          fundAddress={selectedFund.id}
          onSuccess={() => refreshFunds()}
        />
      )}

      {selectedFund && (
        <ManageAdvisors
          isOpen={showManageAdvisors}
          onClose={() => setShowManageAdvisors(false)}
          fundName={selectedFund.name}
          fundId={selectedFund.id}
          isDonor={isDonorOfFund(selectedFund.donor)}
          onSuccess={() => refreshFunds()}
        />
      )}

      {selectedFund && (
        <PendingGrants
          isOpen={showPendingGrants}
          onClose={() => setShowPendingGrants(false)}
          fundName={selectedFund.name}
          fundAddress={selectedFund.id}
          isAdvisor={isAdvisorOfFund(selectedFund)}
          onSuccess={() => refreshFunds()}
        />
      )}
    </main>
  );
}
