"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

const LENGTH = 6;

/**
 * Six boxes for an authenticator code. One real input sits over the boxes, so
 * typing, paste, the phone's one-time-code autofill and screen readers all work
 * as with a normal field; the boxes only draw what it holds.
 */
export function CodeInput({
  id,
  value,
  onChange,
  onComplete,
  invalid = false,
  disabled = false,
  autoFocus = false,
}: {
  id: string;
  value: string;
  onChange: (code: string) => void;
  /** Called once the sixth digit is entered. */
  onComplete?: (code: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  /** Off on the setup screen, where focusing would scroll the QR code away. */
  autoFocus?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, LENGTH - 1);

  return (
    <div className="relative">
      <div aria-hidden className="grid grid-cols-6 gap-2 sm:gap-3">
        {Array.from({ length: LENGTH }, (_, i) => (
          <div
            key={i}
            className={cn(
              "grid h-14 place-items-center rounded-lg border bg-white text-2xl font-semibold text-[#0b1026] shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition",
              invalid ? "border-danger/60" : "border-[#e2e2ea]",
              focused && i === active && !invalid && "border-primary shadow-[0_0_0_3px_rgba(48,42,145,0.12)]",
              disabled && "opacity-60",
            )}
          >
            {value[i] ?? (focused && i === active ? <span className="h-6 w-px animate-pulse bg-primary" /> : null)}
          </div>
        ))}
      </div>
      <input
        id={id}
        name={id}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={LENGTH}
        required
        autoFocus={autoFocus}
        aria-label="6-digit authentication code"
        disabled={disabled}
        aria-invalid={invalid || undefined}
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => {
          const code = e.target.value.replace(/\D/g, "").slice(0, LENGTH);
          onChange(code);
          if (code.length === LENGTH && code !== value) onComplete?.(code);
        }}
        // Transparent text over the boxes: the caret and selection stay hidden,
        // clicks anywhere on the boxes focus it.
        className="absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent selection:bg-transparent"
        // The highlighted box is the focus indicator; the global :focus-visible
        // outline (unlayered, so it beats utilities) would ring all six boxes.
        style={{ outline: "none" }}
      />
    </div>
  );
}
