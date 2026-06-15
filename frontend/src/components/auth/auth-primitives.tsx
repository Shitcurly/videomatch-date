"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

export function AuthAlert({
  message,
  variant = "error",
}: {
  message: string;
  variant?: "error" | "success" | "info";
}) {
  const styles = {
    error: "auth-alert-error",
    success: "auth-alert-success",
    info: "auth-alert-info",
  };

  return (
    <p
      role="alert"
      className={cn(
        "rounded-xl border px-4 py-3 text-sm leading-relaxed",
        styles[variant],
      )}
    >
      {message}
    </p>
  );
}

export function AuthDivider({
  label = "or continue with email",
  compact,
}: {
  label?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("relative flex items-center gap-4", compact ? "my-3" : "my-6")}>
      <span className="h-px flex-1 bg-[var(--auth-border)]" />
      <span className="shrink-0 text-xs uppercase tracking-wider text-[var(--auth-text-muted)]">
        {label}
      </span>
      <span className="h-px flex-1 bg-[var(--auth-border)]" />
    </div>
  );
}

export function AuthLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--auth-text-muted)]">
      {children}
    </span>
  );
}

export function AuthInput({
  className,
  icon,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  icon?: React.ReactNode;
}) {
  return (
    <div className="relative mt-1.5">
      {icon ? (
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--auth-text-muted)]">
          {icon}
        </span>
      ) : null}
      <input
        {...props}
        className={cn(
          "auth-input w-full rounded-xl py-3 text-sm transition-all",
          icon ? "pl-11 pr-4" : "px-4",
          className,
        )}
      />
    </div>
  );
}

export function AuthField({
  label,
  icon,
  ...inputProps
}: {
  label: string;
  icon?: React.ReactNode;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <AuthLabel>{label}</AuthLabel>
      <AuthInput icon={icon} {...inputProps} />
    </label>
  );
}

export function AuthSelect({
  label,
  options,
  loading,
  ...props
}: {
  label: string;
  options: { value: string; label: string }[];
  loading?: boolean;
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="block">
      <AuthLabel>{label}</AuthLabel>
      <select
        {...props}
        disabled={loading || props.disabled}
        defaultValue=""
        className="auth-input mt-1.5 w-full rounded-xl px-4 py-3 text-sm disabled:opacity-50"
      >
        <option value="" disabled>
          {loading ? "Loading…" : "Select…"}
        </option>
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-[var(--auth-option-bg)]">
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function AuthButton({
  children,
  variant = "primary",
  className,
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost";
}) {
  return (
    <button
      type={type}
      {...props}
      className={cn(
        "inline-flex h-12 w-full items-center justify-center rounded-full text-sm font-medium tracking-wide transition-all duration-300 disabled:pointer-events-none disabled:opacity-50",
        variant === "primary" ? "auth-btn-primary" : "auth-btn-ghost",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function AuthLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={cn("auth-link font-medium hover:underline", className)}>
      {children}
    </Link>
  );
}

export function AuthSection({
  title,
  children,
  compact,
}: {
  title: string;
  children: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "auth-section rounded-2xl border border-[var(--auth-border)]",
        compact ? "space-y-3 p-3 sm:p-3.5" : "space-y-4 p-4",
      )}
    >
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--auth-text-muted)]">
        {title}
      </p>
      {children}
    </div>
  );
}
