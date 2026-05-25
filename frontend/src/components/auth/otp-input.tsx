"use client";

import { useRef, KeyboardEvent, ClipboardEvent } from "react";
import { cn } from "@/lib/utils";

export const OTP_LENGTH = 6;

export function OtpInput({
  value,
  onChange,
  disabled,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: boolean;
}) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const digits = value.padEnd(OTP_LENGTH, " ").split("").slice(0, OTP_LENGTH);

  function updateAt(index: number, char: string) {
    const next = digits.map((d, i) => (i === index ? char : d === " " ? "" : d));
    onChange(next.join("").replace(/\s/g, "").slice(0, OTP_LENGTH));
  }

  function focusIndex(index: number) {
    inputsRef.current[index]?.focus();
  }

  return (
    <div>
      <div
        className="flex justify-center gap-2 sm:gap-3"
        role="group"
        aria-label="Verification code"
      >
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputsRef.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={1}
            value={digit.trim()}
            disabled={disabled}
            aria-invalid={error}
            onChange={(e) => {
              const d = e.target.value.replace(/\D/g, "").slice(-1);
              if (!d) {
                updateAt(index, "");
                return;
              }
              updateAt(index, d);
              if (index < OTP_LENGTH - 1) focusIndex(index + 1);
            }}
            onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
              if (e.key === "Backspace" && !digits[index]?.trim() && index > 0) {
                focusIndex(index - 1);
              }
            }}
            onPaste={(e: ClipboardEvent<HTMLInputElement>) => {
              e.preventDefault();
              const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
              if (pasted) onChange(pasted);
            }}
            className={cn(
              "h-12 w-10 rounded-xl border bg-[var(--auth-input)] text-center text-lg font-semibold text-[var(--auth-text)] sm:h-14 sm:w-12",
              error
                ? "border-[var(--danger)] ring-2 ring-[color-mix(in_srgb,var(--danger)_30%,transparent)]"
                : "border-[var(--auth-border)] focus:border-[var(--auth-border-focus)] focus:ring-2 focus:ring-[var(--auth-focus-ring)]",
              disabled && "opacity-50",
            )}
          />
        ))}
      </div>
      <p className="mt-3 text-center text-xs text-[var(--auth-text-muted)]">
        Enter the {OTP_LENGTH}-digit code from your email
      </p>
    </div>
  );
}
