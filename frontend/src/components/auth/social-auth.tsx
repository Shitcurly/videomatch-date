"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { AuthButton } from "@/components/auth/auth-primitives";
import { useGoogleAuth } from "@/components/auth/google-auth-provider";
import { signInWithGoogle } from "@/lib/google-auth";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="currentColor"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="currentColor"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="currentColor"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="currentColor"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.05 20.28c-.98.95-2.16 1.85-3.48 1.86-1.32.01-1.74-.78-3.24-.78s-2.13.76-3.24.79c-1.31.03-2.3-1.32-3.28-2.27C2.79 15.25 1.38 8.55 4.72 5.08c1.67-1.73 4.16-2.24 6.38-2.05 1.25.12 2.38.74 3.22.74.84 0 2.42-.92 4.08-.78 1.69.07 2.92.88 3.93 2.26-3.46 1.9-2.9 6.85 1.03 8.31-.65 1.58-1.51 3.14-2.58 4.32zM12.03 4.5c.15-2.23 1.97-4.14 4.22-4.5.33 2.4-2.18 4.65-4.22 4.5z" />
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
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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

  function onApple() {
    setNotice("Apple sign-in is coming soon. Use email or Google for now.");
    setTimeout(() => setNotice(null), 4000);
  }

  return (
    <div className="space-y-3">
      {(error || notice) && (
        <p className="auth-notice rounded-xl border border-[var(--auth-border)] px-3 py-2 text-center text-xs text-[var(--auth-text-muted)]">
          {error ?? notice}
        </p>
      )}

      {!loading && !configured && (
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-center text-xs leading-relaxed text-[var(--auth-text-muted)]">
          Google sign-in is not configured. Add your OAuth Web client ID to{" "}
          <code className="text-[var(--auth-text)]">backend/.env</code> as{" "}
          <code className="text-[var(--auth-text)]">GOOGLE_CLIENT_ID</code>, then restart{" "}
          <code className="text-[var(--auth-text)]">php artisan serve</code>. See README → Google
          sign-in.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className={configured ? "col-span-2 flex justify-center" : ""}>
          {loading ? (
            <p className="w-full py-2 text-center text-xs text-[var(--auth-text-muted)]">
              Loading Google sign-in…
            </p>
          ) : configured ? (
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => setError("Google sign-in was cancelled or failed.")}
              theme="outline"
              size="large"
              text="continue_with"
              shape="rectangular"
              width={320}
              locale="en"
            />
          ) : (
            <AuthButton variant="ghost" type="button" className="w-full" disabled>
              <span className="mr-2 inline-flex">
                <GoogleIcon />
              </span>
              Google
            </AuthButton>
          )}
        </div>
        <AuthButton
          variant="ghost"
          type="button"
          className={configured ? "col-span-2" : ""}
          onClick={onApple}
          disabled={busy}
        >
          <span className="mr-2 inline-flex">
            <AppleIcon />
          </span>
          Apple
        </AuthButton>
      </div>
    </div>
  );
}
