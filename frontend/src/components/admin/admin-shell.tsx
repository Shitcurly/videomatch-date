"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { signOutAdmin } from "@/lib/admin-auth";
import { adminApi } from "@/lib/admin-api";
import { ADMIN_NAV, adminPageTitle, isAdminNavActive } from "@/lib/admin-nav";
import { useEffect, useState } from "react";
import type { AdminUser } from "@/lib/admin-auth";
import {
  AdminCommandPaletteProvider,
  useAdminCommandPalette,
} from "@/components/admin/admin-command-palette";

function AdminShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { setOpen } = useAdminCommandPalette();
  const [admin, setAdmin] = useState<AdminUser | null>(null);

  useEffect(() => {
    adminApi.me().then((r) => setAdmin(r.admin)).catch(() => {});
  }, []);

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      <aside className="flex w-56 shrink-0 flex-col border-r border-slate-800 bg-slate-900/80">
        <div className="border-b border-slate-800 px-4 py-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
            VideoMatch
          </p>
          <p className="mt-1 font-semibold text-white">Admin Console</p>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {ADMIN_NAV.map(({ href, label, icon: Icon }) => {
            const active = isAdminNavActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-white",
                )}
              >
                <Icon size={16} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-3">
          {admin && (
            <p className="truncate px-2 text-xs text-slate-500">{admin.email}</p>
          )}
          <button
            type="button"
            onClick={() => void signOutAdmin()}
            className="mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-slate-800 bg-slate-900/50 px-6 py-4">
          <h1 className="text-lg font-semibold text-white">
            {adminPageTitle(pathname)}
          </h1>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-400 transition-colors hover:border-slate-600 hover:text-white"
          >
            <Search size={14} />
            <span className="hidden sm:inline">Search…</span>
            <kbd className="hidden rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 sm:inline">
              ⌘K
            </kbd>
          </button>
        </header>
        <main className="flex-1 overflow-auto p-6">{children}</main>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <AdminCommandPaletteProvider>
      <AdminShellInner>{children}</AdminShellInner>
    </AdminCommandPaletteProvider>
  );
}
