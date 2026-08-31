import React from "react";

interface StatusProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: "verified" | "pending" | "error";
  children: React.ReactNode;
}

export function Status({ status, children, className = "", ...props }: StatusProps) {
  return (
    <span className={`status status--${status} ${className}`.trim()} {...props}>
      {children}
    </span>
  );
}

