import type { Metadata } from "next"
import type { ReactNode } from "react"

export const metadata: Metadata = {
  title: "Create an account",
  description: "Start CallPlus free with 10 AI minutes. No card required. Connect the Exotel number your business already has.",
  alternates: { canonical: "/signup" },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
