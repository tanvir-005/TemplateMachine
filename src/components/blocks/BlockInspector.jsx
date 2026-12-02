import { AlertTriangle, FileCode, Settings } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { assignBlockCategory, updateBlock } from '@/features/blocks/blocksSlice'
import { setActiveView } from '@/features/notebook/notebookSlice'
import { CategorySelector } from '@/components/blocks/CategorySelector'
import { DocumentSettings } from '@/components/document/DocumentSettings'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'

export function BlockInspector({ block }) {
  const dispatch = useAppDispatch()
  const categories = useAppSelector((state) => state.categories.items)

  const categoryName = block
    ? categories.find((c) => c.id === block.categoryId)?.name || 'Uncategorized'
    : null

  const nonEmptySnippets = block
    ? block.snippets.filter((s) => s.content && s.content.trim().length > 0).length
    : 0

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-white p-4 space-y-5">
      <div>
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500">
          <FileCode className="h-3.5 w-3.5" />
          <span>Block Inspector</span>
        </div>

        {block ? (
          <div className="mt-3 space-y-3">
            <div className="space-y-1">
              <Label htmlFor="inspector-title">Title</Label>
              <Input
                id="inspector-title"
                value={block.title}
                onChange={(e) => dispatch(updateBlock({ id: block.id, title: e.target.value }))}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label>Category</Label>
              <CategorySelector
                value={block.categoryId}
                onChange={(categoryId) =>
                  dispatch(assignBlockCategory({ blockId: block.id, categoryId }))
                }
                className="h-8 text-xs"
              />
            </div>

            <dl className="grid grid-cols-2 gap-2 rounded-lg border border-neutral-200 bg-neutral-50 p-2.5 text-xs">
              <div>
                <dt className="text-[11px] text-neutral-500">Category</dt>
                <dd className="truncate font-medium text-neutral-900">{categoryName}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-neutral-500">Snippets</dt>
                <dd className="font-medium text-neutral-900">
                  {block.snippets.length} ({nonEmptySnippets} filled)
                </dd>
              </div>
            </dl>

            {nonEmptySnippets === 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  This block currently has no non-empty snippets and will be flagged before PDF
                  export.
                </span>
              </div>
            )}
          </div>
        ) : (
          <p className="mt-2 text-xs text-neutral-500">
            Select a block to inspect or edit its metadata.
          </p>
        )}
      </div>

      <Separator />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500">
            <Settings className="h-3.5 w-3.5" />
            <span>Document Layout</span>
          </div>
          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto p-0 text-xs"
            onClick={() => dispatch(setActiveView('preview'))}
          >
            Open Preview
          </Button>
        </div>

        <DocumentSettings compact />
      </div>
    </div>
  )
}
