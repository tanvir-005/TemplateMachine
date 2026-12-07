import { AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { selectBlock } from '@/features/blocks/blocksSlice'
import { selectCategory } from '@/features/categories/categoriesSlice'
import { validateNotebookForExport } from '@/compiler/validateNotebook'
import { Button } from '@/components/ui/button'

export function BlockInspector({ block }) {
  const dispatch = useAppDispatch()
  const notebook = useAppSelector((state) => state.notebook)
  const blocks = useAppSelector((state) => state.blocks.items)
  const validation = validateNotebookForExport({ notebook, blocks })
  const issues = [...validation.errors, ...validation.warnings].filter(
    (issue) => issue.blockId && (!block || issue.blockId === block.id),
  )

  const inspectTopic = (blockId) => {
    const target = blocks.find((item) => item.id === blockId)
    if (!target) return
    dispatch(selectCategory(target.categoryId))
    dispatch(selectBlock(target.id))
  }

  return (
    <aside className="flex h-full flex-col overflow-y-auto bg-white p-4">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
        <AlertTriangle className="h-3.5 w-3.5" />
        <span>{block ? 'Topic warnings' : 'Notebook warnings'}</span>
      </div>

      {issues.length === 0 ? (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <span>
            {block
              ? 'No export issues found for this topic.'
              : 'No topic warnings to show. Select a topic to inspect it.'}
          </span>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          {issues.map((issue, index) => {
            const isError = validation.errors.includes(issue)
            const topic = blocks.find((item) => item.id === issue.blockId)
            const Icon = isError ? AlertCircle : AlertTriangle
            return (
              <div
                key={`${issue.code}-${issue.blockId}-${issue.snippetId || index}`}
                className={`rounded-lg border p-2.5 text-xs ${
                  isError
                    ? 'border-red-200 bg-red-50 text-red-900'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                <div className="flex items-start gap-2">
                  <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <p>{issue.message}</p>
                </div>
                {topic && topic.id !== block?.id && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="mt-2 h-7 text-xs"
                    onClick={() => inspectTopic(topic.id)}
                  >
                    Open Topic
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </aside>
  )
}
