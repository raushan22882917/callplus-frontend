"use client"

import * as React from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"

const LINKS = [
  { label: "Live call", href: "#demo" },
  { label: "How it works", href: "#how" },
  { label: "Capabilities", href: "#capabilities" },
  { label: "Pricing", href: "#pricing" },
]

/** A floating raised pill that appears once the hero has scrolled away. */
export function StickyNav({ signedIn }: { signedIn: boolean }) {
  const [visible, setVisible] = React.useState(false)

  React.useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 0.85)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <nav
      aria-label="Quick navigation"
      aria-hidden={!visible}
      className={cn(
        "lp-nav cp-motion fixed left-1/2 top-4 z-50 flex w-[min(94vw,820px)] -translate-x-1/2 items-center justify-between gap-4 py-2 pl-6 pr-2 transition-all duration-300",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-6 opacity-0"
      )}
    >
      <a href="#" className="lp-head text-[17px] !text-[#18181b]" tabIndex={visible ? 0 : -1}>
        CallPlus<sup className="ml-0.5 text-[0.55em] font-normal">®</sup>
      </a>
      <ul className="hidden items-center gap-6 md:flex">
        {LINKS.map((l) => (
          <li key={l.href}>
            <a href={l.href} tabIndex={visible ? 0 : -1} className="lp-navlink">
              {l.label}
            </a>
          </li>
        ))}
      </ul>
      <Link href={signedIn ? "/dashboard" : "/signup"} tabIndex={visible ? 0 : -1} className="lp-key lp-key-dark lp-key-sm">
        {signedIn ? "Open console" : "Start free"}
      </Link>
    </nav>
  )
}
