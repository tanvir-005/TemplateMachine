import { useMemo, useState } from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { Plus, Search, Tag, X } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import {
  addBlock,
  deleteBlock,
  duplicateBlock,
  reorderBlocks,
  selectBlock,
  setSearchQuery,
} from '@/features/blocks/blocksSlice'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { BlockItem } from '@/components/blocks/BlockItem'
import { CategoryManagerDialog } from '@/components/blocks/CategoryManagerDialog'
import { AdvancedImportDialog } from '@/components/blocks/AdvancedImportDialog'

export function BlockList({ onAfterSelect }) {
  const dispatch = useAppDispatch()
  const { items: blocks, selectedBlockId, searchQuery } = useAppSelector((state) => state.blocks)
  const categories = useAppSelector((state) => state.categories.items)

  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false)
  const [blockToDelete, setBlockToDelete] = useState(null)

  const categoryMap = useMemo(() => {
    const map = new Map()
    for (const c of categories) {
      map.set(c.id, c.name)
    }
    return map
  }, [categories])

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filteredBlocks = useMemo(() => {
    if (!normalizedQuery) return blocks
    return blocks.filter((b) => {
      const catName = (b.categoryId ? categoryMap.get(b.categoryId) : '') || ''
      return (
        b.title.toLowerCase().includes(normalizedQuery) ||
        catName.toLowerCase().includes(normalizedQuery)
      )
    })
  }, [blocks, categoryMap, normalizedQuery])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const handleDragEnd = (event) => {
    const { active, over } = event
    if (over && active.id !== over.id) {
      dispatch(reorderBlocks({ activeId: active.id, overId: over.id }))
    }
  }

  const handleCreateBlock = () => {
    dispatch(addBlock({ title: `Block ${blocks.length + 1}` }))
    onAfterSelect?.()
  }

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="border-b border-neutral-200 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            Blocks ({blocks.length})
          </span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setCategoryDialogOpen(true)}
              title="Manage categories"
            >
              <Tag className="h-3.5 w-3.5" />
              <span className="text-xs">Categories</span>
            </Button>
            <Button type="button" size="sm" onClick={handleCreateBlock}>
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </Button>
          </div>
        </div>

        <AdvancedImportDialog />

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
          <Input
            aria-label="Search blocks"
            value={searchQuery}
            onChange={(e) => dispatch(setSearchQuery(e.target.value))}
            placeholder="Search blocks or categories..."
            className="h-8 pl-8 pr-7 text-xs"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => dispatch(setSearchQuery(''))}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {blocks.length === 0 ? (
          <div className="rounded-lg border border-dashed border-neutral-200 bg-neutral-50/70 p-4 text-center">
            <p className="text-xs text-neutral-500">No blocks yet.</p>
            <Button type="button" size="sm" className="mt-2.5" onClick={handleCreateBlock}>
              <Plus className="h-3.5 w-3.5" />
              New Block
            </Button>
          </div>
        ) : filteredBlocks.length === 0 ? (
          <div className="p-4 text-center text-xs text-neutral-500">
            No blocks match &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filteredBlocks.map((b) => b.id)}
              strategy={verticalListSortingStrategy}
            >
              {filteredBlocks.map((block) => (
                <BlockItem
                  key={block.id}
                  block={block}
                  categoryName={block.categoryId ? categoryMap.get(block.categoryId) : null}
                  selected={block.id === selectedBlockId}
                  dragDisabled={Boolean(normalizedQuery)}
                  onSelect={(id) => {
                    dispatch(selectBlock(id))
                    onAfterSelect?.()
                  }}
                  onDuplicate={(id) => dispatch(duplicateBlock(id))}
                  onDelete={(blk) => setBlockToDelete(blk)}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </div>

      <CategoryManagerDialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen} />

      <ConfirmDialog
        open={Boolean(blockToDelete)}
        onOpenChange={(open) => {
          if (!open) setBlockToDelete(null)
        }}
        title={`Delete block "${blockToDelete?.title || 'Untitled Block'}"?`}
        description="This block and all of its snippets will be permanently removed from this session."
        confirmLabel="Delete Block"
        onConfirm={() => {
          if (blockToDelete) {
            dispatch(deleteBlock(blockToDelete.id))
            setBlockToDelete(null)
          }
        }}
      />
    </div>
  )
}
