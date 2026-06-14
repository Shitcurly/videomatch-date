"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi, type AdminUserRow } from "@/lib/admin-api";
import { ADMIN_NAV, ADMIN_QUICK_LINKS } from "@/lib/admin-nav";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/admin/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/admin/ui/dialog";

type CommandPaletteContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

const CommandPaletteContext = createContext<CommandPaletteContextValue | null>(null);

export function useAdminCommandPalette() {
  const ctx = useContext(CommandPaletteContext);
  if (!ctx) {
    throw new Error("useAdminCommandPalette must be used within AdminCommandPaletteProvider");
  }
  return ctx;
}

export function AdminCommandPaletteProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <CommandPaletteContext.Provider value={{ open, setOpen }}>
      {children}
      <AdminCommandPalette open={open} onOpenChange={setOpen} />
    </CommandPaletteContext.Provider>
  );
}

function AdminCommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!open) {
      setSearch("");
      setUsers([]);
      return;
    }

    const q = search.trim();
    if (q.length < 2) {
      setUsers([]);
      setSearching(false);
      return;
    }

    setSearching(true);
    const timer = setTimeout(() => {
      adminApi
        .searchUsers(q)
        .then((r) => setUsers(r.data.slice(0, 8)))
        .catch(() => setUsers([]))
        .finally(() => setSearching(false));
    }, 250);

    return () => clearTimeout(timer);
  }, [search, open]);

  const run = useCallback(
    (href: string) => {
      onOpenChange(false);
      router.push(href);
    },
    [onOpenChange, router],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Command palette</DialogTitle>
          <DialogDescription>Search pages and users</DialogDescription>
        </DialogHeader>
        <Command>
          <CommandInput
            placeholder="Search pages, users, or actions…"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>
              {searching ? "Searching users…" : "No results found."}
            </CommandEmpty>

            <CommandGroup heading="Navigation">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <CommandItem
                    key={item.href}
                    value={`${item.label} ${item.keywords?.join(" ") ?? ""} ${item.description ?? ""}`}
                    onSelect={() => run(item.href)}
                  >
                    <Icon size={16} className="text-slate-400" />
                    <div className="flex flex-col">
                      <span>{item.label}</span>
                      {item.description && (
                        <span className="text-xs text-slate-500">{item.description}</span>
                      )}
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>

            <CommandSeparator />

            <CommandGroup heading="Quick links">
              {ADMIN_QUICK_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <CommandItem
                    key={item.href}
                    value={`${item.label} ${item.keywords?.join(" ") ?? ""}`}
                    onSelect={() => run(item.href)}
                  >
                    <Icon size={16} className="text-slate-400" />
                    <span>{item.label}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>

            {users.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup heading="Users">
                  {users.map((user) => (
                    <CommandItem
                      key={user.id}
                      value={`${user.name} ${user.email} ${user.id}`}
                      onSelect={() => run(`/admin/users/${user.id}`)}
                    >
                      <span className="font-medium text-white">{user.name}</span>
                      <span className="text-xs text-slate-500">{user.email}</span>
                      <CommandShortcut>#{user.id}</CommandShortcut>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
