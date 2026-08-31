/**
 * DAF Migration Service
 *
 * Handles import of legacy donor-advised fund data from:
 * - Fidelity Charitable (CSV export)
 * - Schwab Charitable (CSV export)
 * - Schwab Charitable (JSON export)
 *
 * Legacy providers don't expose APIs for direct integration,
 * so we use CSV/JSON file uploads.
 */

export interface LegacyGrant {
  date: string;
  recipientName: string;
  recipientAddress?: string;
  amount: number;
  asset: string;
  memo?: string;
}

export interface LegacyDonation {
  date: string;
  amount: number;
  asset: string;
  memo?: string;
}

export interface LegacyNonprofit {
  name: string;
  ein: string;
  address: string;
  city: string;
  state: string;
  zip: string;
}

export interface LegacyDAFExport {
  provider: "fidelity" | "schwab";
  donorName: string;
  donorAddress: string;
  accountNumber: string;
  grants: LegacyGrant[];
  donations: LegacyDonation[];
  nonprofits: LegacyNonprofit[];
  totalBalance: number;
  balanceAsset: string;
  exportDate: string;
}

export interface MigrationSummary {
  totalGrants: number;
  totalDonations: number;
  totalValue: number;
  nonprofits: number;
  eligibleForMigration: number;
  warnings: string[];
  errors: string[];
}

/**
 * Parse CSV content into structured data
 */
function parseCSV(csv: string): string[][] {
  const lines = csv.trim().split("\n");
  return lines.map((line) => {
    const values: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"' && (i === 0 || line[i - 1] !== "\\")) {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        values.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    values.push(current.trim());
    return values;
  });
}

/**
 * Parse Fidelity Charitable CSV export
 */
export function parseFidelityCSV(csv: string): LegacyDAFExport {
  const rows = parseCSV(csv);
  const headers = rows[0].map((h) => h.toLowerCase().replace(/\s+/g, "_"));

  const grants: LegacyGrant[] = [];
  const donations: LegacyDonation[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      record[h] = row[idx] || "";
    });

    if (record["grant_date"] || record["date"]) {
      grants.push({
        date: record["grant_date"] || record["date"] || "",
        recipientName: record["recipient_name"] || record["charity_name"] || "",
        amount: parseFloat(record["amount"] || record["grant_amount"] || "0"),
        asset: record["asset"] || "USD",
        memo: record["memo"] || record["purpose"] || "",
      });
    }

    if (record["contribution_date"] || record["donation_date"]) {
      donations.push({
        date: record["contribution_date"] || record["donation_date"] || "",
        amount: parseFloat(record["amount"] || "0"),
        asset: record["asset"] || "USD",
        memo: record["memo"] || "",
      });
    }
  }

  return {
    provider: "fidelity",
    donorName: "Unknown",
    donorAddress: "Unknown",
    accountNumber: "Unknown",
    grants,
    donations,
    nonprofits: [],
    totalBalance: 0,
    balanceAsset: "USD",
    exportDate: new Date().toISOString(),
  };
}

/**
 * Parse Schwab Charitable CSV export
 */
export function parseSchwabCSV(csv: string): LegacyDAFExport {
  const rows = parseCSV(csv);
  const headers = rows[0].map((h) => h.toLowerCase().replace(/\s+/g, "_"));

  const grants: LegacyGrant[] = [];
  const donations: LegacyDonation[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      record[h] = row[idx] || "";
    });

    if (record["grant_date"] || record["date"]) {
      grants.push({
        date: record["grant_date"] || record["date"] || "",
        recipientName: record["organization_name"] || record["charity_name"] || "",
        amount: parseFloat(record["grant_amount"] || record["amount"] || "0"),
        asset: record["asset"] || "USD",
        memo: record["reason"] || record["purpose"] || "",
      });
    }

    if (record["contribution_date"] || record["donation_date"]) {
      donations.push({
        date: record["contribution_date"] || record["donation_date"] || "",
        amount: parseFloat(record["amount"] || "0"),
        asset: record["asset"] || "USD",
        memo: record["memo"] || "",
      });
    }
  }

  return {
    provider: "schwab",
    donorName: "Unknown",
    donorAddress: "Unknown",
    accountNumber: "Unknown",
    grants,
    donations,
    nonprofits: [],
    totalBalance: 0,
    balanceAsset: "USD",
    exportDate: new Date().toISOString(),
  };
}

/**
 * Parse legacy DAF JSON export
 */
export function parseJSONExport(json: string): LegacyDAFExport {
  try {
    const data = JSON.parse(json);
    return {
      provider: data.provider || "fidelity",
      donorName: data.donor_name || "Unknown",
      donorAddress: data.donor_address || "Unknown",
      accountNumber: data.account_number || "Unknown",
      grants: (data.grants || []).map((g: any) => ({
        date: g.date || "",
        recipientName: g.recipient_name || "",
        recipientAddress: g.recipient_address,
        amount: parseFloat(g.amount || 0),
        asset: g.asset || "USD",
        memo: g.memo || "",
      })),
      donations: (data.donations || []).map((d: any) => ({
        date: d.date || "",
        amount: parseFloat(d.amount || 0),
        asset: d.asset || "USD",
        memo: d.memo || "",
      })),
      nonprofits: data.nonprofits || [],
      totalBalance: parseFloat(data.total_balance || 0),
      balanceAsset: data.balance_asset || "USD",
      exportDate: data.export_date || new Date().toISOString(),
    };
  } catch {
    throw new Error("Invalid JSON format");
  }
}

/**
 * Detect file type and parse accordingly
 */
export function parseLegacyExport(fileContent: string, fileType: "csv" | "json"): LegacyDAFExport {
  if (fileType === "json") {
    return parseJSONExport(fileContent);
  }

  // Try Fidelity first, then Schwab
  try {
    return parseFidelityCSV(fileContent);
  } catch {
    try {
      return parseSchwabCSV(fileContent);
    } catch {
      throw new Error("Unable to parse file. Ensure it's a valid Fidelity or Schwab CSV.");
    }
  }
}

/**
 * Generate migration summary from parsed data
 */
export function generateMigrationSummary(data: LegacyDAFExport): MigrationSummary {
  const warnings: string[] = [];
  const errors: string[] = [];

  // Check for unverified nonprofits
  const uniqueRecipients = new Set(
    data.grants.map((g) => g.recipientName)
  );

  // Calculate totals
  const totalGrants = data.grants.reduce((sum, g) => sum + g.amount, 0);
  const totalDonations = data.donations.reduce((sum, d) => sum + d.amount, 0);
  const totalValue = data.totalBalance;

  // Check for warnings
  if (totalGrants > totalDonations) {
    warnings.push("Grant total exceeds contribution total — review historical data");
  }

  if (data.grants.length > 0) {
    const unverified = data.grants.filter(
      (g) => !g.recipientAddress || g.recipientAddress.startsWith("NOTFOUND")
    ).length;
    if (unverified > 0) {
      warnings.push(
        `${unverified} grants have unrecognized recipient names — these will need manual mapping`
      );
    }
  }

  if (data.totalBalance === 0) {
    warnings.push("No account balance found in export — verify file completeness");
  }

  const eligibleForMigration = data.grants.filter(
    (g) => g.recipientAddress && g.recipientAddress.startsWith("G")
  ).length;

  return {
    totalGrants: data.grants.length,
    totalDonations: data.donations.length,
    totalValue,
    nonprofits: uniqueRecipients.size,
    eligibleForMigration,
    warnings,
    errors,
  };
}
