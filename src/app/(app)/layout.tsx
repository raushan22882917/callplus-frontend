import type { Metadata } from "next";
import { ReactNode } from "react";
import { AuthBootstrap } from "@/components/auth/auth-bootstrap";
import { AppShell } from "@/components/layout/app-shell";

// The signed-in app is private: keep it out of search results.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AuthBootstrap>
      <AppShell>{children}</AppShell>
    </AuthBootstrap>
  );
}
