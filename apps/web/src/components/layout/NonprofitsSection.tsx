"use client";

import React from "react";
import { Building2, HeartHandshake, Loader2 } from "lucide-react";
import { Button, Card, Status } from "@/components/ui";
import { MOCK_NONPROFITS, Nonprofit } from "@/lib/stellar";
import { formatEIN, getVerificationStatusText, NonprofitVerification } from "@/lib/verification";
import { isValidStellarAddress } from "@/lib/contracts";

interface NonprofitsSectionProps {
  connected: boolean;
  hasFunds: boolean;
  verifyingId: string | null;
  verificationResults: Record<string, NonprofitVerification>;
  onVerify: (np: Nonprofit) => void;
  onRecommendGrant: (np: Nonprofit) => void;
  sectionRef?: React.RefObject<HTMLElement>;
}

export function NonprofitsSection({
  connected,
  hasFunds,
  verifyingId,
  verificationResults,
  onVerify,
  onRecommendGrant,
  sectionRef,
}: NonprofitsSectionProps) {
  return (
    <section ref={sectionRef as any} style={{ marginTop: "var(--space-3xl)" }} aria-labelledby="nonprofits-heading">
      <div style={{ marginBottom: "var(--space-lg)" }}>
        <h2 id="nonprofits-heading" style={{ fontSize: "1.4rem", fontWeight: 600 }}>
          Verified Nonprofits
        </h2>
        <p className="text-muted" style={{ fontSize: "0.9rem" }}>
          Recommend DAF grants directly to 501(c)(3) tax-exempt organizations.
        </p>
      </div>

      <div className="nonprofits-grid">
        {MOCK_NONPROFITS.map((np) => {
          const verification = verificationResults[np.id];
          const isVerifying = verifyingId === np.id;
          const addressValid = isValidStellarAddress(np.stellarAddress);

          return (
            <Card key={np.id} variant="protocol" className="w-full" style={{ padding: "var(--space-lg)" }}>
              <div style={{ marginBottom: "var(--space-md)" }}>
                <div className="flex gap-sm items-center" style={{ marginBottom: "var(--space-sm)", flexWrap: "wrap" }}>
                  <Status status="verified">Verified nonprofit</Status>
                  {!addressValid && <Status status="error">Placeholder address</Status>}
                  {verification && (
                    <Status status={verification.status === "verified" ? "verified" : "error"}>
                      {getVerificationStatusText(verification)}
                    </Status>
                  )}
                </div>
                <p className="text-dim" style={{ fontSize: "0.75rem", marginBottom: "var(--space-xs)" }}>
                  {np.category}
                </p>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 600, marginBottom: "var(--space-xs)" }}>
                  {np.name}
                </h3>
                <p className="text-muted" style={{ fontSize: "0.9rem", lineHeight: 1.5 }}>
                  {np.description}
                </p>

                {verification && verification.status === "verified" && (
                  <div
                    style={{
                      marginTop: "var(--space-sm)",
                      padding: "var(--space-sm)",
                      background: "var(--bg-main)",
                      borderRadius: "var(--radius-sm)",
                    }}
                  >
                    <span className="text-dim" style={{ fontSize: "0.75rem" }}>
                      EIN: {formatEIN(verification.ein)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex gap-sm">
                <Button
                  variant="secondary"
                  onClick={() => onVerify(np)}
                  loading={isVerifying}
                  style={{ padding: "8px 12px", fontSize: "0.8rem" }}
                  aria-label={`Verify ${np.name}`}
                >
                  {!isVerifying && <Building2 size={14} aria-hidden="true" />}
                  Verify
                </Button>
                <Button
                  variant="primary"
                  className="w-full"
                  style={{ justifyContent: "center" }}
                  onClick={() => onRecommendGrant(np)}
                  disabled={!connected || !hasFunds || !addressValid}
                  title={!addressValid ? "Recipient address is a placeholder — replace with a real G... address" : undefined}
                >
                  <HeartHandshake size={16} aria-hidden="true" />
                  Recommend Grant
                </Button>
              </div>
              {!addressValid && (
                <p className="text-dim" style={{ fontSize: "0.75rem", marginTop: "var(--space-sm)" }}>
                  Grant disabled: set a real Stellar address for this nonprofit in <code>lib/stellar.ts</code>.
                </p>
              )}
            </Card>
          );
        })}
      </div>
    </section>
  );
}
