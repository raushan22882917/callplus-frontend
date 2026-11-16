"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

export interface NavLeaf {
  title: string
  href: string
  icon: React.ElementType
  permission?: string
  badge?: string
  children?: undefined
}

/** A folder in the sidebar: it has no page of its own, just a submenu that opens on click. */
export interface NavGroup {
  title: string
  icon: React.ElementType
  children: NavLeaf[]
  href?: undefined
  permission?: undefined
}

export type NavItem = NavLeaf | NavGroup

export interface NavSection {
  title: string
  items: NavItem[]
}

/** Keeps what the person may see; a group disappears when none of its pages remain. */
export function filterNav(sections: NavSection[], can: (permission: string) => boolean): NavSection[] {
  const allowed = (item: NavLeaf) => !item.permission || can(item.permission)
  return sections
    .map((section) => ({
      ...section,
      items: section.items.flatMap((item): NavItem[] => {
        if (item.children === undefined) return allowed(item) ? [item] : []
        const children = item.children.filter(allowed)
        return children.length > 0 ? [{ ...item, children }] : []
      }),
    }))
    .filter((section) => section.items.length > 0)
}

function leaves(sections: NavSection[]): NavLeaf[] {
  return sections.flatMap((s) => s.items.flatMap((i) => (i.children === undefined ? [i] : i.children)))
}

/**
 * The one page that is "current". The longest matching address wins, so on
 * a nested page like /settings/privacy/requests only the deepest match is highlighted.
 */
function leafMatches(pathname: string, search: string, href: string): boolean {
  const queryAt = href.indexOf("?")
  if (queryAt === -1) {
    return pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`))
  }
  if (pathname !== href.slice(0, queryAt)) return false
  const wanted = new URLSearchParams(href.slice(queryAt + 1))
  const have = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search)
  for (const [key, value] of wanted) {
    if (have.get(key) !== value) return false
  }
  return true
}

export function activeHref(pathname: string, sections: NavSection[], search = ""): string | null {
  let best: string | null = null
  for (const { href } of leaves(sections)) {
    if (leafMatches(pathname, search, href) && (best === null || href.length > best.length)) best = href
  }
  return best
}

const row =
  "group flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] transition-colors select-none outline-none focus-visible:ring-2 focus-visible:ring-primary/70"

function Flyout({
  title,
  anchorRef,
  onClose,
  children,
}: {
  title: string
  anchorRef: React.RefObject<HTMLButtonElement | null>
  onClose: () => void
  children: React.ReactNode
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [spot, setSpot] = React.useState<{ top: number; left: number } | null>(null)
  React.useLayoutEffect(() => {
    const rect = anchorRef.current?.getBoundingClientRect()
    if (!rect) return
    setSpot({ top: Math.max(8, rect.top), left: rect.right + 10 })
  }, [anchorRef])
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    const onPointer = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Node)) return
      if (ref.current?.contains(target) || anchorRef.current?.contains(target)) return
      onClose()
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener("mousedown", onPointer)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("mousedown", onPointer)
    }
  }, [anchorRef, onClose])
  if (!spot || typeof document === "undefined") return null
  return createPortal(
    <div
      ref={ref}
      role="group"
      aria-label={title}
      className="fixed z-[60] w-52 rounded-2xl border border-border bg-card p-1.5 shadow-xl shadow-black/30"
      style={{ top: spot.top, left: spot.left }}
    >
      <p className="px-2.5 py-1.5 text-[11px] font-medium tracking-wide text-stone-500">{title}</p>
      {children}
    </div>,
    document.body,
  )
}

function LeafLink({
  item,
  active,
  nested,
  collapsed,
  onNavigate,
}: {
  item: NavLeaf
  active: boolean
  nested?: boolean
  collapsed?: boolean
  onNavigate: () => void
}) {
  const Icon = item.icon
  if (collapsed) {
    return (
      <Link
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        aria-label={item.title}
        title={item.title}
        className={cn(
          "mx-auto grid h-10 w-10 place-items-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-primary/70",
          active ? "bg-primary/15 text-primary" : "text-stone-500 hover:bg-foreground/[0.06] hover:text-foreground",
        )}
      >
        <Icon strokeWidth={1.7} className="h-4 w-4" />
      </Link>
    )
  }
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        row,
        nested && "h-8 gap-0 px-2.5",
        active
          ? "bg-primary/15 font-medium text-foreground"
          : "text-stone-600 hover:bg-foreground/[0.05] hover:text-foreground",
      )}
    >
      {!nested && (
        <Icon strokeWidth={1.7} className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "text-stone-500 group-hover:text-stone-700")} />
      )}
      <span className="truncate">{item.title}</span>
      {item.badge && (
        <span className="ml-auto rounded-md bg-foreground/10 px-1.5 py-0.5 text-[10px] font-medium leading-none text-stone-600">{item.badge}</span>
      )}
    </Link>
  )
}

function Group({
  group,
  current,
  onNavigate,
  collapsed,
  flyoutOpen,
  onFlyout,
}: {
  group: NavGroup
  current: string | null
  onNavigate: () => void
  collapsed?: boolean
  flyoutOpen?: boolean
  onFlyout?: (title: string | null) => void
}) {
  const holdsCurrent = group.children.some((c) => c.href === current)
  const [open, setOpen] = React.useState(holdsCurrent)
  const [seenCurrent, setSeenCurrent] = React.useState(holdsCurrent)
  const buttonRef = React.useRef<HTMLButtonElement>(null)
  if (holdsCurrent !== seenCurrent) {
    setSeenCurrent(holdsCurrent)
    if (holdsCurrent) setOpen(true)
  }
  const id = React.useId()
  const Icon = group.icon

  if (collapsed) {
    return (
      <div>
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={flyoutOpen}
          aria-label={group.title}
          onClick={() => onFlyout?.(flyoutOpen ? null : group.title)}
          className={cn(
            "mx-auto grid h-10 w-10 place-items-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-primary/70",
            holdsCurrent || flyoutOpen ? "bg-primary/15 text-primary" : "text-stone-500 hover:bg-foreground/[0.06] hover:text-foreground",
          )}
        >
          <Icon strokeWidth={1.7} className="h-4 w-4" />
        </button>
        {flyoutOpen && (
          <Flyout title={group.title} anchorRef={buttonRef} onClose={() => onFlyout?.(null)}>
            {group.children.map((child) => (
              <LeafLink key={child.href} item={child} active={child.href === current} nested onNavigate={() => { onFlyout?.(null); onNavigate() }} />
            ))}
          </Flyout>
        )}
      </div>
    )
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          row,
          "rounded-xl",
          // Filled only when it hides the current page. Open, the page inside carries the highlight.
          holdsCurrent && !open
            ? "bg-primary/15 font-medium text-foreground"
            : holdsCurrent || open
              ? "font-medium text-foreground hover:bg-foreground/[0.05]"
              : "text-stone-600 hover:bg-foreground/[0.05] hover:text-foreground",
        )}
      >
        <Icon strokeWidth={1.7} className={cn("h-4 w-4 shrink-0", holdsCurrent ? "text-primary" : open ? "text-stone-700" : "text-stone-500 group-hover:text-stone-700")} />
        <span className="truncate">{group.title}</span>
        <ChevronDown
          strokeWidth={1.8}
          className={cn("ml-auto h-3.5 w-3.5 shrink-0 text-stone-400 transition-transform duration-150 motion-reduce:transition-none", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open && (
        <div id={id} role="group" aria-label={group.title} className="mt-1 mb-1 ml-[18px] space-y-0.5 border-l border-border pl-2">
          {group.children.map((child) => (
            <LeafLink key={child.href} item={child} active={child.href === current} nested onNavigate={onNavigate} />
          ))}
        </div>
      )}
    </div>
  )
}

export function SidebarNav({
  sections,
  pathname,
  search = "",
  onNavigate,
  collapsed = false,
}: {
  sections: NavSection[]
  pathname: string
  /** Current query string, without the leading ?. A link like /inbox?channel=whatsapp then wins over /inbox. */
  search?: string
  onNavigate: () => void
  collapsed?: boolean
}) {
  const current = activeHref(pathname, sections, search)
  const [flyout, setFlyout] = React.useState<string | null>(null)

  return (
    <nav aria-label="Main" className={cn(collapsed ? "space-y-3" : "space-y-5")}>
      {sections.map((section) => (
        <div key={section.title}>
          {collapsed ? (
            <span className="sr-only">{section.title}</span>
          ) : (
            <p className="px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-stone-500">{section.title}</p>
          )}
          <div className={cn(collapsed ? "space-y-1" : "space-y-0.5")}>
            {section.items.map((item) =>
              item.children === undefined ? (
                <LeafLink key={item.href} item={item} active={item.href === current} collapsed={collapsed} onNavigate={onNavigate} />
              ) : (
                <Group
                  key={item.title}
                  group={item}
                  current={current}
                  collapsed={collapsed}
                  flyoutOpen={flyout === item.title}
                  onFlyout={setFlyout}
                  onNavigate={onNavigate}
                />
              ),
            )}
          </div>
        </div>
      ))}
    </nav>
  )
}
