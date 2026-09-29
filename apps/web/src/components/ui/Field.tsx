import React from "react";

interface FieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
}

export function Field({ label, htmlFor, hint, error, children }: FieldProps) {
  return (
    <div style={{ marginBottom: "var(--space-md)" }}>
      <label
        htmlFor={htmlFor}
        style={{
          display: "block",
          fontSize: "0.85rem",
          fontWeight: 500,
          color: "var(--text-muted)",
          marginBottom: "var(--space-sm)",
        }}
      >
        {label}
      </label>
      {children}
      {hint && !error && (
        <p className="text-dim" style={{ fontSize: "0.75rem", marginTop: "var(--space-xs)" }}>
          {hint}
        </p>
      )}
      {error && (
        <p role="alert" style={{ fontSize: "0.78rem", color: "var(--error-text)", marginTop: "var(--space-xs)" }}>
          {error}
        </p>
      )}
    </div>
  );
}
