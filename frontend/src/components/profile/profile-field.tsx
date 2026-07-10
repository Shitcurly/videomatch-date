"use client";

import { cn } from "@/lib/utils";
import {
  optionsWithCurrentValue,
  type SelectOption,
} from "@/lib/profile-field-options";
import { Select } from "@/components/ui/select";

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
  const labelId = `${name}-label`;

  return (
    <div className="block">
      <span
        id={labelId}
        className="text-xs font-medium uppercase tracking-wider text-ink-muted"
      >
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
          aria-labelledby={labelId}
          aria-describedby={invalid ? `${name}-error` : undefined}
          className={inputClass(invalid)}
        />
      ) : type === "select" && options ? (
        <Select
          name={name}
          value={value}
          onChange={onChange}
          options={optionsWithCurrentValue(options, value)}
          placeholder={placeholder ?? "Select…"}
          invalid={invalid}
          aria-labelledby={labelId}
          aria-describedby={invalid ? `${name}-error` : undefined}
          className="mt-1"
        />
      ) : (
        <input
          name={name}
          type={type === "date" ? "date" : "text"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-invalid={invalid}
          aria-labelledby={labelId}
          aria-describedby={invalid ? `${name}-error` : undefined}
          className={inputClass(invalid)}
        />
      )}
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
