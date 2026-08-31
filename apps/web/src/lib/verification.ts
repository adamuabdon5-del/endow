/**
 * Nonprofit Verification Service
 * 
 * Provides verification of 501(c)(3) nonprofit status via EIN lookup.
 * Currently uses a mock implementation that simulates IRS verification.
 * Replace the verifyNonprofit call with real IRS Business Master File API for production.
 */

export interface NonprofitVerification {
  ein: string;
  name: string;
  status: "verified" | "pending" | "not_found" | "revoked";
  deductionEligible: boolean;
  revocationDate?: string;
  revocationReason?: string;
  lastVerified: string;
}

export interface VerificationResult {
  success: boolean;
  data?: NonprofitVerification;
  error?: string;
}

// Mock database of verified nonprofits (simulates IRS Business Master File)
const MOCK_VERIFIED_NONPROFITS: Record<string, NonprofitVerification> = {
  "123456789": {
    ein: "123456789",
    name: "Stellar Education Foundation",
    status: "verified",
    deductionEligible: true,
    lastVerified: "2026-08-31T00:00:00Z",
  },
  "987654321": {
    ein: "987654321",
    name: "Clean Ocean Action",
    status: "verified",
    deductionEligible: true,
    lastVerified: "2026-08-31T00:00:00Z",
  },
  "456789123": {
    ein: "456789123",
    name: "Global Relief Initiative",
    status: "verified",
    deductionEligible: true,
    lastVerified: "2026-08-31T00:00:00Z",
  },
  "111111111": {
    ein: "111111111",
    name: "Revoked Charity Example",
    status: "revoked",
    deductionEligible: false,
    revocationDate: "2024-06-15",
    revocationReason: "Failure to file Form 990 for 3 consecutive years",
    lastVerified: "2026-08-31T00:00:00Z",
  },
};

/**
 * Verify a nonprofit by EIN
 * 
 * In production, this should call:
 * - IRS Business Master File (BMF) via AWS or third-party provider
 * - ProPublica Nonprofit Explorer API
 * - IRS Tax Exempt Organization Search API
 * 
 * @param ein - 9-digit Employer Identification Number
 * @returns Verification result with status and details
 */
export async function verifyNonprofit(ein: string): Promise<VerificationResult> {
  // Simulate API delay
  await new Promise((resolve) => setTimeout(resolve, 800 + Math.random() * 700));

  // Validate EIN format
  if (!/^\d{9}$/.test(ein)) {
    return {
      success: false,
      error: "Invalid EIN format. EIN must be 9 digits.",
    };
  }

  const verification = MOCK_VERIFIED_NONPROFITS[ein];

  if (!verification) {
    return {
      success: true,
      data: {
        ein,
        name: "Unknown Organization",
        status: "not_found",
        deductionEligible: false,
        lastVerified: new Date().toISOString(),
      },
    };
  }

  return {
    success: true,
    data: verification,
  };
}

/**
 * Batch verify multiple nonprofits
 */
export async function batchVerifyNonprofits(
  eins: string[]
): Promise<Map<string, VerificationResult>> {
  const results = new Map<string, VerificationResult>();

  // Process in parallel with rate limiting
  const batchSize = 5;
  for (let i = 0; i < eins.length; i += batchSize) {
    const batch = eins.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(async (ein) => {
        const result = await verifyNonprofit(ein);
        return { ein, result } as const;
      })
    );

    batchResults.forEach(({ ein, result }) => {
      results.set(ein, result);
    });
  }

  return results;
}

/**
 * Check if a nonprofit is eligible for tax-deductible donations
 */
export function isEligibleForDeduction(
  verification: NonprofitVerification | undefined
): boolean {
  if (!verification) return false;
  return verification.status === "verified" && verification.deductionEligible;
}

/**
 * Get display status text for verification
 */
export function getVerificationStatusText(
  verification: NonprofitVerification | undefined
): string {
  if (!verification) return "Not verified";

  switch (verification.status) {
    case "verified":
      return "501(c)(3) Verified";
    case "pending":
      return "Verification Pending";
    case "revoked":
      return "Status Revoked";
    case "not_found":
      return "Not Found in IRS Records";
    default:
      return "Unknown";
  }
}

/**
 * Format EIN for display (XX-XXXXXXX)
 */
export function formatEIN(ein: string): string {
  if (ein.length !== 9) return ein;
  return `${ein.slice(0, 2)}-${ein.slice(2)}`;
}

