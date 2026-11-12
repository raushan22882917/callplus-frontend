"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Inbox as InboxIcon, MessageSquareDashed, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ChannelIcon, INBOX_CHANNELS, channelMeta } from "@/components/channels/channel-meta";
import { ThreadView } from "@/components/channels/thread-view";
import { apiGetInbox } from "@/lib/api/channels";
import { getApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/lib/stores/auth-store";
import { cn, formatDate } from "@/lib/utils";
import { PageTitle } from "@/components/app/page-header"

export default function InboxPage() {
  const { currentTenant } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const channelParam = searchParams.get("channel");
  const channel = channelParam && (INBOX_CHANNELS as readonly string[]).includes(channelParam) ? channelParam : "all";
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const inboxQuery = useQuery({
    queryKey: ["channel-inbox", currentTenant?.id, channel, unreadOnly, search],
    queryFn: () =>
      apiGetInbox({
        channel: channel === "all" ? undefined : channel,
        unread_only: unreadOnly || undefined,
        q: search.trim() || undefined,
        limit: 100,
      }),
    enabled: !!currentTenant?.id,
    refetchInterval: 15_000,
  });

  const items = inboxQuery.data ?? [];
  const title = channel === "whatsapp" ? "WhatsApp" : channel === "email" ? "Email" : "Inbox";

  const selectChannel = (next: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "all") params.delete("channel");
    else params.set("channel", next);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    setSelectedId(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <PageTitle title={title} description={<>{channel === "whatsapp" ? "WhatsApp chats with your customers." : channel === "email" ? "Email conversations and replies." : "Voice, WhatsApp, SMS, email, web chat, and forms in one list."}</>} />
        </div>
        <Button variant="outline" size="sm" onClick={() => inboxQuery.refetch()} className="text-xs">
          <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", inboxQuery.isFetching && "animate-spin")} />
          Refresh
        </Button>
      </div>

      <div className="flex h-[calc(100dvh-13rem)] min-h-[480px] overflow-hidden rounded-2xl border border-border bg-card">
        <aside
          className={cn(
            "w-full shrink-0 flex-col border-r border-border lg:flex lg:w-[22.5rem]",
            selectedId ? "hidden" : "flex"
          )}
        >
          <div className="space-y-3 border-b border-border p-3.5">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-stone-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone, email, subject"
                aria-label="Search conversations"
                className="pl-8"
              />
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by channel">
              {["all", ...INBOX_CHANNELS].map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={channel === c}
                  onClick={() => selectChannel(c)}
                  className={cn(
                    "h-8 rounded-full border px-3 text-[12px] font-medium transition-colors",
                    channel === c
                      ? "border-primary/40 bg-primary/15 text-foreground"
                      : "border-border text-stone-500 hover:bg-foreground/[0.04] hover:text-foreground"
                  )}
                >
                  {c === "all" ? "All" : channelMeta(c).label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs text-stone-600">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(e) => setUnreadOnly(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-stone-300"
              />
              Unread only
            </label>
          </div>

          <div className="flex-1 overflow-y-auto">
            {inboxQuery.isLoading ? (
              <div className="space-y-3 p-3">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : inboxQuery.isError ? (
              <div className="space-y-3 p-6 text-center text-sm text-stone-500">
                <p>{getApiErrorMessage(inboxQuery.error, "Could not load the inbox.")}</p>
                <Button size="sm" variant="outline" onClick={() => inboxQuery.refetch()}>
                  Retry
                </Button>
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-10 text-center text-sm text-stone-500">
                <InboxIcon className="h-8 w-8 stroke-1" />
                <p>
                  {search || unreadOnly || channel !== "all"
                    ? "No conversations match these filters."
                    : "No conversations yet. Connect a channel to start receiving messages."}
                </p>
              </div>
            ) : (
              <ul>
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      aria-current={selectedId === item.id}
                      className={cn(
                        "flex w-full items-start gap-3 border-b border-border px-3.5 py-3.5 text-left transition-colors hover:bg-foreground/[0.03]",
                        selectedId === item.id && "bg-primary/10"
                      )}
                    >
                      <ChannelIcon channel={item.channel} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              "truncate text-sm text-stone-900",
                              item.unread_count > 0 ? "font-semibold" : "font-medium"
                            )}
                          >
                            {item.customer?.name ?? "Anonymous visitor"}
                          </span>
                          <span className="shrink-0 text-[10px] text-stone-400">
                            {formatDate(item.last_message_at)}
                          </span>
                        </div>
                        {item.subject && (
                          <p className="truncate text-xs text-stone-600">{item.subject}</p>
                        )}
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs text-stone-500">
                            {item.last_message
                              ? `${item.last_message.direction === "outbound" ? "You: " : ""}${item.last_message.text ?? ""}`
                              : "No messages"}
                          </p>
                          {item.unread_count > 0 && (
                            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-semibold text-white">
                              {item.unread_count}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        <section className={cn("min-w-0 flex-1 flex-col lg:flex", selectedId ? "flex" : "hidden")}>
          {selectedId ? (
            <ThreadView key={selectedId} conversationId={selectedId} onBack={() => setSelectedId(null)} onOpenConversation={setSelectedId} />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-foreground/[0.04] text-stone-400">
                <MessageSquareDashed className="h-6 w-6" strokeWidth={1.5} />
              </span>
              <p className="text-[14px] font-medium text-foreground">Nothing open yet</p>
              <p className="max-w-xs text-[13px] leading-relaxed text-muted-foreground">Select a conversation to read it and reply.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
