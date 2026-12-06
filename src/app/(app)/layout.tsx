import type { Metadata } from "next";
import { ReactNode } from "react";
import { AuthBootstrap } from "@/components/auth/auth-bootstrap";
import { AppShell } from "@/components/layout/app-shell";
import { PaymentLockBanner } from "@/components/billing/payment-lock-banner";

// The signed-in app is private: keep it out of search results.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AuthBootstrap>
      <AppShell>
        <PaymentLockBanner />
        {children}
      </AppShell>
    </AuthBootstrap>
  );
}
