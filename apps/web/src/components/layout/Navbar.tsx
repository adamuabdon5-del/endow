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

          {open && networks.length > 0 && (
            <ul
              role="listbox"
              aria-label="Select network"
              style={{
                position: "absolute",
                top: "calc(100% + 8px)",
                right: 0,
                background: "var(--bg-surface-raised)",
                border: "1px solid var(--border-hairline)",
                borderRadius: "var(--radius-md)",
                padding: "6px",
                minWidth: "140px",
                zIndex: 500,
                listStyle: "none",
                display: "flex",
                flexDirection: "column",
                gap: "2px",
                boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
              }}
            >
              {networks.map(({ name, label }) => {
                const isActive = name === activeNetwork;
                const networkMissing = isActive ? !getContractConfig().fullyConfigured : false;
                return (
                  <li key={name} role="option" aria-selected={isActive}>
                    <button
                      onClick={() => handleNetworkChange(name)}
                      style={{
                        width: "100%",
                        background: isActive ? "var(--bg-surface-hover)" : "transparent",
                        border: "none",
                        borderRadius: "var(--radius-sm)",
                        color: isActive ? "var(--text-main)" : "var(--text-muted)",
                        cursor: "pointer",
                        padding: "8px 10px",
                        fontSize: "0.85rem",
                        fontFamily: "var(--font-body)",
                        fontWeight: isActive ? 600 : 400,
                        textAlign: "left",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        transition: "var(--transition-fast)",
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          (e.currentTarget as HTMLButtonElement).style.background =
                            "var(--bg-surface-hover)";
                          (e.currentTarget as HTMLButtonElement).style.color =
                            "var(--text-main)";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          (e.currentTarget as HTMLButtonElement).style.background =
                            "transparent";
                          (e.currentTarget as HTMLButtonElement).style.color =
                            "var(--text-muted)";
                        }
                      }}
                    >
                      <span>{label}</span>
                      {isActive && (
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 12 12"
                          fill="none"
                          style={{
                            color: networkMissing ? "var(--error-text)" : "var(--verified-text)",
                            flexShrink: 0,
                          }}
                        >
                          <path
                            d="M2 6l3 3 5-5"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <WalletButton />
      </div>
    </nav>
  );
}

// c43: style - justifyContent:space-between separates label from checkmark 
