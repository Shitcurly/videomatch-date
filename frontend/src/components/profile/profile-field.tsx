"use client";

import { cn } from "@/lib/utils";
import {
  optionsWithCurrentValue,
  type SelectOption,
} from "@/lib/profile-field-options";

export type ProfileFieldType = "text" | "date" | "textarea" | "select";

const inputClass = (invalid: boolean) =>
  cn(
    "mt-1 w-full rounded-xl border bg-input px-3.5 py-2.5 text-sm text-ink outline-none transition-colors sm:px-4 sm:py-3 sm:text-base",
    "focus:border-accent focus-visible:ring-2 focus-visible:ring-accent/30",
    invalid
      ? "border-danger ring-2 ring-danger/25 focus:border-danger"
      : "border-accent-soft",
  );

export function ProfileField({
  label,
  name,
  type = "text",
  value,
  onChange,
  error,
  rows = 3,
  options,
  placeholder,
}: {
  label: string;
  name: string;
  type?: ProfileFieldType;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  rows?: number;
  options?: SelectOption[];
  placeholder?: string;
}) {
  const invalid = Boolean(error);

  return (
    <label className="block">
      <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
        {label}
      </span>
      {type === "textarea" ? (
        <textarea
          name={name}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${name}-error` : undefined}
          className={inputClass(invalid)}
        />
      ) : type === "select" && options ? (
        <select
          name={name}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${name}-error` : undefined}
          className={inputClass(invalid)}
        >
          {optionsWithCurrentValue(options, value).map((opt) => (
            <option key={opt.value || "__empty"} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          name={name}
          type={type === "date" ? "date" : "text"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${name}-error` : undefined}
          className={inputClass(invalid)}
        />
      )}
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </label>
  );
}
