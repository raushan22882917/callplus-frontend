import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = {
  title: "Create an account",
  description: "Start CallPlus free with 10 AI minutes. No card required. Get an Indian number from CallPlus, or connect your own Vobiz account.",
  alternates: { canonical: "/signup" },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
