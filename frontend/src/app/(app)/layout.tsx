import { AuthGuard } from "@/components/app/auth-guard";
import { AppShell } from "@/components/app/app-shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  // The shell is mounted once here so it persists across navigations (nav,
  // notifications, and the realtime socket no longer re-mount per page). Any
  // <AppShell> a page still renders detects this one and becomes a pass-through.
  return (
    <AuthGuard>
      <AppShell>{children}</AppShell>
    </AuthGuard>
  );
}
