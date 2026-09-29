import React from "react";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  width?: string | number;
  height?: string | number;
  rounded?: boolean;
}

export function Skeleton({ width, height = 16, rounded = false, className = "", style, ...props }: SkeletonProps) {
  return (
    <div
      className={`skeleton ${rounded ? "skeleton--rounded" : ""} ${className}`.trim()}
      style={{ width, height, ...style }}
      aria-hidden="true"
      {...props}
    />
  );
}

export function FundCardSkeleton() {
  return (
    <div className="card w-full" style={{ padding: "var(--space-lg)" }} aria-label="Loading fund">
      <Skeleton height={20} width="60%" style={{ marginBottom: "var(--space-sm)" }} />
      <Skeleton height={14} width="40%" style={{ marginBottom: "var(--space-md)" }} />
      <Skeleton height={64} style={{ marginBottom: "var(--space-md)" }} />
      <div className="flex gap-sm">
        <Skeleton height={38} style={{ flex: 1 }} />
        <Skeleton height={38} style={{ flex: 1 }} />
      </div>
    </div>
  );
}

export function LedgerSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-label="Loading activity">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="ledger-row">
          <Skeleton height={14} width={64} />
          <Skeleton height={14} width="70%" />
          <Skeleton height={14} width={72} />
        </div>
      ))}
    </div>
  );
}
