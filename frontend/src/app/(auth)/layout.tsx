import Script from "next/script";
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
      <Script
        id="auth-scroll-lock-init"
        strategy="beforeInteractive"
        dangerouslySetInnerHTML={{
          __html: "document.documentElement.classList.add('auth-scroll-locked');",
        }}
      />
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
