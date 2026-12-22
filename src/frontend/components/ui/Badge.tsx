import React from "react";

interface BadgeProps {
  variant?: "success" | "warning" | "error" | "sage" | "neutral";
  children: React.ReactNode;
  className?: string;
}

export function Badge({
  variant = "sage",
  children,
  className = "",
}: BadgeProps) {
  const variants = {
    success: "bg-[#239B65]/12 text-[#239B65] border-[#239B65]/20",
    warning: "bg-[#E6A23C]/12 text-[#b87b1e] border-[#E6A23C]/25",
    error: "bg-[#D9534F]/12 text-[#D9534F] border-[#D9534F]/20",
    sage: "bg-[#DCEFE7] text-[#075C46] border-[#075C46]/15",
    neutral: "bg-[#EEF6F2] text-[#66736D] border-[#DCE6E0]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
