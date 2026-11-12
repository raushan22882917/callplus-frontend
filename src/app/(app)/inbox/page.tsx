import { Suspense } from "react"
import InboxPage from "./screen"

export default function Page() {
  return (
    <Suspense fallback={null}>
      <InboxPage />
    </Suspense>
  )
}
