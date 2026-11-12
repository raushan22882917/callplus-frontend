"use client"

import { useEffect } from "react"

/** Registers /sw.js in production browsers that support it. Render once inside <body>. */
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* installability is a progressive enhancement; ignore registration failures */
    })
  }, [])
  return null
}
