"use client"

import * as React from "react"
import Link from "next/link"
import { Mic, MessageSquare, Activity, Calculator, CreditCard, ArrowUp, LayoutDashboard } from "lucide-react"
import { useAuthStore } from "@/lib/stores/auth-store"

export function FloatingDock() {
  const [isVisible, setIsVisible] = React.useState(false)
  const { accessToken } = useAuthStore()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
    const handleScroll = () => {
      setIsVisible(window.scrollY > 300)
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  if (!isVisible) return null

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="flex items-center gap-1 sm:gap-2 p-1.5 sm:p-2 rounded-full bg-card/95 backdrop-blur-md border border-stone-200 shadow-xl shadow-stone-950/10 text-stone-700">
        <a
          href="#simulator"
          className="p-2 sm:px-3 sm:py-1.5 rounded-full hover:bg-emerald-50 hover:text-emerald-700 transition-colors flex items-center gap-1.5 text-xs font-semibold"
          title="Voice AI Demo"
        >
          <Mic className="w-4 h-4 text-emerald-600" />
          <span className="hidden md:inline">Voice Demo</span>
        </a>

        <a
          href="#capabilities"
          className="p-2 sm:px-3 sm:py-1.5 rounded-full hover:bg-emerald-50 hover:text-emerald-700 transition-colors flex items-center gap-1.5 text-xs font-semibold"
          title="Platform Capabilities"
        >
          <Activity className="w-4 h-4 text-emerald-600" />
          <span className="hidden md:inline">Features</span>
        </a>

        <a
          href="#omnichannel"
          className="p-2 sm:px-3 sm:py-1.5 rounded-full hover:bg-emerald-50 hover:text-emerald-700 transition-colors flex items-center gap-1.5 text-xs font-semibold"
          title="WhatsApp Engine"
        >
          <MessageSquare className="w-4 h-4 text-emerald-600" />
          <span className="hidden md:inline">WhatsApp</span>
        </a>

        <a
          href="#roi"
          className="p-2 sm:px-3 sm:py-1.5 rounded-full hover:bg-emerald-50 hover:text-emerald-700 transition-colors flex items-center gap-1.5 text-xs font-semibold"
          title="ROI Calculator"
        >
          <Calculator className="w-4 h-4 text-amber-600" />
          <span className="hidden md:inline">ROI</span>
        </a>

        <a
          href="#pricing"
          className="p-2 sm:px-3 sm:py-1.5 rounded-full hover:bg-emerald-50 hover:text-emerald-700 transition-colors flex items-center gap-1.5 text-xs font-semibold"
          title="Pricing Plans"
        >
          <CreditCard className="w-4 h-4 text-stone-700" />
          <span className="hidden md:inline">Pricing</span>
        </a>

        <div className="w-px h-5 bg-stone-200 mx-1" />

        {mounted && accessToken ? (
          <Link
            href="/dashboard"
            className="p-2 sm:px-3.5 sm:py-1.5 rounded-full bg-emerald-600 text-white hover:bg-emerald-700 transition-colors flex items-center gap-1.5 text-xs font-bold shadow-xs"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Console</span>
          </Link>
        ) : (
          <Link
            href="/signup"
            className="p-2 sm:px-3.5 sm:py-1.5 rounded-full bg-emerald-600 text-white hover:bg-emerald-700 transition-colors flex items-center gap-1.5 text-xs font-bold shadow-xs"
          >
            <span>Free Trial</span>
          </Link>
        )}

        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="p-2 rounded-full hover:bg-stone-100 text-stone-400 hover:text-stone-700 transition-colors ml-0.5"
          title="Scroll to top"
          aria-label="Scroll to top"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}
