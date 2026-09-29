"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { getExplorerBase } from "@/lib/network";

export type ToastKind = "success" | "error" | "info";

export interface Toast {
  id: number;
  kind: ToastKind;
  title: string;
  description?: string;
  txHash?: string;
}

interface ToastContextType {
  toasts: Toast[];
  push: (t: Omit<Toast, "id">) => void;
  dismiss: (id: number) => void;
  success: (title: string, description?: string, txHash?: string) => void;
  error: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

let nextId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (t: Omit<Toast, "id">) => {
      const id = nextId++;
      setToasts((prev) => [...prev.slice(-3), { ...t, id }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
      }, 6000);
    },
    []
  );

  const success = useCallback(
    (title: string, description?: string, txHash?: string) => push({ kind: "success", title, description, txHash }),
    [push]
  );
  const error = useCallback(
    (title: string, description?: string) => push({ kind: "error", title, description }),
    [push]
  );
  const info = useCallback(
    (title: string, description?: string) => push({ kind: "info", title, description }),
    [push]
  );

  return (
    <ToastContext.Provider value={{ toasts, push, dismiss, success, error, info }}>
      {children}
      <div className="toast-viewport" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.kind}`}>
            <span className="toast__icon" aria-hidden="true">
              {t.kind === "success" ? <CheckCircle2 size={18} /> : t.kind === "error" ? <AlertCircle size={18} /> : <Info size={18} />}
            </span>
            <div className="toast__body">
              <strong className="toast__title">{t.title}</strong>
              {t.description && <p className="toast__desc">{t.description}</p>}
              {t.txHash && (
                <a
                  className="toast__link"
                  href={`${getExplorerBase()}/tx/${t.txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View transaction ↗
                </a>
              )}
            </div>
            <button className="toast__close" onClick={() => dismiss(t.id)} aria-label="Dismiss notification">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
