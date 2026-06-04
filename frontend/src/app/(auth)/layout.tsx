import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleAuthProvider } from "@/components/auth/google-auth-provider";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <GoogleAuthProvider>
      <AuthShell>{children}</AuthShell>
    </GoogleAuthProvider>
  );
}
