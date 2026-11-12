"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Container, Reveal, Section } from "./ui"

const LINKS = [
  { label: "Live call", href: "#demo" },
  { label: "Pricing", href: "#pricing" },
  { label: "API docs", href: "/docs" },
  { label: "Sign in", href: "/login" },
]

export function FinalCta() {
  return (
    <Section dark className="pb-8">
      <Reveal>
        <div className="mx-auto max-w-3xl text-center">
          <p className="lp-eyebrow">Ready when you are</p>
          <h2 className="lp-head mt-5 text-[clamp(44px,7vw,92px)]">
            Pick up <strong>every call.</strong>
          </h2>
          <p className="mt-5 text-[16px] text-[#a9aab0]">10 free minutes. No card.</p>
          <Link href="/signup" className="lp-key lp-key-on-dark mt-9">
            Start free
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Reveal>
    </Section>
  )
}

export function Footer() {
  return (
    <footer className="lp-dark">
      <Container className="flex flex-wrap items-center justify-between gap-6 border-t border-[#27272a] pb-12 pt-8">
        <Link href="/" className="lp-head text-[22px] !text-[#d4d4d8]">
          CallPlus<sup className="ml-0.5 text-[0.5em] font-normal">®</sup>
        </Link>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-7 gap-y-3 text-[14px] text-[#a9aab0]">
          {LINKS.map((l) =>
            l.href.startsWith("#") ? (
              <a key={l.label} href={l.href} className="border-b border-[#71717a] pb-px transition hover:text-white">
                {l.label}
              </a>
            ) : (
              <Link key={l.label} href={l.href} className="border-b border-[#71717a] pb-px transition hover:text-white">
                {l.label}
              </Link>
            )
          )}
        </nav>
        <span className="text-[12.5px] text-[#a1a1aa]">© {new Date().getFullYear()} CallPlus</span>
      </Container>
    </footer>
  )
}
