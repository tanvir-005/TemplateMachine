import { useState } from 'react'
import { Copy, Trash2 } from 'lucide-react'
import { useAppDispatch } from '@/app/hooks'
import {
  assignBlockCategory,
  deleteBlock,
  duplicateBlock,
  updateBlock,
} from '@/features/blocks/blocksSlice'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { CategorySelector } from '@/components/blocks/CategorySelector'

export function BlockHeader({ block }) {
  const dispatch = useAppDispatch()
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_220px_auto] md:items-end">
        <div className="space-y-1.5">
          <Label htmlFor={`block-title-${block.id}`}>Topic Title</Label>
          <Input
            id={`block-title-${block.id}`}
            value={block.title}
            onChange={(e) => dispatch(updateBlock({ id: block.id, title: e.target.value }))}
            placeholder="e.g., Dijkstra's Algorithm"
            className="text-base font-semibold"
          />
        </div>

        <div className="space-y-1.5">
          <Label>Category</Label>
          <CategorySelector
            value={block.categoryId}
            onChange={(categoryId) =>
              dispatch(assignBlockCategory({ blockId: block.id, categoryId }))
            }
          />
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => dispatch(duplicateBlock(block.id))}
            title="Duplicate topic"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Duplicate</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirmDeleteOpen(true)}
            className="text-red-600 hover:bg-red-50 hover:text-red-700"
            title="Delete topic"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="sr-only sm:not-sr-only">Delete</span>
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={`Delete topic "${block.title || 'Untitled Topic'}"?`}
        description="This topic and all of its snippets will be permanently removed from this session."
        confirmLabel="Delete Topic"
        onConfirm={() => dispatch(deleteBlock(block.id))}
      />
    </div>
  )
}
