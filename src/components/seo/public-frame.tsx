import Link from "next/link"
import type { ReactNode } from "react"

/** The public pages that exist to be read: answers, privacy, and the same chrome on both. */
export function PublicFrame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-zinc-900 antialiased">
      <header className="border-b border-zinc-200">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
          <Link href="/" className="text-[15px] font-semibold tracking-tight">CallPlus</Link>
          <nav aria-label="Public" className="flex items-center gap-4 text-[13.5px] text-zinc-600">
            <Link href="/answers" className="hover:text-zinc-900">Answers</Link>
            <Link href="/docs" className="hover:text-zinc-900">API</Link>
            <Link href="/signup" className="rounded-lg bg-[#2b84ff] px-3 py-1.5 font-medium text-white hover:bg-[#1f6fe0]">Start free</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-12">{children}</main>
      <footer className="border-t border-zinc-200">
        <div className="mx-auto flex max-w-3xl flex-wrap gap-x-5 gap-y-2 px-5 py-6 text-[13px] text-zinc-500">
          <Link href="/" className="hover:text-zinc-800">Home</Link>
          <Link href="/answers" className="hover:text-zinc-800">Answers</Link>
          <Link href="/docs" className="hover:text-zinc-800">API docs</Link>
          <Link href="/privacy" className="hover:text-zinc-800">Privacy</Link>
          <Link href="/terms" className="hover:text-zinc-800">Terms</Link>
          <Link href="/pricing" className="hover:text-zinc-800">Pricing</Link>
          <Link href="/about" className="hover:text-zinc-800">About</Link>
          <Link href="/security" className="hover:text-zinc-800">Security</Link>
          <Link href="/contact" className="hover:text-zinc-800">Contact</Link>
          <Link href="/signup" className="hover:text-zinc-800">Create account</Link>
        </div>
      </footer>
    </div>
  )
}
