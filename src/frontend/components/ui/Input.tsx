import React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export function Input({
  label,
  error,
  helperText,
  className = "",
  id,
  ...props
}: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="text-[13px] font-medium text-[#17231F]"
        >
          {label}
          {props.required && <span className="text-[#D9534F] ml-0.5">*</span>}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full rounded-xl bg-white/90 border px-3.5 py-2.5 text-sm text-[#17231F] placeholder:text-[#66736D]/60 transition-colors focus:outline-none focus:ring-2 focus:ring-[#075C46]/20 ${
          error
            ? "border-[#D9534F] focus:border-[#D9534F]"
            : "border-[#DCE6E0] focus:border-[#075C46]"
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-[#D9534F]">{error}</p>}
      {!error && helperText && (
        <p className="text-xs text-[#66736D]">{helperText}</p>
      )}
    </div>
  );
}
