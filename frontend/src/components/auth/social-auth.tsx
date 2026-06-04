"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { Loader2 } from "lucide-react";
import { useGoogleAuth } from "@/components/auth/google-auth-provider";
import { signInWithGoogle } from "@/lib/google-auth";
import { cn } from "@/lib/utils";

function GoogleMark({ className }: { className?: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden
      className={className}
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

type SocialAuthProps = {
  redirect?: string;
};

export function SocialAuth({ redirect = "/dashboard" }: SocialAuthProps) {
  const router = useRouter();
  const next = redirect;
  const { configured, loading } = useGoogleAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const [buttonWidth, setButtonWidth] = useState(320);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) {
      return;
    }

    const updateWidth = () => {
      setButtonWidth(Math.max(240, Math.floor(node.getBoundingClientRect().width)));
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(node);

    return () => observer.disconnect();
  }, [configured, loading]);

  async function handleGoogleSuccess(response: CredentialResponse) {
    if (!response.credential) {
      setError("Google did not return a sign-in token.");
      return;
    }

    setError(null);
    setBusy(true);

    try {
      const data = await signInWithGoogle(response.credential);
      if (data.needs_onboarding) {
        router.push(`/onboarding?redirect=${encodeURIComponent(next)}`);
        return;
      }
      window.location.href = next;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {error && (
        <p
          role="alert"
          className="auth-notice rounded-xl border border-[var(--auth-border)] px-3 py-2 text-center text-xs text-[var(--auth-text-muted)]"
        >
          {error}
        </p>
      )}

      {!loading && !configured && (
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-center text-xs leading-relaxed text-[var(--auth-text-muted)]">
          Google sign-in is not configured. Add your OAuth Web client ID to{" "}
          <code className="text-[var(--auth-text)]">backend/.env</code> as{" "}
          <code className="text-[var(--auth-text)]">GOOGLE_CLIENT_ID</code>, then restart{" "}
          <code className="text-[var(--auth-text)]">php artisan serve</code>.
        </p>
      )}

      <div ref={containerRef} className="group relative w-full">
        <div
          aria-hidden
          className={cn(
            "pointer-events-none flex h-12 w-full items-center justify-center gap-3 rounded-full border text-sm font-medium tracking-wide transition-all duration-300",
            configured
              ? "border-[var(--auth-border)] bg-[var(--auth-ghost-bg)] text-[var(--auth-text)] shadow-[0_1px_2px_color-mix(in_srgb,var(--auth-text)_5%,transparent)] group-hover:-translate-y-px group-hover:border-[var(--auth-border-focus)] group-hover:bg-[var(--auth-ghost-hover)] group-hover:shadow-[0_8px_24px_color-mix(in_srgb,var(--auth-text)_10%,transparent)]"
              : "border-[var(--auth-border)] bg-[var(--auth-ghost-bg)] text-[var(--auth-text-muted)] opacity-60",
            busy && "opacity-80",
          )}
        >
          {busy ? (
            <Loader2 className="size-5 animate-spin text-[var(--auth-text-muted)]" />
          ) : (
            <span className="flex size-8 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-black/5">
              <GoogleMark />
            </span>
          )}
          <span>{busy ? "Signing in with Google…" : "Continue with Google"}</span>
        </div>

        {loading && (
          <p className="absolute inset-0 flex items-center justify-center text-xs text-[var(--auth-text-muted)]">
            Loading Google sign-in…
          </p>
        )}

        {configured && !loading && (
          <div
            className={cn(
              "absolute inset-0 overflow-hidden rounded-full opacity-[0.01]",
              busy && "pointer-events-none",
            )}
          >
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => setError("Google sign-in was cancelled or failed.")}
              theme="outline"
              size="large"
              text="continue_with"
              shape="pill"
              width={buttonWidth}
              locale="en"
            />
          </div>
        )}
      </div>
    </div>
  );
}
