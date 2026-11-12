"use client"

import * as React from "react"
import * as TabsPrimitive from "@radix-ui/react-tabs"
import Link from "next/link"
import { cn } from "@/lib/utils"

/** The one tab look in the app: a soft pill track with a lifted active tab. */
export const tabsListClass =
  "inline-flex h-10 max-w-full items-center justify-start gap-1 overflow-x-auto rounded-lg bg-stone-100 p-1 text-muted-foreground"
export const tabsTriggerClass =
  "inline-flex h-8 items-center whitespace-nowrap rounded-md px-3.5 text-[13px] font-medium text-stone-500 transition-all hover:text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b84ff]/60 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-card data-[state=active]:text-stone-900 data-[state=active]:shadow-[0_1px_3px_rgba(15,23,42,0.12)] dark:data-[state=active]:bg-stone-300 dark:data-[state=active]:shadow-none"

const Tabs = TabsPrimitive.Root

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(tabsListClass, className)}
    {...props}
  />
))
TabsList.displayName = TabsPrimitive.List.displayName

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(tabsTriggerClass, className)}
    {...props}
  />
))
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-5 focus-visible:outline-none",
      className
    )}
    {...props}
  />
))
TabsContent.displayName = TabsPrimitive.Content.displayName

export interface TabStripItem {
  id: string
  label: string
  /** A page to go to. Leave out for a tab that only switches what this page shows. */
  href?: string
}

/**
 * Tabs that are page links (CRM, Workspace, Operations) or that switch a view held in state
 * (Developers), drawn exactly like Tabs. Use Tabs when each tab has its own panel.
 */
function TabStrip({
  items,
  active,
  onSelect,
  label,
  className,
}: {
  items: TabStripItem[]
  active: string
  onSelect?: (id: string) => void
  label: string
  className?: string
}) {
  return (
    <nav aria-label={label} className={cn(tabsListClass, "flex-wrap", className)}>
      {items.map((item) => {
        const isActive = item.id === active
        const common = {
          "data-state": isActive ? "active" : "inactive",
          className: tabsTriggerClass,
        } as const
        return item.href ? (
          <Link key={item.id} href={item.href} aria-current={isActive ? "page" : undefined} {...common}>
            {item.label}
          </Link>
        ) : (
          <button key={item.id} type="button" aria-pressed={isActive} onClick={() => onSelect?.(item.id)} {...common}>
            {item.label}
          </button>
        )
      })}
    </nav>
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, TabStrip }
