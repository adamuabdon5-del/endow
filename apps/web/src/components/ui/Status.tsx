import React from "react";

interface StatusProps {
  status: "verified" | "pending" | "error";
  children: React.ReactNode;
  className?: string;
}

export function Status({ status, children, className = "" }: StatusProps) {
  return (
    <span className={`status status--${status} ${className}`.trim()}>
      {children}
    </span>
  );
}

