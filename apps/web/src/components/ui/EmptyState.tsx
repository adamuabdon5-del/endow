import React from "react";
import { Button } from "./Button";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({ title, description, actionLabel, onAction, icon }: EmptyStateProps) {
  return (
    <div className="empty-state" role="status">
      {icon && <div className="empty-state__icon" aria-hidden="true">{icon}</div>}
      <h3 className="empty-state__title">{title}</h3>
      <p className="empty-state__desc">{description}</p>
      {actionLabel && onAction && (
        <Button variant="primary" onClick={onAction} style={{ marginTop: "var(--space-md)" }}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

interface ConfigBannerProps {
  missing: string[];
  network: string;
}

export function ConfigBanner({ missing, network }: ConfigBannerProps) {
  if (missing.length === 0) return null;
  return (
    <div className="config-banner" role="alert">
      <strong>Contracts not configured for {network}.</strong>
      <span>
        {" "}Deploy contracts, then set: <code>{missing.join(", ")}</code>. Reads/writes are disabled until then.
      </span>
    </div>
  );
}
