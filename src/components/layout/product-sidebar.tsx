"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { Check, ChevronsUpDown, Headset } from "lucide-react"
import { cn } from "@/lib/utils"
import { SidebarNav, type NavSection } from "./sidebar-nav"
import { PRODUCTS, type ProductId } from "./product-nav"

const ICONS: Record<ProductId, React.ElementType> = {
  calls: Headset,
}

/** One sidebar. The switcher opens in place and replaces the page list for Call center, Email, or WhatsApp. */
export function ProductSidebar({
  sections,
  pathname,
  search = "",
  product,
  onNavigate,
  onChoose,
  collapsed = false,
}: {
  sections: NavSection[]
  pathname: string
  search?: string
  product: ProductId
  onNavigate: () => void
  onChoose: (id: ProductId) => void
  collapsed?: boolean
}) {
  const [open, setOpen] = React.useState(false)
  const [spot, setSpot] = React.useState({ top: 72, left: 86 })
  const current = PRODUCTS.find((item) => item.id === product) ?? PRODUCTS[0]
  const CurrentIcon = ICONS[current.id]
  const buttonRef = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    document.getElementById("sidebar-products")?.querySelector<HTMLElement>("[aria-pressed='true']")?.focus()
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  // With a single product there is nothing to switch between: just the pages.
  if (PRODUCTS.length < 2) {
    return <SidebarNav sections={sections} pathname={pathname} search={search} onNavigate={onNavigate} collapsed={collapsed} />
  }

  return (
    <>
      <div className={cn("pb-3", collapsed ? "px-0" : "px-1")}>
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={open}
          aria-controls="sidebar-products"
          aria-label={collapsed ? current.title : undefined}
          onClick={() => {
            const rect = buttonRef.current?.getBoundingClientRect()
            if (rect) setSpot({ top: rect.top, left: rect.right + 10 })
            setOpen((value) => !value)
          }}
          className={cn(
            "outline-none focus-visible:ring-2 focus-visible:ring-primary/70",
            collapsed
              ? "mx-auto grid h-10 w-10 place-items-center rounded-xl bg-primary/15 text-primary"
              : "flex h-11 w-full items-center gap-2.5 rounded-xl border border-border bg-foreground/[0.03] px-2 text-left transition-colors hover:bg-foreground/[0.05]",
          )}
        >
          <span className={cn("grid shrink-0 place-items-center rounded-lg bg-primary/15 text-primary", collapsed ? "h-4 w-4 bg-transparent" : "h-7 w-7")}>
            <CurrentIcon className="h-3.5 w-3.5" strokeWidth={1.8} />
          </span>
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-medium tracking-wide text-stone-500">Product</span>
                <span className="block truncate text-[13px] font-medium text-foreground">{current.title}</span>
              </span>
              <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-stone-500" strokeWidth={1.7} />
            </>
          )}
        </button>
        {open && !collapsed && (
          <div id="sidebar-products" className="mt-2 space-y-1">
            {PRODUCTS.map((item) => {
              const Icon = ICONS[item.id]
              const selected = item.id === product
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setOpen(false)
                    onChoose(item.id)
                  }}
                  className={cn(
                    "flex h-10 w-full items-center gap-2.5 rounded-lg px-2 text-left text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-primary/70",
                    selected ? "bg-primary/15 font-medium text-foreground" : "text-stone-600 hover:bg-foreground/[0.05] hover:text-foreground",
                  )}
                >
                  <Icon className={cn("h-4 w-4 shrink-0", selected ? "text-primary" : "text-stone-500")} strokeWidth={1.8} />
                  <span className="truncate">{item.title}</span>
                  {selected && <Check className="ml-auto h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={2} />}
                </button>
              )
            })}
          </div>
        )}
        {open && collapsed && typeof document !== "undefined" && createPortal(
          <div id="sidebar-products" role="group" aria-label="Product" className="fixed z-[60] w-56 rounded-2xl border border-border bg-card p-1.5 shadow-xl shadow-black/30" style={{ top: spot.top, left: spot.left }}>
            {PRODUCTS.map((item) => {
              const Icon = ICONS[item.id]
              const selected = item.id === product
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setOpen(false)
                    onChoose(item.id)
                  }}
                  className={cn(
                    "flex h-10 w-full items-center gap-2.5 rounded-lg px-2 text-left text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-primary/70",
                    selected ? "bg-primary/15 font-medium text-foreground" : "text-stone-600 hover:bg-foreground/[0.05] hover:text-foreground",
                  )}
                >
                  <Icon className={cn("h-4 w-4 shrink-0", selected ? "text-primary" : "text-stone-500")} strokeWidth={1.8} />
                  <span className="truncate">{item.title}</span>
                  {selected && <Check className="ml-auto h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={2} />}
                </button>
              )
            })}
          </div>,
          document.body,
        )}
      </div>
      <SidebarNav sections={sections} pathname={pathname} search={search} onNavigate={onNavigate} collapsed={collapsed} />
    </>
  )
}
