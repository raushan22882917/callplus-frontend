"use client"

import { ThemeToggle } from "@/components/layout/theme-toggle"
import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { ChevronsUpDown, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, Settings, Wallet, X } from "lucide-react"
import { apiGetLiveBoard } from "@/lib/api/workspace"
import { apiGetWallet } from "@/lib/api/wallet"
import { formatMoney } from "@/lib/utils"
import { FreePlanBanner } from "@/components/billing/plan-usage"
import { BudgetBanner } from "@/components/costs/budget-banner"
import { AssistantDrawer } from "@/components/assistant/assistant-drawer"
import { askForPage } from "@/lib/assistant-pages"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { apiLogout } from "@/lib/api/security"
import { useAssistantDrawerStore } from "@/lib/stores/assistant-drawer-store"
import { useAuthStore } from "@/lib/stores/auth-store"
import { PermissionCode } from "@/lib/types/api"
import { cn } from "@/lib/utils"
import { CommandPalette } from "./command-palette"
import { HelpGuideButton } from "./help-guide"
import { allNavigationSections, sectionsByProduct } from "./nav-config"
import { ProductSidebar } from "./product-sidebar"
import {
  homeHref,
  hydrateSidebarCache,
  noteSidebarLocation,
  selectSidebarProduct,
  setSidebarCollapsed,
  sidebarCollapsedSnapshot,
  sidebarProductSnapshot,
  subscribeSidebar,
  type ProductId,
} from "./product-nav"
import { activeHref, filterNav, type NavLeaf, type NavSection } from "./sidebar-nav"

/** Local time in the header. Agents work against the clock, so it stays visible on wide screens. */
function HeaderClock() {
  const [now, setNow] = React.useState<Date | null>(null)
  React.useEffect(() => {
    setNow(new Date())
    const id = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(id)
  }, [])
  if (!now) return <span className="hidden h-4 w-28 xl:block" aria-hidden />
  return (
    <time dateTime={now.toISOString()} className="hidden items-center gap-1.5 text-[12px] tabular-nums text-stone-500 xl:flex">
      {now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
      <span className="text-stone-300" aria-hidden>·</span>
      {now.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
    </time>
  )
}

/** How many calls are on the floor. Hidden when the board cannot be read. */
function LiveFloor() {
  const canSee = useAuthStore((s) => s.hasPermission("calls.read"))
  const board = useQuery({
    queryKey: ["workspace", "live", "header"],
    queryFn: apiGetLiveBoard,
    enabled: canSee,
    refetchInterval: 15_000,
    retry: false,
    staleTime: 10_000,
  })
  if (!canSee || !board.data) return null
  const n = board.data.ai_count + board.data.human_count + board.data.waiting_count
  return (
    <Link
      href="/live"
      className="inline-flex h-9 items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 text-[12.5px] font-medium text-emerald-700 transition-colors hover:bg-emerald-400/15"
      title="Open the live floor"
    >
      <span className="relative flex h-2 w-2" aria-hidden>
        <span className="cp-live-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-70" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
      </span>
      <span className="tabular-nums">{n}</span>
      <span>live</span>
    </Link>
  )
}

/** Balance in the header. Opens billing, where the wallet can be topped up. */
function HeaderWallet() {
  const canManage = useAuthStore((s) => s.hasPermission("billing.manage"))
  const wallet = useQuery({ queryKey: ["wallet"], queryFn: apiGetWallet, enabled: canManage, staleTime: 30_000, refetchInterval: 60_000 })
  if (!canManage) return null
  const low = Boolean(wallet.data?.low)
  const label = wallet.data ? formatMoney(wallet.data.balance_paise) : "Wallet"
  return (
    <Button variant="outline" size="sm" asChild className={cn("h-8 gap-1.5 tabular-nums", low && "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100")}>
      <Link href="/billing" title={low ? "Wallet is low. Add money on the billing page." : "Wallet balance"}>
        <Wallet className="h-3.5 w-3.5" strokeWidth={1.8} />
        <span>{label}</span>
      </Link>
    </Button>
  )
}

/** The page the person is on and the section it belongs to, for the header. */
function locate(pathname: string, sections: NavSection[], search = ""): { page: string; section: string } | null {
  const href = activeHref(pathname, sections, search)
  if (!href) return null
  for (const section of sections) {
    for (const item of section.items) {
      const leaves: NavLeaf[] = item.children === undefined ? [item] : item.children
      const hit = leaves.find((l) => l.href === href)
      if (hit) return { page: hit.title, section: item.children === undefined ? section.title : item.title }
    }
  }
  return null
}

function SidebarWithSearch({
  sections,
  pathname,
  product,
  collapsed,
  onNavigate,
  onChoose,
}: {
  sections: NavSection[]
  pathname: string
  product: ProductId
  collapsed: boolean
  onNavigate: () => void
  onChoose: (id: ProductId) => void
}) {
  const router = useRouter()
  const search = useSearchParams().toString()
  React.useEffect(() => {
    hydrateSidebarCache()
    if (pathname === "/dashboard" && sidebarProductSnapshot() !== "calls") {
      router.replace(homeHref(sidebarProductSnapshot()))
      return
    }
    noteSidebarLocation(pathname, search)
  }, [pathname, search, router])
  return <ProductSidebar sections={sections} pathname={pathname} search={search} product={product} collapsed={collapsed} onNavigate={onNavigate} onChoose={onChoose} />
}

function CurrentCrumb({ sections }: { sections: NavSection[] }) {
  const pathname = usePathname()
  const search = useSearchParams().toString()
  const here = locate(pathname, sections, search)
  if (!here) return null
  return (
    // Hidden on phones: the header has no room for it there and the page title sits right below.
    <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-[13px] sm:flex">
      <span className="truncate text-stone-400">{here.section}</span>
      <span className="text-stone-300" aria-hidden>/</span>
      <span className="truncate font-medium text-foreground">{here.page}</span>
    </nav>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [searchOpen, setSearchOpen] = React.useState(false)

  const currentUser = useAuthStore((s) => s.currentUser)
  const currentTenant = useAuthStore((s) => s.currentTenant)
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const clearAuth = useAuthStore((s) => s.clearAuth)
  const openAssistantDrawer = useAssistantDrawerStore((s) => s.openDrawer)
  const isAssistantOpen = useAssistantDrawerStore((s) => s.isOpen)
  const isAssistantDocked = useAssistantDrawerStore((s) => s.isDocked)

  const handleLogout = () => {
    // End the session on the server too, so its tokens stop working now. Best
    // effort: signing out locally must never wait on, or fail because of, the network.
    void apiLogout().catch(() => {})
    clearAuth()
    router.push("/login")
  }

  const product = React.useSyncExternalStore(subscribeSidebar, sidebarProductSnapshot, () => "calls" as ProductId)
  const collapsed = React.useSyncExternalStore(subscribeSidebar, sidebarCollapsedSnapshot, () => false)
  const rail = collapsed && !mobileOpen
  const isPlatformAdmin = !!currentUser?.is_platform_admin
  // "platform.admin" is not a workspace permission: it marks pages only platform operators see.
  const canSee = React.useCallback(
    (permission: string) => (permission === "platform.admin" ? isPlatformAdmin : hasPermission(permission as PermissionCode)),
    [hasPermission, isPlatformAdmin],
  )
  const visibleSections = React.useMemo(() => filterNav(sectionsByProduct[product], canSee), [product, canSee])
  const searchableSections = React.useMemo(() => filterNav(allNavigationSections(), canSee), [canSee])

  const chooseProduct = (id: ProductId) => {
    const href = selectSidebarProduct(id)
    setMobileOpen(false)
    router.push(href)
  }

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setSearchOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const workspaceName = currentTenant?.name || "CallPlus"
  const initial = workspaceName.trim().charAt(0).toUpperCase() || "C"

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background text-foreground">
      {mobileOpen && <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] lg:hidden" onClick={() => setMobileOpen(false)} />}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-full shrink-0 flex-col overflow-hidden border-r border-border bg-sidebar transition-[width,transform] duration-200 ease-in-out lg:static lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
        style={{ width: rail ? 76 : 264, minWidth: rail ? 76 : 264, maxWidth: rail ? 76 : 264 }}
      >
        <div className={cn("flex h-[60px] shrink-0 items-center gap-2 border-b border-border", rail ? "justify-center px-2" : "justify-between px-3")}>
          <Link href={homeHref(product)} className={cn("flex min-w-0 items-center gap-2.5 rounded-lg py-1", rail ? "px-0" : "px-1")} onClick={() => setMobileOpen(false)} aria-label={workspaceName}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-b from-[#6eb6ff] to-[#1f6fe0] text-[14px] font-semibold text-white shadow-[0_10px_22px_-12px_rgba(59,139,255,0.95),inset_0_1px_0_rgba(255,255,255,0.28)]">{initial}</span>
            {!rail && (
              <span className="min-w-0">
                <span className="block truncate text-[13.5px] font-semibold leading-tight tracking-[-0.01em] text-foreground">{workspaceName}</span>
                <span className="block truncate text-[11.5px] leading-tight text-stone-400">{currentTenant?.slug || "workspace"}</span>
              </span>
            )}
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn("hidden h-8 w-8 shrink-0 text-stone-500 hover:text-foreground lg:inline-flex", rail && "lg:hidden")}
            onClick={() => setSidebarCollapsed(true)}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-stone-500 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-4 pt-3">
          <React.Suspense fallback={null}>
            <SidebarWithSearch
              sections={visibleSections}
              pathname={pathname}
              product={product}
              collapsed={rail}
              onNavigate={() => setMobileOpen(false)}
              onChoose={chooseProduct}
            />
          </React.Suspense>
        </div>

        <div className="shrink-0 border-t border-border p-2.5">
          {rail && (
            <Button type="button" variant="ghost" size="icon" className="mb-2 h-10 w-10 text-stone-500 hover:text-foreground" onClick={() => setSidebarCollapsed(false)} aria-label="Expand sidebar">
              <PanelLeftOpen className="h-4 w-4" />
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className={cn("group flex w-full items-center gap-2.5 rounded-xl border border-transparent p-1.5 text-left transition-colors hover:border-border hover:bg-foreground/[0.04]", rail && "justify-center")}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/15 text-[12px] font-semibold text-primary">
                  {currentUser?.full_name?.charAt(0) || "?"}
                </span>
                {!rail && (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium leading-tight text-foreground">{currentUser?.full_name || "Account"}</span>
                      <span className="block truncate text-[11.5px] leading-tight text-stone-400">{currentUser?.email || ""}</span>
                    </span>
                    <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-stone-400" strokeWidth={1.7} />
                  </>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="top" className="w-60 rounded-lg border-border bg-card p-1 shadow-lg shadow-black/5">
              <DropdownMenuLabel className="px-2 py-1.5 font-normal">
                <p className="text-[13px] font-medium text-foreground">{currentUser?.full_name}</p>
                <p className="truncate text-[12px] text-muted-foreground">{currentUser?.email}</p>
                <p className="mt-1 text-[11.5px] capitalize text-stone-400">{(currentUser?.role_name || "member").toLowerCase()}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/settings" className="cursor-pointer gap-2 rounded-md text-[13px]">
                  <Settings className="h-4 w-4" strokeWidth={1.6} /> Workspace settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <div className="flex items-center justify-between gap-3 px-2 py-1.5">
                <span className="text-[13px] text-foreground">Theme</span>
                <ThemeToggle />
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="cursor-pointer gap-2 rounded-md text-[13px] text-red-700 focus:text-red-700">
                <LogOut className="h-4 w-4" strokeWidth={1.6} /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Main */}
      <div className={cn("flex h-full min-w-0 flex-1 flex-col overflow-hidden transition-[margin] duration-300 ease-in-out", isAssistantOpen && isAssistantDocked && "lg:mr-[400px]")}>
        <header className="z-10 flex h-[60px] shrink-0 items-center justify-between gap-3 border-b border-border bg-background/75 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-stone-500 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu className="h-4 w-4" />
            </Button>
            <React.Suspense fallback={null}>
              <CurrentCrumb sections={searchableSections} />
            </React.Suspense>
          </div>

          <div className="flex items-center gap-2">
            <HeaderClock />
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden h-9 w-64 items-center gap-2 rounded-full border border-border bg-foreground/[0.03] px-3.5 text-[13px] text-stone-500 transition-colors hover:border-stone-300 hover:bg-foreground/[0.05] md:flex"
              aria-label="Search pages (Command K)"
            >
              <Search className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>Search pages</span>
              <kbd className="ml-auto rounded-md border border-border bg-foreground/[0.04] px-1.5 py-0.5 text-[10.5px] text-stone-400">⌘K</kbd>
            </button>
            <LiveFloor />
            <HeaderWallet />
            <HelpGuideButton />
            <ThemeToggle className="hidden sm:inline-flex" />
            <Button variant="outline" size="sm" onClick={() => openAssistantDrawer(askForPage(pathname))} title="Ask the assistant about this page (⌘J)" className="h-8">
              Ask AI
              <kbd className="ml-0.5 hidden rounded border border-border px-1 text-[10.5px] text-stone-400 sm:inline">⌘J</kbd>
            </Button>
          </div>
        </header>

        <FreePlanBanner />

        <main className="relative min-h-0 flex-1 overflow-y-auto">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top,var(--ambient),transparent_68%)]" />
          <div className="relative mx-auto max-w-[1240px] px-5 py-6 sm:px-8 lg:px-10 lg:py-8">
            <BudgetBanner />
            <div key={pathname} className="animate-page-in">
              {children}
            </div>
          </div>
        </main>
      </div>

      <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} sections={searchableSections} onAskAi={(q) => openAssistantDrawer(q)} />
      <AssistantDrawer />
    </div>
  )
}
