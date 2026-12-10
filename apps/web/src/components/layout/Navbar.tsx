"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { mutate } from "swr";
import { Status } from "@/components/ui";
import { WalletButton } from "@/components/layout/WalletButton";
import {
  listNetworks,
  getActiveNetworkName,
  setActiveNetwork,
} from "@/lib/network";
import { getContractConfig } from "@/lib/config";
import type { NetworkName } from "@/lib/network";

function revalidateAll() {
  mutate(() => true, undefined, { revalidate: true });
}

export function Navbar() {
  const [activeNetwork, setActiveNetworkState] = useState<NetworkName>("testnet");
  const [networks, setNetworks] = useState<{ name: string; label: string }[]>([]);
  const [missingContracts, setMissingContracts] = useState(false);
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNetworks(listNetworks());
    const current = getActiveNetworkName();
    setActiveNetworkState(current);
    setMissingContracts(!getContractConfig().fullyConfigured);
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const handleNetworkChange = useCallback((name: string) => {
    setActiveNetwork(name);
    setActiveNetworkState(name as NetworkName);
    setMissingContracts(!getContractConfig().fullyConfigured);
    setOpen(false);
    revalidateAll();
  }, []);

  const activeLabel =
    networks.find((n) => n.name === activeNetwork)?.label ?? activeNetwork;
  const statusVariant = missingContracts ? "error" : "pending";

  return (
    <nav
      className="navbar"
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
        <div ref={dropdownRef} style={{ position: "relative" }}>
          <button
            onClick={() => setOpen((v) => !v)}
            aria-haspopup="listbox"
            aria-expanded={open}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              padding: 0,
              display: "flex",
              alignItems: "center",
              gap: "4px",
            }}
            title={missingContracts ? "Some contract addresses are not configured" : undefined}
          >
            <Status status={statusVariant}>{activeLabel}</Status>
            {/* Animated chevron rotates 180° when open */}
            <svg
              width="10"
              height="10"
              viewBox="0 0 10 10"
              fill="none"
              style={{
                color: missingContracts ? "var(--error-text)" : "var(--pending-text)",
                transform: open ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 0.15s ease-out",
                flexShrink: 0,
              }}
            >
              <path
                d="M1 3l4 4 4-4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
        <WalletButton />
      </div>
    </nav>
  );
}
