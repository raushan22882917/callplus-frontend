"use client"

import { Button } from "@/components/ui/button"

export type LoginProvider = "google"

function GoogleMark() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.9Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.5 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.8V6.5H1.4a12 12 0 0 0 0 11l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.5l4 3.1C6.3 6.9 8.9 4.8 12 4.8Z" />
    </svg>
  )
}


/**
 * "Continue with Google". Only when the platform has switched it on is the provider passed in, so nothing
 * here can be a dead button: with none, it renders nothing.
 */
export function OAuthButtons({
  providers,
  onPick,
  disabled,
}: {
  providers: LoginProvider[]
  onPick: (provider: LoginProvider) => void
  disabled?: boolean
}) {
  if (providers.length === 0) return null
  return (
    <div className="grid gap-2" role="group" aria-label="Continue with">
      {providers.map((provider) => (
        <Button key={provider} type="button" variant="outline" className="h-10 w-full gap-2.5" disabled={disabled} onClick={() => onPick(provider)}>
          <GoogleMark />
          Continue with Google
        </Button>
      ))}
    </div>
  )
}
