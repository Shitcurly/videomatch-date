"use client";

import { useEffect, useState } from "react";
import { MailWarning } from "lucide-react";
import { api, ApiError } from "@/lib/api";

export function EmailVerificationBanner() {
  const [verified, setVerified] = useState<boolean | null>(null);
  const [email, setEmail] = useState<string>("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    api
      .getMe()
      .then((r) => {
        setVerified(r.user.email_verified);
        setEmail(r.user.email);
      })
      .catch(() => setVerified(true));
  }, []);

  if (verified !== false) return null;

  async function resend() {
    setStatus("sending");
    setMessage(null);
    try {
      const res = await api.resendVerificationEmail();
      setStatus("sent");
      setMessage(res.message);
    } catch (e) {
      setStatus("error");
      setMessage(e instanceof ApiError ? e.message : "Could not send the email.");
    }
  }

  return (
    <div className="border-b border-amber-500/30 bg-amber-500/10">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-3 gap-y-1 px-6 py-2.5 text-sm">
        <MailWarning size={16} className="shrink-0 text-amber-600" />
        <span className="text-ink">
          Verify your email{email ? ` (${email})` : ""} to secure your account.
        </span>
        {status === "sent" ? (
          <span className="text-xs text-ink-muted">{message}</span>
        ) : (
          <button
            type="button"
            onClick={resend}
            disabled={status === "sending"}
            className="text-xs font-medium text-amber-700 underline underline-offset-2 hover:text-amber-800 disabled:opacity-60"
          >
            {status === "sending" ? "Sending…" : "Resend verification email"}
          </button>
        )}
        {status === "error" && message && (
          <span className="text-xs text-danger">{message}</span>
        )}
      </div>
    </div>
  );
}
