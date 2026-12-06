"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Info,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { getApiErrorMessage } from "@/lib/api/client";
import { apiGetWhatsAppAccounts } from "@/lib/api/endpoints";
import {
  CATEGORY_LABELS,
  LANGUAGES,
  STATUS_STYLES,
  apiDeleteTemplate,
  apiListTemplates,
  apiSaveTemplate,
  apiSubmitTemplate,
  apiSyncTemplates,
  apiTemplateLibrary,
  blanksIn,
  renderTemplate,
  type LibraryItem,
  type TemplateButton,
  type TemplateCategory,
  type TemplateInput,
  type WhatsAppTemplate,
} from "@/lib/api/whatsapp-templates";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { AiWrite } from "@/components/ai/ai-write";
import { PageTitle } from "@/components/app/page-header";

type Draft = TemplateInput & { id?: string; title?: string };
type StatusFilter = "ALL" | "APPROVED" | "PENDING" | "DRAFT" | "REJECTED";

const empty = (): Draft => ({
  name: "",
  language: "en",
  category: "UTILITY",
  purpose: "custom",
  header_text: "",
  body: "",
  footer_text: "",
  buttons: [],
  examples: {},
});

const fromLibrary = (item: LibraryItem): Draft => ({
  ...empty(),
  title: item.title,
  name: item.name,
  category: item.category,
  purpose: item.purpose,
  header_text: item.header_text || "",
  body: item.body,
  footer_text: item.footer_text || "",
  buttons: item.buttons,
});

const fromTemplate = (t: WhatsAppTemplate, copy = false): Draft => ({
  id: copy ? undefined : t.id,
  name: copy ? `${t.name}_v2` : t.name,
  language: t.language,
  category: t.category,
  purpose: t.purpose,
  header_text: t.header_text || "",
  body: t.body,
  footer_text: t.footer_text || "",
  buttons: t.buttons,
  examples: t.examples || {},
  whatsapp_account_id: t.whatsapp_account_id,
});

function StatusBadge({ t }: { t: WhatsAppTemplate }) {
  const s = STATUS_STYLES[t.status] ?? {
    label: t.status,
    className: "bg-muted text-muted-foreground",
    help: "",
  };
  return (
    <span
      title={s.help}
      className={cn("inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium", s.className)}
    >
      {s.label}
    </span>
  );
}

/** WhatsApp-style bubble so owners see exactly what customers will read. */
function PhonePreview({
  draft,
  variables,
}: {
  draft: Draft;
  variables?: Record<string, { label: string; example: string }>;
}) {
  const text = renderTemplate({ ...draft, header_text: null, footer_text: null }, variables);
  return (
    <div className="rounded-2xl border border-border/70 bg-[#e5ddd5] p-3 dark:bg-[#0b141a]">
      <div className="max-w-[92%] rounded-lg rounded-tl-none bg-white p-3 text-[13px] text-zinc-900 shadow-sm dark:bg-[#1f2c34] dark:text-zinc-100">
        {draft.header_text && <p className="mb-1 font-semibold">{draft.header_text}</p>}
        <p className="whitespace-pre-wrap leading-relaxed">
          {text || <span className="text-zinc-400 dark:text-zinc-500">Your message appears here…</span>}
        </p>
        {draft.footer_text && <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">{draft.footer_text}</p>}
        <p className="mt-1 text-right text-[10px] text-zinc-400 dark:text-zinc-500">12:00 pm</p>
      </div>
      {draft.buttons.length > 0 && (
        <div className="mt-1.5 max-w-[92%] space-y-1">
          {draft.buttons.map((b, i) => (
            <div
              key={i}
              className="rounded-lg bg-white py-1.5 text-center text-[13px] font-medium text-sky-600 shadow-sm dark:bg-[#1f2c34] dark:text-sky-400"
            >
              {b.text || "Button"}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Editor({
  initial,
  onClose,
  library,
  accounts,
}: {
  initial: Draft;
  onClose: () => void;
  library?: Awaited<ReturnType<typeof apiTemplateLibrary>>;
  accounts: { id: string; display_phone_number: string }[];
}) {
  const qc = useQueryClient();
  const [d, setD] = useState<Draft>(initial);
  const [problems, setProblems] = useState<string[]>([]);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const variables = library?.variables;
  const blanks = blanksIn(d.body);

  const save = useMutation({
    mutationFn: (submit: boolean) => apiSaveTemplate({ ...d, submit }, d.id),
    onSuccess: (t, submit) => {
      qc.invalidateQueries({ queryKey: ["wa-templates"] });
      if (!submit && t.problems.length) {
        setProblems(t.problems);
        setD({ ...d, id: t.id });
        toast.warning("Saved as a draft. Fix the points below before sending it to Meta.");
        return;
      }
      toast.success(submit ? "Sent to Meta for approval" : "Draft saved", {
        description: submit ? "You'll see the result here, usually within minutes." : undefined,
      });
      onClose();
    },
    onError: (e) => {
      const msg = getApiErrorMessage(e);
      if (msg.startsWith("Saved as a draft")) {
        qc.invalidateQueries({ queryKey: ["wa-templates"] });
        toast.error("Saved as a draft, not sent to Meta", {
          description: msg.replace(/^Saved as a draft, but not sent: /, ""),
          duration: 10_000,
        });
        onClose();
        return;
      }
      setProblems([msg]);
      toast.error("Not sent", { description: msg });
    },
  });

  const insertBlank = (key: string) => {
    const el = bodyRef.current;
    const token = `{{${key}}}`;
    if (!el) return setD({ ...d, body: `${d.body}${token}` });
    const start = el.selectionStart ?? d.body.length;
    const next = d.body.slice(0, start) + token + d.body.slice(el.selectionEnd ?? start);
    setD({ ...d, body: next });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const setButton = (i: number, b: Partial<TemplateButton>) =>
    setD({ ...d, buttons: d.buttons.map((x, k) => (k === i ? { ...x, ...b } : x)) });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{d.id ? "Edit template" : d.title ? `New template: ${d.title}` : "New template"}</DialogTitle>
          <DialogDescription>
            Write it the way you&apos;d say it. Put blanks like {"{{name}}"} where details change; we fill them in for each customer.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-6 md:grid-cols-[1fr_290px]">
          <div className="grid gap-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1">
                <Label className="text-xs">What is it for?</Label>
                <Select value={d.purpose} onValueChange={(v) => setD({ ...d, purpose: v })}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(library?.purposes || { custom: "Other" }).map(([k, v]) => (
                      <SelectItem key={k} value={k}>
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">
                  Bookings and reminders use the approved template with this purpose automatically.
                </p>
              </div>
              <div className="grid gap-1">
                <Label className="text-xs">Type</Label>
                <Select value={d.category} onValueChange={(v) => setD({ ...d, category: v as TemplateCategory })}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(CATEGORY_LABELS) as TemplateCategory[]).map((c) => (
                      <SelectItem key={c} value={c}>
                        {CATEGORY_LABELS[c].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">{CATEGORY_LABELS[d.category].hint}</p>
              </div>
              <div className="grid gap-1">
                <Label className="text-xs">Template name</Label>
                <Input
                  className="h-9 font-mono text-sm"
                  value={d.name}
                  disabled={!!d.id}
                  onChange={(e) => setD({ ...d, name: e.target.value.toLowerCase().replace(/[^a-z0-9_]+/g, "_") })}
                  placeholder="booking_reminder"
                />
              </div>
              <div className="grid gap-1">
                <Label className="text-xs">Language</Label>
                <Select value={d.language} onValueChange={(v) => setD({ ...d, language: v })}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map((l) => (
                      <SelectItem key={l.code} value={l.code}>
                        {l.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {accounts.length > 1 && (
              <div className="grid gap-1">
                <Label className="text-xs">WhatsApp number</Label>
                <Select
                  value={d.whatsapp_account_id || accounts[0].id}
                  onValueChange={(v) => setD({ ...d, whatsapp_account_id: v })}
                >
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.display_phone_number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid gap-1">
              <Label className="text-xs">Title (optional, bold first line)</Label>
              <Input
                className="h-9 text-sm"
                maxLength={60}
                value={d.header_text || ""}
                onChange={(e) => setD({ ...d, header_text: e.target.value })}
                placeholder="Booking confirmed"
              />
            </div>
            <div className="grid gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs">Message</Label>
                <AiWrite
                  kind="whatsapp_template"
                  value={d.body}
                  onApply={(t) => setD({ ...d, body: t.slice(0, 1024) })}
                  context={{
                    "Template name": d.name ?? "",
                    Purpose: d.purpose ?? "",
                    "Allowed blanks": Object.keys(variables || {})
                      .map((k) => `{{${k}}}`)
                      .join(", "),
                  }}
                />
              </div>
              <Textarea
                ref={bodyRef}
                rows={5}
                maxLength={1024}
                value={d.body}
                onChange={(e) => setD({ ...d, body: e.target.value })}
                placeholder="Hi {{name}}, your {{service}} is booked for {{date}} at {{time}}. See you soon!"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] text-muted-foreground">Insert a blank:</span>
                {Object.entries(variables || {}).map(([k, v]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => insertBlank(k)}
                    className="rounded-md border border-border bg-muted/50 px-2 py-0.5 text-[11px] text-foreground transition hover:border-emerald-500/50 hover:bg-emerald-500/10"
                    title={`e.g. ${v.example}`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
              <p className="text-right text-[10px] tabular-nums text-muted-foreground">{d.body.length}/1024</p>
            </div>
            {blanks.length > 0 && (
              <div className="grid gap-2 rounded-lg border border-border/70 bg-muted/30 p-3">
                <Label className="text-xs">Example for each blank (Meta needs these to approve it)</Label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {blanks.map((k) => (
                    <div key={k} className="flex items-center gap-2">
                      <span className="w-24 shrink-0 truncate text-[11px] text-muted-foreground">
                        {variables?.[k]?.label || k}
                      </span>
                      <Input
                        className="h-8 text-xs"
                        value={d.examples[k] ?? ""}
                        placeholder={variables?.[k]?.example || ""}
                        onChange={(e) => setD({ ...d, examples: { ...d.examples, [k]: e.target.value } })}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="grid gap-1">
              <Label className="text-xs">Small print (optional)</Label>
              <Input
                className="h-9 text-sm"
                maxLength={60}
                value={d.footer_text || ""}
                onChange={(e) => setD({ ...d, footer_text: e.target.value })}
                placeholder="Reply STOP to opt out"
              />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">Buttons (optional)</Label>
              {d.buttons.map((b, i) => (
                <div key={i} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[130px_1fr_1fr_32px]">
                  <Select value={b.type} onValueChange={(v) => setButton(i, { type: v as TemplateButton["type"] })}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="QUICK_REPLY">Quick reply</SelectItem>
                      <SelectItem value="URL">Open website</SelectItem>
                      <SelectItem value="PHONE_NUMBER">Call us</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    className="h-8 text-xs"
                    maxLength={25}
                    value={b.text}
                    placeholder="Button label"
                    onChange={(e) => setButton(i, { text: e.target.value })}
                  />
                  {b.type === "URL" ? (
                    <Input
                      className="h-8 text-xs"
                      value={b.url || ""}
                      placeholder="https://…"
                      onChange={(e) => setButton(i, { url: e.target.value })}
                    />
                  ) : b.type === "PHONE_NUMBER" ? (
                    <Input
                      className="h-8 text-xs"
                      value={b.phone_number || ""}
                      placeholder="+919876543210"
                      onChange={(e) => setButton(i, { phone_number: e.target.value })}
                    />
                  ) : (
                    <span className="text-[11px] text-muted-foreground">Customer&apos;s tap comes back as a reply</span>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label="Remove button"
                    onClick={() => setD({ ...d, buttons: d.buttons.filter((_, k) => k !== i) })}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {d.buttons.length < 3 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-fit"
                  onClick={() => setD({ ...d, buttons: [...d.buttons, { type: "QUICK_REPLY", text: "" }] })}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" /> Add button
                </Button>
              )}
            </div>
            {problems.length > 0 && (
              <div className="space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                {problems.map((p, i) => (
                  <p key={i} className="flex gap-1.5">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {p}
                  </p>
                ))}
              </div>
            )}
          </div>
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-muted-foreground">How customers will see it</p>
            <PhonePreview draft={d} variables={variables} />
            <p className="flex gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Blanks show your examples here. Real messages use each customer&apos;s own details.
            </p>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="outline" disabled={save.isPending || !d.body.trim()} onClick={() => save.mutate(false)}>
            Save draft
          </Button>
          <Button
            disabled={save.isPending || !d.body.trim() || !d.name}
            onClick={() => save.mutate(true)}
            className="bg-emerald-600 text-white hover:bg-emerald-500"
          >
            {save.isPending ? <Spinner className="mr-1.5 h-4 w-4 animate-spin" /> : <Send className="mr-1.5 h-4 w-4" />}
            Send to Meta for approval
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function WhatsAppTemplatesPage() {
  const qc = useQueryClient();
  const { hasPermission } = useAuthStore();
  const canManage = hasPermission("conversations.manage");
  const [editing, setEditing] = useState<Draft | null>(null);
  const [showLibrary, setShowLibrary] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const templates = useQuery({
    queryKey: ["wa-templates"],
    queryFn: () => apiListTemplates(true),
    refetchInterval: 60_000,
  });
  const library = useQuery({
    queryKey: ["wa-template-library"],
    queryFn: apiTemplateLibrary,
    staleTime: Infinity,
  });
  const accounts = useQuery({ queryKey: ["whatsapp-accounts"], queryFn: apiGetWhatsAppAccounts });

  const sync = useMutation({
    mutationFn: apiSyncTemplates,
    onSuccess: (rows) => {
      qc.setQueryData(["wa-templates"], rows);
      toast.success("Up to date with Meta");
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const submit = useMutation({
    mutationFn: apiSubmitTemplate,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["wa-templates"] });
      toast.success("Sent to Meta for approval");
    },
    onError: (e) => toast.error("Not sent", { description: getApiErrorMessage(e) }),
  });
  const remove = useMutation({
    mutationFn: apiDeleteTemplate,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["wa-templates"] }),
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const list = useMemo(() => templates.data || [], [templates.data]);
  const used = useMemo(() => new Set(list.map((t) => t.purpose)), [list]);
  const noNumber = accounts.isSuccess && (accounts.data || []).length === 0;

  const counts = useMemo(() => {
    const c = { ALL: list.length, APPROVED: 0, PENDING: 0, DRAFT: 0, REJECTED: 0 };
    for (const t of list) {
      if (t.status === "APPROVED") c.APPROVED++;
      else if (t.status === "PENDING") c.PENDING++;
      else if (t.status === "DRAFT") c.DRAFT++;
      else if (t.status === "REJECTED") c.REJECTED++;
    }
    return c;
  }, [list]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.preview.toLowerCase().includes(q) ||
        (library.data?.purposes[t.purpose] ?? "").toLowerCase().includes(q)
      );
    });
  }, [list, search, statusFilter, library.data?.purposes]);

  const filters: { key: StatusFilter; label: string; icon?: React.ComponentType<{ className?: string }> }[] = [
    { key: "ALL", label: "All" },
    { key: "APPROVED", label: "Approved", icon: CheckCircle2 },
    { key: "PENDING", label: "In review", icon: Clock },
    { key: "DRAFT", label: "Drafts" },
    { key: "REJECTED", label: "Rejected" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild className="h-9 w-9 shrink-0">
            <Link href="/whatsapp" aria-label="Back to WhatsApp">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="min-w-0 flex-1">
            <PageTitle
              title="Message templates"
              description={
                <>
                  Needed to message customers who haven&apos;t written in the last 24 hours: reminders, confirmations, offers.
                </>
              }
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => sync.mutate()} disabled={sync.isPending || noNumber}>
            <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", sync.isPending && "animate-spin")} /> Check approval status
          </Button>
          {canManage && (
            <>
              <Button variant="outline" size="sm" onClick={() => setShowLibrary((v) => !v)}>
                <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Starter templates
              </Button>
              <Button
                size="sm"
                onClick={() => setEditing({ ...empty(), whatsapp_account_id: accounts.data?.[0]?.id })}
                disabled={noNumber}
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" /> New template
              </Button>
            </>
          )}
        </div>
      </div>

      {noNumber && (
        <Card className="flex items-center gap-3 border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-700 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Connect a WhatsApp number first on the{" "}
            <Link href="/whatsapp" className="font-medium underline underline-offset-2">
              WhatsApp page
            </Link>
            .
          </span>
        </Card>
      )}

      {showLibrary && canManage && (
        <Card className="border-border bg-card p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Sparkles className="h-4 w-4 text-emerald-500" /> Start from a ready-made template
            </p>
            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setShowLibrary(false)}>
              Close
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(library.data?.library || []).map((item) => (
              <button
                key={item.purpose}
                type="button"
                disabled={noNumber}
                onClick={() => setEditing({ ...fromLibrary(item), whatsapp_account_id: accounts.data?.[0]?.id })}
                className="flex flex-col rounded-xl border border-border bg-muted/30 p-3.5 text-left transition-colors hover:border-emerald-500/50 hover:bg-emerald-500/5 disabled:opacity-50"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <p className="text-[13.5px] font-medium text-foreground">{item.title}</p>
                  {used.has(item.purpose) && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                      added
                    </span>
                  )}
                </div>
                <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                  {renderTemplate({ ...item, examples: {} }, library.data?.variables)}
                </p>
              </button>
            ))}
          </div>
        </Card>
      )}

      {list.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter templates by status">
            {filters.map((f) => {
              const active = statusFilter === f.key;
              const Icon = f.icon;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatusFilter(f.key)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium transition",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                  )}
                >
                  {Icon && <Icon className="h-3 w-3" />}
                  <span>{f.label}</span>
                  <span className={cn("tabular-nums text-[11px]", active ? "text-primary-foreground/80" : "text-muted-foreground/70")}>
                    {counts[f.key]}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates…"
              aria-label="Search templates"
              className="h-8 pl-8 text-xs"
            />
          </div>
        </div>
      )}

      {templates.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-xl border border-border bg-card/60" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <Card className="border-border bg-card p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-500">
            <FileText className="h-6 w-6 stroke-1.5" />
          </span>
          <p className="mt-3 text-[15px] font-semibold text-foreground">No templates yet</p>
          <p className="mx-auto mt-1 max-w-md text-[13px] leading-relaxed text-muted-foreground">
            Start with the ready-made booking reminder and confirmation: once Meta approves them, CallPlus sends them automatically when bookings are made, moved or coming up.
          </p>
          {canManage && !noNumber && (
            <Button size="sm" className="mt-4" onClick={() => setShowLibrary(true)}>
              <Sparkles className="mr-1.5 h-3.5 w-3.5" /> Browse starter templates
            </Button>
          )}
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="border-border bg-card p-8 text-center">
          <p className="text-sm font-medium text-foreground">No templates match this filter</p>
          <Button
            variant="ghost"
            size="sm"
            className="mt-2 text-xs"
            onClick={() => {
              setSearch("");
              setStatusFilter("ALL");
            }}
          >
            Clear filters
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((t) => (
            <Card key={t.id} className="flex flex-col border-border bg-card p-4 transition-colors hover:border-border/90">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-mono text-[13.5px] font-semibold text-foreground">{t.name}</p>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                    {library.data?.purposes[t.purpose] ?? "Other"} · {CATEGORY_LABELS[t.category]?.label ?? t.category} ·{" "}
                    {LANGUAGES.find((l) => l.code === t.language)?.label ?? t.language}
                  </p>
                </div>
                <StatusBadge t={t} />
              </div>
              <p className="mt-3 line-clamp-4 flex-1 whitespace-pre-wrap rounded-lg border border-border/60 bg-muted/40 p-3 text-[12.5px] leading-relaxed text-foreground/90">
                {t.preview}
              </p>
              {t.status === "REJECTED" && t.rejection_reason && (
                <p className="mt-2.5 rounded-md border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-[11.5px] text-rose-600 dark:text-rose-300">
                  Meta said: {t.rejection_reason}
                </p>
              )}
              {t.status === "DRAFT" && t.problems.length > 0 && (
                <p className="mt-2.5 rounded-md border border-amber-500/25 bg-amber-500/10 px-2.5 py-1.5 text-[11.5px] text-amber-700 dark:text-amber-300">
                  {t.problems[0]}
                </p>
              )}
              {canManage && (
                <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-3">
                  {(t.status === "DRAFT" || t.status === "REJECTED") && (
                    <>
                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setEditing(fromTemplate(t))}>
                        <Pencil className="mr-1 h-3 w-3" /> Edit
                      </Button>
                      <Button
                        size="sm"
                        className="h-7 bg-emerald-600 text-xs text-white hover:bg-emerald-500"
                        disabled={submit.isPending || t.problems.length > 0}
                        onClick={() => submit.mutate(t.id)}
                      >
                        <Send className="mr-1 h-3 w-3" /> Send for approval
                      </Button>
                    </>
                  )}
                  <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setEditing(fromTemplate(t, true))}>
                    <Copy className="mr-1 h-3 w-3" /> Duplicate
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ml-auto h-7 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Delete ${t.name}`}
                    onClick={() => confirm(`Delete "${t.name}"? It's also removed from Meta.`) && remove.mutate(t.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {editing && <Editor initial={editing} onClose={() => setEditing(null)} library={library.data} accounts={accounts.data || []} />}
    </div>
  );
}
