import type { Metadata } from "next"
import type { ReactNode } from "react"
import { NOINDEX } from "@/lib/seo"

export const metadata: Metadata = { ...NOINDEX, title: "Log in" }

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
