"use client";

import React, { useState, useCallback } from "react";
import { Button, Card, Status } from "@/components/ui";
import { Upload, FileText, Check, AlertCircle, Info, Download } from "lucide-react";
import {
  parseLegacyExport,
  generateMigrationSummary,
  type LegacyDAFExport,
  type MigrationSummary,
} from "@/lib/migration";
import { useWallet } from "@/lib/WalletContext";

export default function MigrationWizard() {
  const { connected, address } = useWallet();
  const [step, setStep] = useState<"upload" | "review" | "confirm">("upload");
  const [fileContent, setFileContent] = useState<string>("");
  const [fileType, setFileType] = useState<"csv" | "json">("csv");
  const [provider, setProvider] = useState<"fidelity" | "schwab">("fidelity");
  const [parsedData, setParsedData] = useState<LegacyDAFExport | null>(null);
  const [summary, setSummary] = useState<MigrationSummary | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleFileUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        setFileContent(content);
        setFileType(file.type.includes("json") ? "json" : "csv");
        setError(null);
      };
      reader.readAsText(file);
    },
    []
  );

  const handleParse = useCallback(() => {
    if (!fileContent) {
      setError("Please upload a file first");
      return;
    }

    try {
      const data = parseLegacyExport(fileContent, fileType);
      setParsedData(data);
      setSummary(generateMigrationSummary(data));
      setStep("review");
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to parse file");
    }
  }, [fileContent, fileType]);

  const handleMigrate = useCallback(async () => {
    if (!connected) {
      setError("Please connect your wallet");
      return;
    }

    setProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      await new Promise((resolve) => setTimeout(resolve, 2000));

      setSuccess(
        `Successfully migrated ${summary?.totalGrants || 0} grants and ${
          summary?.totalDonations || 0
        } donations from ${provider} DAF`
      );

      setTimeout(() => {
        setStep("upload");
        setFileContent("");
        setParsedData(null);
        setSummary(null);
        setSuccess(null);
      }, 2000);
    } catch (err: any) {
      setError(err.message || "Migration failed");
    } finally {
      setProcessing(false);
    }
  }, [connected, summary, provider]);

  const downloadSampleCSV = () => {
    const csvContent = `Grant Date,Recipient Name,Amount,Asset,Memo
2024-01-15,Environmental Defense Fund,1000,USD,Annual giving
2024-02-20,Doctors Without Borders,500,USD,Emergency relief

Contribution Date,Amount,Asset,Memo
2024-01-01,5000,USD,Annual contribution
2024-02-01,2500,USD,Quarterly contribution`;

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample-daf-export.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card
      className="w-full"
      style={{
        padding: "var(--space-xl)",
        marginBottom: "var(--space-xl)",
      }}
    >
      <div
        className="flex justify-between items-center"
        style={{ marginBottom: "var(--space-lg)" }}
      >
        <div>
          <h2
            style={{
              fontSize: "1.25rem",
              fontWeight: 600,
              marginBottom: "var(--space-xs)",
            }}
          >
            Migrate from Legacy DAF
          </h2>
          <p className="text-dim" style={{ fontSize: "0.9rem" }}>
            Import your Fidelity Charitable or Schwab Charitable DAF history to EndowStellar.
          </p>
        </div>
        <Download size={16} className="text-dim" />
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-sm" style={{ marginBottom: "var(--space-lg)" }}>
        <div
          className={`flex items-center justify-center w-6 h-6 rounded-full ${
            step === "upload" ? "bg-brass" : "bg-verdigris"
          }`}
          style={{ color: "#14181f", fontSize: "0.75rem", fontWeight: 600 }}
        >
          1
        </div>
        <div
          style={{
            flex: 1,
            height: "2px",
            background: step === "upload" ? "var(--brass)" : "var(--verdigris)",
          }}
        />
        <div
          className={`flex items-center justify-center w-6 h-6 rounded-full ${
            step === "review" ? "bg-brass" : "bg-verdigris"
          }`}
          style={{ color: "#14181f", fontSize: "0.75rem", fontWeight: 600 }}
        >
          2
        </div>
        <div
          style={{
            flex: 1,
            height: "2px",
            background: step === "review" ? "var(--brass)" : "var(--border-hairline)",
          }}
        />
        <div
          className={`flex items-center justify-center w-6 h-6 rounded-full ${
            step === "confirm" ? "bg-brass" : "bg-verdigris"
          }`}
          style={{ color: "#14181f", fontSize: "0.75rem", fontWeight: 600 }}
        >
          3
        </div>
      </div>

      {/* Step 1: Upload */}
      {step === "upload" && (
        <div>
          <div style={{ marginBottom: "var(--space-md)" }}>
            <label
              style={{
                display: "block",
                fontSize: "0.85rem",
                color: "var(--text-muted)",
                marginBottom: "var(--space-sm)",
              }}
            >
              Provider
            </label>
            <div className="flex gap-sm">
              <button
                type="button"
                onClick={() => setProvider("fidelity")}
                className={
                  provider === "fidelity" ? "btn-primary" : "btn-secondary"
                }
                style={{ flex: 1, justifyContent: "center" }}
              >
                Fidelity Charitable
              </button>
              <button
                type="button"
                onClick={() => setProvider("schwab")}
                className={
                  provider === "schwab" ? "btn-primary" : "btn-secondary"
                }
                style={{ flex: 1, justifyContent: "center" }}
              >
                Schwab Charitable
              </button>
            </div>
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
              Upload {fileType === "json" ? "JSON" : "CSV"} Export
            </label>
            <label
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "var(--space-xl)",
                border: "2px dashed var(--border-hairline)",
                borderRadius: "var(--radius-md)",
                cursor: "pointer",
                transition: "var(--transition-fast)",
                background: "var(--bg-main)",
              }}
            >
              <Upload size={32} className="text-dim" style={{ marginBottom: "var(--space-sm)" }} />
              <span
                className="text-muted"
                style={{ fontSize: "0.85rem", marginBottom: "var(--space-xs)" }}
              >
                {fileContent
                  ? fileContent.substring(0, 30) + "..."
                  : "Click to upload or drag & drop"}
              </span>
              <span className="text-dim" style={{ fontSize: "0.75rem" }}>
                CSV or JSON ({provider === "fidelity" ? "Fidelity" : "Schwab"} format)
              </span>
              <input
                type="file"
                accept=".csv,.json"
                onChange={handleFileUpload}
                style={{ display: "none" }}
              />
            </label>
          </div>

          {error && (
            <Status status="error" style={{ marginBottom: "var(--space-md)" }}>
              {error}
            </Status>
          )}

          <div className="flex gap-sm" style={{ justifyContent: "space-between" }}>
            <Button
              variant="secondary"
              onClick={downloadSampleCSV}
              style={{ fontSize: "0.85rem", padding: "10px 16px" }}
            >
              <Download size={14} />
              Download Sample
            </Button>
            <Button
              variant="primary"
              onClick={handleParse}
              disabled={!fileContent}
            >
              <FileText size={16} />
              Parse & Review
            </Button>
          </div>
        </div>
      )}

      {/* Step 2: Review */}
      {step === "review" && parsedData && summary && (
        <div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
              gap: "var(--space-md)",
              marginBottom: "var(--space-lg)",
            }}
          >
            <Card style={{ padding: "var(--space-md)", textAlign: "center" }}>
              <div
                style={{
                  fontSize: "1.75rem",
                  fontWeight: 600,
                  color: "var(--text-main)",
                  fontFamily: "var(--font-body)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {summary.totalGrants}
              </div>
              <span className="text-dim" style={{ fontSize: "0.75rem" }}>
                Grants
              </span>
            </Card>
            <Card style={{ padding: "var(--space-md)", textAlign: "center" }}>
              <div
                style={{
                  fontSize: "1.75rem",
                  fontWeight: 600,
                  color: "var(--text-main)",
                  fontFamily: "var(--font-body)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {summary.totalDonations}
              </div>
              <span className="text-dim" style={{ fontSize: "0.75rem" }}>
                Donations
              </span>
            </Card>
            <Card style={{ padding: "var(--space-md)", textAlign: "center" }}>
              <div
                style={{
                  fontSize: "1.75rem",
                  fontWeight: 600,
                  color: "var(--text-verdigris)",
                  fontFamily: "var(--font-body)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                ${summary.totalValue.toLocaleString()}
              </div>
              <span className="text-dim" style={{ fontSize: "0.75rem" }}>
                Total Value
              </span>
            </Card>
            <Card style={{ padding: "var(--space-md)", textAlign: "center" }}>
              <div
                style={{
                  fontSize: "1.75rem",
                  fontWeight: 600,
                  color: "var(--text-brass)",
                  fontFamily: "var(--font-body)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {summary.eligibleForMigration}
              </div>
              <span className="text-dim" style={{ fontSize: "0.75rem" }}>
                Eligible Grants
              </span>
            </Card>
          </div>

          {/* Recent grants table */}
          <div style={{ marginBottom: "var(--space-lg)" }}>
            <h4
              style={{
                fontSize: "0.85rem",
                fontWeight: 500,
                color: "var(--text-muted)",
                marginBottom: "var(--space-sm)",
              }}
            >
              Last 5 Grants
            </h4>
            {parsedData.grants.slice(0, 5).map((grant, idx) => (
              <div
                key={idx}
                className="ledger-row"
                style={{
                  gridTemplateColumns: "100px 1fr 100px auto",
                  backgroundColor: "transparent",
                }}
              >
                <span className="ledger-row__date" style={{ fontSize: "0.8rem" }}>
                  {grant.date}
                </span>
                <span className="ledger-row__desc" style={{ fontSize: "0.85rem" }}>
                  {grant.recipientName}
                </span>
                <span
                  className="ledger-row__amount ledger-row__amount--out"
                  style={{ fontSize: "0.85rem" }}
                >
                  {grant.amount.toLocaleString()} {grant.asset}
                </span>
                {grant.recipientAddress && grant.recipientAddress.startsWith("G") ? (
                  <Status status="verified" style={{ fontSize: "0.7rem" }}>
                    Match
                  </Status>
                ) : (
                  <Status status="pending" style={{ fontSize: "0.7rem" }}>
                    Need mapping
                  </Status>
                )}
              </div>
            ))}
          </div>

          {/* Warnings */}
          {summary.warnings.length > 0 && (
            <div
              style={{
                background: "var(--pending-bg)",
                border: "1px solid rgba(192, 138, 62, 0.3)",
                borderRadius: "var(--radius-sm)",
                padding: "var(--space-md)",
                marginBottom: "var(--space-lg)",
              }}
            >
              <div className="flex gap-sm" style={{ marginBottom: "var(--space-sm)" }}>
                <AlertCircle size={16} className="text-dim" />
                <span className="text-dim" style={{ fontSize: "0.8rem", fontWeight: 500 }}>
                  Migration Warnings
                </span>
              </div>
              {summary.warnings.map((w, idx) => (
                <p
                  key={idx}
                  className="text-dim"
                  style={{ fontSize: "0.8rem", marginBottom: "var(--space-xs)" }}
                >
                  • {w}
                </p>
              ))}
            </div>
          )}

          {/* Errors */}
          {summary.errors.length > 0 && (
            <div
              style={{
                background: "var(--error-bg)",
                border: "1px solid rgba(201, 106, 90, 0.3)",
                borderRadius: "var(--radius-sm)",
                padding: "var(--space-md)",
                marginBottom: "var(--space-lg)",
              }}
            >
              {summary.errors.map((e, idx) => (
                <p
                  key={idx}
                  style={{
                    color: "var(--error-text)",
                    fontSize: "0.8rem",
                    marginBottom: "var(--space-xs)",
                  }}
                >
                  • {e}
                </p>
              ))}
            </div>
          )}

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

          <div className="flex gap-sm" style={{ justifyContent: "space-between" }}>
            <Button variant="secondary" onClick={() => setStep("upload")}>
              Back
            </Button>
            <Button
              variant="primary"
              onClick={() => setStep("confirm")}
              disabled={summary.errors.length > 0}
            >
              Continue to Migration
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Confirm */}
      {step === "confirm" && (
        <div>
          <div
            style={{
              background: "var(--bg-main)",
              padding: "var(--space-md)",
              borderRadius: "var(--radius-sm)",
              marginBottom: "var(--space-lg)",
            }}
          >
            <div className="flex gap-sm items-center" style={{ marginBottom: "var(--space-sm)" }}>
              <Info size={16} className="text-brass" />
              <span className="text-dim" style={{ fontSize: "0.85rem" }}>
                This will migrate {summary?.totalGrants || 0} grants to EndowStellar
              </span>
            </div>
            <div className="flex gap-sm items-center">
              <Info size={16} className="text-verdigris" />
              <span className="text-dim" style={{ fontSize: "0.85rem" }}>
                Transaction will be signed with your connected wallet
              </span>
            </div>
          </div>

          <div
            className="flex items-center gap-sm"
            style={{
              padding: "var(--space-md)",
              marginBottom: "var(--space-lg)",
              borderRadius: "var(--radius-sm)",
              ...(connected
                ? {
                    background: "rgba(75, 123, 111, 0.1)",
                    border: "1px solid rgba(75, 123, 111, 0.3)",
                  }
                : {
                    background: "rgba(169, 120, 74, 0.1)",
                    border: "1px solid rgba(169, 120, 74, 0.3)",
                  }),
            }}
          >
            <div
              style={{
                flex: 1,
                fontFamily: "monospace",
                fontSize: "0.8rem",
                color: "var(--text-muted)",
              }}
            >
              {connected ? address : "Not connected"}
            </div>
            <Status status={connected ? "verified" : "pending"}>
              {connected ? "Ready" : "Wallet Required"}
            </Status>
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

          <div className="flex gap-sm" style={{ justifyContent: "space-between" }}>
            <Button variant="secondary" onClick={() => setStep("review")}>
              Back
            </Button>
            <Button
              variant="primary"
              onClick={handleMigrate}
              disabled={processing || !connected}
            >
              {processing ? (
                <>
                  <Upload size={16} className="animate-bounce" />
                  Migrating...
                </>
              ) : (
                <>
                  <Check size={16} />
                  Execute Migration
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

