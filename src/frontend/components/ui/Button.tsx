import React from "react";
import { Loader2 } from "lucide-react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  children: React.ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  children,
  ...props
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap shrink-0 rounded-xl transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#075C46]/30 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";

  const variants = {
    primary: "bg-[#075C46] text-white hover:bg-[#064B3B] shadow-sm",
    secondary: "bg-[#DCEFE7] text-[#075C46] hover:bg-[#cde6db]",
    outline:
      "bg-white/80 text-[#17231F] border border-[#DCE6E0] hover:bg-[#EEF6F2] hover:border-[#075C46]/30",
    ghost:
      "bg-transparent text-[#66736D] hover:text-[#17231F] hover:bg-[#EEF6F2]",
    danger: "bg-[#D9534F] text-white hover:bg-[#c4433f] shadow-sm",
  };

  const sizes = {
    sm: "text-xs px-3 py-1.5",
    md: "text-sm px-4 py-2.5",
    lg: "text-sm px-6 py-3",
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}
