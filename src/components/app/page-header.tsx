"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { useAssistantDrawerStore } from "@/lib/stores/assistant-drawer-store"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * The top of every page: a plain title, an optional count, one line of context and the
 * page's actions. Replaces the hand-rolled header each page used to carry.
 * `askAi` adds one quiet button that opens the assistant with a page-specific question.
 */
export function PageHeader({
  title,
  count,
  description,
  actions,
  askAi,
  back,
  className,
}: {
  title: string
  count?: number | string
  description?: React.ReactNode
  actions?: React.ReactNode
  askAi?: string
  /** A link up to the parent page, shown above the title. */
  back?: { href: string; label: string }
  className?: string
}) {
  const openDrawer = useAssistantDrawerStore((s) => s.openDrawer)
  return (
    <header className={cn("mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3", className)}>
      <div className="min-w-0">
        <PageTitle title={title} count={count} description={description} back={back} />
      </div>
      {(actions || askAi) && (
        <div className="flex flex-wrap items-center gap-2">
          {askAi ? (
            <Button variant="ghost" size="sm" onClick={() => openDrawer(askAi)} className="text-stone-500">
              Ask AI
            </Button>
          ) : null}
          {actions}
        </div>
      )}
    </header>
  )
}

/**
 * Just the title block of PageHeader (back link, title, count, description), for pages that
 * lay out their own actions. Every page's title looks the same this way.
 */
export function PageTitle({
  title,
  count,
  description,
  back,
}: {
  title: string
  count?: number | string
  description?: React.ReactNode
  back?: { href: string; label: string }
}) {
  return (
    <>
      {back ? (
        <Link href={back.href} className="mb-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3 w-3" /> {back.label}
        </Link>
      ) : null}
      <div className="flex items-baseline gap-2.5">
        <h1 className="font-[family-name:var(--font-mozilla-headline)] text-[26px] font-semibold leading-none tracking-[-0.03em] text-foreground">{title}</h1>
        {count !== undefined && <span className="text-[13px] tabular-nums text-stone-400">{count}</span>}
      </div>
      {description ? <p className="mt-1 max-w-2xl text-[13.5px] leading-relaxed text-muted-foreground">{description}</p> : null}
    </>
  )
}
