"use client";

import { Suspense, useState } from "react";
import { InvoiceList } from "@/components/billing/invoice-list";
import { SupportCard } from "@/components/billing/support-card";
import { PayPalReturn } from "@/components/billing/paypal-return";
import { PacksPanel } from "@/components/billing/packs-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/app/page-header";

export default function BillingPage() {
  const [tab, setTab] = useState("pricing");

  return (
    <div>
      <Suspense fallback={null}>
        <PayPalReturn />
      </Suspense>
      <PageHeader
        title="Billing"
        description="Choose your packs, pay securely, and keep every GST invoice in one place."
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <Tabs value={tab} onValueChange={setTab} className="min-w-0">
          <TabsList>
            <TabsTrigger value="pricing">Pricing</TabsTrigger>
            <TabsTrigger value="invoices">Invoices</TabsTrigger>
          </TabsList>

          <TabsContent value="pricing" className="mt-5">
            <PacksPanel />
          </TabsContent>

          <TabsContent value="invoices" className="mt-5">
            <InvoiceList />
          </TabsContent>
        </Tabs>

        <SupportCard />
      </div>
    </div>
  );
}
