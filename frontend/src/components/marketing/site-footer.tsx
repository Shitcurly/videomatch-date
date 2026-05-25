import Link from "next/link";
import { APP_NAME } from "@/lib/brand";
import { Logo } from "@/components/brand/logo";

const links = {
  Product: [
    { href: "#how-it-works", label: "How it works" },
    { href: "#salons", label: "Salons" },
    { href: "/register", label: "Join" },
  ],
  Company: [
    { href: "/about", label: "About" },
    { href: "/safety", label: "Safety" },
    { href: "/contact", label: "Contact" },
  ],
  Legal: [
    { href: "/privacy", label: "Privacy" },
    { href: "/terms", label: "Terms" },
  ],
};

export function SiteFooter() {
  return (
    <footer className="border-t border-accent-soft/80 bg-surface/40 py-16">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid gap-10 md:grid-cols-4">
          <div>
            <Logo href="/" />
            <p className="mt-3 text-sm text-ink-muted leading-relaxed">
              Premium video-first connection.
              <br />
              Tampa, Florida
            </p>
          </div>
          {Object.entries(links).map(([group, items]) => (
            <div key={group}>
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                {group}
              </p>
              <ul className="mt-4 space-y-2">
                {items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-sm text-ink hover:text-accent transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-12 text-center text-xs text-ink-muted">
          © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
