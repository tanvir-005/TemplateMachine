import { AppHeader } from '@/components/layout/AppHeader'

export function AppLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-900">
      <AppHeader />
      <main className="flex flex-1 flex-col min-h-0">{children}</main>
    </div>
  )
}
