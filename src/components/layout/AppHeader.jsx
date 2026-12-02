import { BookOpen, Eye, FileDown, PenLine, Settings2 } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { setActiveView } from '@/features/notebook/notebookSlice'
import { Button } from '@/components/ui/button'
import { SessionNotice } from '@/components/common/SessionNotice'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { id: 'setup', label: 'Setup', icon: Settings2 },
  { id: 'editor', label: 'Editor', icon: PenLine },
  { id: 'preview', label: 'Preview', icon: Eye },
]

export function AppHeader() {
  const dispatch = useAppDispatch()
  const { title, activeView } = useAppSelector((state) => state.notebook)
  const blockCount = useAppSelector((state) => state.blocks.items.length)

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white">
      <div className="flex h-13 items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-900 text-white">
            <BookOpen className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-neutral-900">
                TemplateMachine
              </span>
              <span className="hidden sm:inline text-neutral-300">/</span>
              <span className="hidden sm:inline truncate max-w-[220px] text-xs font-medium text-neutral-600">
                {title?.trim() || 'Untitled Notebook'}
              </span>
            </div>
          </div>
        </div>

        <nav aria-label="Primary views" className="flex items-center rounded-lg border border-neutral-200 bg-neutral-100 p-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activeView === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => dispatch(setActiveView(item.id))}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                  active
                    ? 'bg-white text-neutral-900 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
                {item.id === 'editor' && blockCount > 0 && (
                  <span className="ml-0.5 rounded bg-neutral-200/80 px-1 py-0 text-[10px] text-neutral-700">
                    {blockCount}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <SessionNotice compact />
          <Button
            size="sm"
            variant={activeView === 'preview' ? 'outline' : 'default'}
            onClick={() => dispatch(setActiveView('preview'))}
          >
            <FileDown className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Preview &amp; Export</span>
            <span className="sm:hidden">PDF</span>
          </Button>
        </div>
      </div>
      <SessionNotice />
    </header>
  )
}
