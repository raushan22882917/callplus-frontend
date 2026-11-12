"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { CornerDownLeft, Search } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import type { NavLeaf, NavSection } from "./sidebar-nav"

interface Entry {
  key: string
  title: string
  hint: string
  icon: React.ElementType
  run: () => void
}

/** Every page the person may open, found by typing. ⌘K (or Ctrl+K) toggles it. */
export function CommandPalette({
  open,
  onOpenChange,
  sections,
  onAskAi,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  sections: NavSection[]
  onAskAi: (question: string) => void
}) {
  const router = useRouter()
  const [query, setQuery] = React.useState("")
  const [index, setIndex] = React.useState(0)
  const listRef = React.useRef<HTMLUListElement>(null)

  const pages = React.useMemo<Entry[]>(() => {
    const out: Entry[] = []
    for (const section of sections) {
      for (const item of section.items) {
        const leaves: { leaf: NavLeaf; hint: string }[] =
          item.children === undefined ? [{ leaf: item, hint: section.title }] : item.children.map((c) => ({ leaf: c, hint: `${section.title} · ${item.title}` }))
        for (const { leaf, hint } of leaves) {
          out.push({ key: leaf.href, title: leaf.title, hint, icon: leaf.icon, run: () => router.push(leaf.href) })
        }
      }
    }
    return out
  }, [sections, router])

  const q = query.trim().toLowerCase()
  const results = React.useMemo(() => {
    const found = q ? pages.filter((p) => `${p.title} ${p.hint}`.toLowerCase().includes(q)) : pages
    if (!q) return found
    const ask: Entry = { key: "ask-ai", title: `Ask AI: "${query.trim()}"`, hint: "Assistant", icon: Search, run: () => onAskAi(query.trim()) }
    return [...found, ask]
  }, [pages, q, query, onAskAi])

  React.useEffect(() => setIndex(0), [q])
  React.useEffect(() => {
    if (!open) setQuery("")
  }, [open])
  React.useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-i="${index}"]`)?.scrollIntoView({ block: "nearest" })
  }, [index])

  const choose = (entry: Entry | undefined) => {
    if (!entry) return
    onOpenChange(false)
    entry.run()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setIndex((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === "Enter") {
      e.preventDefault()
      choose(results[index])
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[22%] max-w-xl translate-y-0 gap-0 overflow-hidden p-0 sm:rounded-lg [&>button]:hidden">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <div className="flex items-center gap-2.5 border-b border-border px-3.5">
          <Search className="h-4 w-4 shrink-0 text-stone-400" strokeWidth={1.7} />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Go to a page, or ask a question"
            aria-label="Search"
            className="h-12 w-full bg-transparent text-[14px] text-foreground outline-none placeholder:text-stone-400"
          />
          <kbd className="rounded border border-border px-1.5 py-0.5 text-[10.5px] text-stone-400">esc</kbd>
        </div>
        <ul ref={listRef} role="listbox" aria-label="Results" className="max-h-[340px] overflow-y-auto p-1.5">
          {results.length === 0 ? <li className="px-3 py-8 text-center text-[13px] text-muted-foreground">Nothing matches</li> : null}
          {results.map((r, i) => {
            const Icon = r.icon
            return (
              <li key={r.key} role="option" aria-selected={i === index} data-i={i}>
                <button
                  type="button"
                  onMouseMove={() => setIndex(i)}
                  onClick={() => choose(r)}
                  className={cn("flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-[13px]", i === index ? "bg-stone-900/[0.06]" : "")}
                >
                  <Icon className="h-4 w-4 shrink-0 text-stone-400" strokeWidth={1.6} />
                  <span className="truncate text-foreground">{r.title}</span>
                  <span className="ml-auto truncate text-[12px] text-stone-400">{r.hint}</span>
                  {i === index ? <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-stone-400" /> : null}
                </button>
              </li>
            )
          })}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
