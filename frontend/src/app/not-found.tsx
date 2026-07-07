import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
      <Logo href="/" size="md" priority />

      <p className="mt-10 font-display text-6xl font-semibold tracking-tight text-ink">
        404
      </p>
      <h1 className="mt-3 font-display text-2xl text-ink">This page slipped away</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
        The page you&apos;re looking for doesn&apos;t exist or may have moved.
        Let&apos;s get you back to something meaningful.
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/">
          <Button>Back to home</Button>
        </Link>
        <Link href="/dashboard">
          <Button variant="secondary">Go to dashboard</Button>
        </Link>
      </div>
    </main>
  );
}
