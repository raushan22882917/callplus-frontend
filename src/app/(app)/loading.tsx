import { PageLoader } from "@/components/ui/page-loader"

// Shown inside the app shell while a page is loading, so moving between sections never flashes blank.
export default function Loading() {
  return <PageLoader messages={["Loading…", "Fetching your latest data…"]} />
}
