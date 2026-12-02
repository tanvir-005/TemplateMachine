import { AlertCircle } from 'lucide-react'

export function SessionNotice({ compact = false }) {
  if (compact) {
    return (
      <div
        role="status"
        className="hidden xl:flex items-center gap-1.5 rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] text-neutral-600"
        title="Your notebook exists only in this browser session. Download your PDF before refreshing or closing this page."
      >
        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
        <span>In-memory session only</span>
      </div>
    )
  }

  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 border-b border-neutral-200 bg-neutral-50 px-4 py-1.5 text-xs text-neutral-600"
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
      <span>
        Your notebook exists only in this browser session. Download your PDF before refreshing or
        closing this page.
      </span>
    </div>
  )
}
