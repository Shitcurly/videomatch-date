import { AuthShell } from "@/components/auth/auth-shell";
import { AuthScrollLock } from "@/components/auth/auth-scroll-lock";
import { GoogleAuthProvider } from "@/components/auth/google-auth-provider";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <GoogleAuthProvider>
      <AuthScrollLock />
      <div
        data-auth-layout
        className="fixed inset-0 h-dvh max-h-dvh w-full overflow-hidden overscroll-none"
      >
        <AuthShell>{children}</AuthShell>
      </div>
    </GoogleAuthProvider>
  );
}
