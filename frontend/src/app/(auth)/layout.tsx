import Link from "next/link";
import { APP_NAME } from "@/lib/brand";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen hero-gradient flex flex-col">
      <header className="p-6">
        <Link href="/" className="font-display text-2xl text-ink">
          {APP_NAME}
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 pb-16">
        {children}
      </main>
    </div>
  );
}
