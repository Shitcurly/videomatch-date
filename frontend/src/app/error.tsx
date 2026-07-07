"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface for diagnostics; wire to real telemetry when available.
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
      <Logo href="/" size="md" />

      <h1 className="mt-10 font-display text-2xl text-ink">Something went wrong</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
        An unexpected error interrupted this page. It&apos;s not you — try again,
        and if it keeps happening, head back and we&apos;ll pick up where you left off.
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button onClick={() => reset()}>Try again</Button>
        <Link href="/dashboard">
          <Button variant="secondary">Go to dashboard</Button>
        </Link>
      </div>

      {error.digest && (
        <p className="mt-6 text-xs text-ink-muted">Reference: {error.digest}</p>
      )}
    </main>
  );
}
