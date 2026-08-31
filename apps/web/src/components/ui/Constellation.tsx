import React from "react";

interface ConstellationProps {
  className?: string;
}

/**
 * Constellation SVG showing the EndowStellar flow:
 * Donor → Fund → Grant → Nonprofit
 * 
 * This is the signature motif of the design system.
 * Use it in the hero and wherever an actual disbursement path is shown.
 */
export function Constellation({ className = "" }: ConstellationProps) {
  return (
    <svg
      viewBox="0 0 400 60"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Donor to Fund to Grant to Nonprofit flow"
    >
      {/* Connecting line - draws in on load */}
      <line
        x1="40"
        y1="30"
        x2="120"
        y2="30"
        stroke="var(--verdigris)"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="constellation-line"
      />
      <line
        x1="120"
        y1="30"
        x2="200"
        y2="30"
        stroke="var(--verdigris)"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="constellation-line"
        style={{ animationDelay: "0.2s" }}
      />
      <line
        x1="200"
        y1="30"
        x2="280"
        y2="30"
        stroke="var(--verdigris)"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="constellation-line"
        style={{ animationDelay: "0.4s" }}
      />
      <line
        x1="280"
        y1="30"
        x2="360"
        y2="30"
        stroke="var(--verdigris)"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="constellation-line"
        style={{ animationDelay: "0.6s" }}
      />

      {/* Donor node - brass */}
      <circle cx="40" cy="30" r="6" fill="var(--brass)" />
      <text x="40" y="50" textAnchor="middle" fill="var(--text-muted)" fontSize="10" fontFamily="var(--font-body)">
        Donor
      </text>

      {/* Fund node - brass */}
      <circle cx="120" cy="30" r="6" fill="var(--brass)" />
      <text x="120" y="50" textAnchor="middle" fill="var(--text-muted)" fontSize="10" fontFamily="var(--font-body)">
        Fund
      </text>

      {/* Grant node - verdigris */}
      <circle cx="200" cy="30" r="6" fill="var(--verdigris)" />
      <text x="200" y="50" textAnchor="middle" fill="var(--text-muted)" fontSize="10" fontFamily="var(--font-body)">
        Grant
      </text>

      {/* Nonprofit node - verdigris */}
      <circle cx="280" cy="30" r="6" fill="var(--verdigris)" />
      <text x="280" y="50" textAnchor="middle" fill="var(--text-muted)" fontSize="10" fontFamily="var(--font-body)">
        Nonprofit
      </text>

      {/* Star endpoint */}
      <circle cx="360" cy="30" r="5" fill="var(--verdigris)" />
      <circle cx="360" cy="30" r="8" fill="none" stroke="var(--verdigris)" strokeWidth="0.5" opacity="0.5" />
    </svg>
  );
}

