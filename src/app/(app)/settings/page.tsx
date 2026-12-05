"use client";

import { getApiErrorMessage } from "@/lib/api/client";
import type { ApiErrorLike } from "@/lib/api/client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { apiGetTenantMe, apiUpdateTenantMe } from "@/lib/api/endpoints";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Tenant } from "@/lib/types/api";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Building2, Save, ShieldAlert } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "sonner";
import { useAssistantDrawerStore } from "@/lib/stores/assistant-drawer-store";
import { PageTitle } from "@/components/app/page-header"

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const { currentTenant, setCurrentTenant, hasPermission } = useAuthStore();
  const { openAssistantDrawer } = useAssistantDrawerStore();

  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("");
  const [country, setCountry] = useState("US");
  const [timezone, setTimezone] = useState("UTC");
  const [currency, setCurrency] = useState("INR");

  // Spam protection
  const [spamProtection, setSpamProtection] = useState(true);
  const [spamWindow, setSpamWindow] = useState(5);
  const [spamThreshold, setSpamThreshold] = useState(3);

  const tenantQuery = useQuery({
    queryKey: ["tenant-me"],
    queryFn: async () => {
      const data = await apiGetTenantMe();
      setName(data.name);
      setIndustry(data.industry || "");
      setCountry(data.country || "US");
      setTimezone(data.timezone || "UTC");
      setCurrency(data.currency || "INR");
      setSpamProtection(data.spam_protection_enabled);
      setSpamWindow(data.spam_call_window_minutes);
      setSpamThreshold(data.spam_call_threshold);
      return data;
    },
  });

  const updateTenantMutation = useMutation({
    mutationFn: (data: Partial<Tenant>) => apiUpdateTenantMe(data),
    onSuccess: (updated) => {
      toast.success("Settings saved");
      queryClient.setQueryData(["tenant-me"], updated);
      if (currentTenant) {
        setCurrentTenant({
          ...currentTenant,
          name: updated.name,
        });
      }
    },
    onError: (err: ApiErrorLike) => {
      toast.error("Failed to update settings", {
        description: getApiErrorMessage(err, "Please check the details and try again."),
      });
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    updateTenantMutation.mutate({
      name: name.trim(),
      industry: industry.trim() || null,
      country: country.trim() || null,
      timezone: timezone.trim(),
      currency: currency.trim(),
      spam_protection_enabled: spamProtection,
      spam_call_window_minutes: Number(spamWindow),
      spam_call_threshold: Number(spamThreshold),
    });
  };

  const tenant = tenantQuery.data;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <PageTitle title="Workspace" description={<>Your business name, time zone and spam protection.</>} />
          <span className="flex flex-wrap gap-x-4 pt-1">
            <Link href="/settings/notifications" className="text-xs font-medium text-primary hover:underline">Call follow-ups: WhatsApp and email after calls &rarr;</Link>
            <Link href="/settings/costs" className="text-xs font-medium text-primary hover:underline">Costs &amp; limits: budget, alerts, call caps &rarr;</Link>
            <Link href="/settings/security" className="text-xs font-medium text-primary hover:underline">Security &amp; privacy: 2FA, IP allowlist, SSO, retention &rarr;</Link>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              openAssistantDrawer(
                "Review our tenant settings, spam protection thresholds, and operating configuration to suggest best practices for high-volume agency telephony."
              )
            }
          >Ask AI</Button>

          {hasPermission("settings.manage") && (
            <Button
              size="sm"
              onClick={handleSave}
              disabled={updateTenantMutation.isPending}
              className="bg-primary hover:bg-primary/85 text-white text-xs"
            >
              {updateTenantMutation.isPending ? (
                <>
                  <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-1.5 h-3.5 w-3.5" />
                  Save changes
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {tenantQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-48 w-full bg-stone-200" />
          <Skeleton className="h-48 w-full bg-stone-200" />
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          {/* Organization Profile Card */}
          <Card className="border border-border bg-card">
            <CardHeader className="pb-3 flex flex-row items-center justify-between border-b border-stone-100">
              <div>
                <CardTitle className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-stone-700" />
                  Your business
                </CardTitle>
                <CardDescription className="text-xs text-stone-500">
                  Name, country and time zone.
                </CardDescription>
              </div>
              {tenant && <StatusBadge status={tenant.status} />}
            </CardHeader>

            <CardContent className="space-y-4 pt-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs text-stone-700">Business name *</Label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="text-xs"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-stone-700">Workspace address</Label>
                  <Input
                    value={tenant?.slug || ""}
                    disabled
                    className="font-mono text-xs border-stone-200 bg-stone-100 text-stone-500 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-stone-700">Industry</Label>
                  <Input
                    placeholder="e.g. Healthcare, Fintech, SaaS"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-stone-700">Country</Label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full h-9 rounded-md border border-stone-200 bg-card px-3 text-xs text-stone-900 focus:border-stone-400 focus:outline-none font-mono"
                  >
                    <option value="US">United States (US)</option>
                    <option value="IN">India (IN)</option>
                    <option value="GB">United Kingdom (GB)</option>
                    <option value="CA">Canada (CA)</option>
                    <option value="SG">Singapore (SG)</option>
                    <option value="AE">United Arab Emirates (AE)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-stone-700">Time zone</Label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full h-9 rounded-md border border-stone-200 bg-card px-3 text-xs text-stone-900 focus:border-stone-400 focus:outline-none font-mono"
                  >
                    <option value="UTC">UTC (+00:00)</option>
                    <option value="Asia/Kolkata">Asia/Kolkata (IST +05:30)</option>
                    <option value="America/New_York">America/New_York (EST -05:00)</option>
                    <option value="America/Los_Angeles">America/Los_Angeles (PST -08:00)</option>
                    <option value="Europe/London">Europe/London (GMT +00:00)</option>
                    <option value="Asia/Dubai">Asia/Dubai (GST +04:00)</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Spam & Abuse Prevention Card */}
          <Card className="border border-border bg-card">
            <CardHeader className="pb-3 border-b border-stone-100">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-red-500" />
                    Spam call protection
                  </CardTitle>
                  <CardDescription className="text-xs text-stone-500">
                    Stops a number that calls again and again from using up your call minutes.
                  </CardDescription>
                </div>
                <Switch
                  checked={spamProtection}
                  onCheckedChange={setSpamProtection}
                />
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-4">
              <p className="text-xs text-stone-600 leading-relaxed">
                A number that calls more times than the limit inside the time window is blocked automatically.
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs text-stone-700">
                    Time window (minutes)
                  </Label>
                  <Input
                    type="number"
                    min="1"
                    max="60"
                    value={spamWindow}
                    onChange={(e) => setSpamWindow(Number(e.target.value))}
                    disabled={!spamProtection}
                    className="font-mono text-xs disabled:opacity-50"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-stone-700">
                    Calls allowed in that window
                  </Label>
                  <Input
                    type="number"
                    min="2"
                    max="50"
                    value={spamThreshold}
                    onChange={(e) => setSpamThreshold(Number(e.target.value))}
                    disabled={!spamProtection}
                    className="font-mono text-xs disabled:opacity-50"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tenant Meta Info */}
          <div className="pt-2 font-mono text-[11px] text-stone-500 flex items-center justify-between">
            <span>Workspace ID: {tenant?.id}</span>
            <span>Registered on {tenant ? formatDate(tenant.created_at) : ""}</span>
          </div>
        </form>
      )}
    </div>
  );
}
