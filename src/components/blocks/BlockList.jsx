import { useMemo, useState } from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { Plus, Search, Tag, X } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import {
  addBlock,
  deleteBlock,
  duplicateBlock,
  moveBlock,
  selectBlock,
  setSearchQuery,
} from '@/features/blocks/blocksSlice'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { CategoryTopicGroup } from '@/components/blocks/CategoryTopicGroup'
import { CategoryManagerDialog } from '@/components/blocks/CategoryManagerDialog'
import { AdvancedImportDialog } from '@/components/blocks/AdvancedImportDialog'

function getDropPosition(activeRect, overRect) {
  if (!activeRect || !overRect) return 'after'
  const activeCenter = activeRect.top + activeRect.height / 2
  const overCenter = overRect.top + overRect.height / 2
  return activeCenter < overCenter ? 'before' : 'after'
}

export function BlockList({ onAfterSelect, treeState }) {
  const dispatch = useAppDispatch()
  const { items: blocks, selectedBlockId, searchQuery } = useAppSelector((state) => state.blocks)
  const categories = useAppSelector((state) => state.categories.items)

  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false)
  const [topicToDelete, setTopicToDelete] = useState(null)
  const [localCollapsedCategoryIds, setLocalCollapsedCategoryIds] = useState(() => new Set())
  const [localExpandedTopicIds, setLocalExpandedTopicIds] = useState(() => new Set())
  const [dropIndicator, setDropIndicator] = useState(null)
  const collapsedCategoryIds =
    treeState?.collapsedCategoryIds ?? localCollapsedCategoryIds
  const setCollapsedCategoryIds =
    treeState?.setCollapsedCategoryIds ?? setLocalCollapsedCategoryIds
  const expandedTopicIds = treeState?.expandedTopicIds ?? localExpandedTopicIds
  const setExpandedTopicIds = treeState?.setExpandedTopicIds ?? setLocalExpandedTopicIds

  const categoryMap = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  )

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filteredBlocks = useMemo(() => {
    if (!normalizedQuery) return blocks
    return blocks.filter((block) => {
      const categoryName = (block.categoryId ? categoryMap.get(block.categoryId) : '') || ''
      return (
        block.title.toLowerCase().includes(normalizedQuery) ||
        categoryName.toLowerCase().includes(normalizedQuery)
      )
    })
  }, [blocks, categoryMap, normalizedQuery])

  const groups = useMemo(() => {
    const result = categories.map((category) => ({
      categoryId: category.id,
      droppableId: `category:${category.id}`,
      name: category.name,
      items: filteredBlocks.filter((block) => block.categoryId === category.id),
    }))
    const uncategorized = filteredBlocks.filter(
      (block) => !block.categoryId || !categoryMap.has(block.categoryId),
    )

    if (!normalizedQuery || uncategorized.length > 0) {
      result.push({
        categoryId: null,
        droppableId: 'category:uncategorized',
        name: 'Uncategorized',
        items: uncategorized,
      })
    }

    return normalizedQuery ? result.filter((group) => group.items.length > 0) : result
  }, [categories, categoryMap, filteredBlocks, normalizedQuery])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const handleDragOver = (event) => {
    const { active, over } = event
    if (!active || !over || String(over.id).startsWith('category:')) {
      setDropIndicator(null)
      return
    }
    const position = getDropPosition(
      active.rect.current.translated || active.rect.current.initial,
      over.rect,
    )
    setDropIndicator({ id: String(over.id), position })
  }

  const handleDragEnd = (event) => {
    setDropIndicator(null)
    const { active, over } = event
    if (!over || active.id === over.id) return

    const targetBlock = blocks.find((block) => block.id === over.id)
    if (targetBlock) {
      const position =
        dropIndicator?.id === targetBlock.id
          ? dropIndicator.position
          : getDropPosition(
              active.rect.current.translated || active.rect.current.initial,
              over.rect,
            )
      dispatch(
        moveBlock({
          activeId: active.id,
          overId: targetBlock.id,
          categoryId: targetBlock.categoryId,
          position,
        }),
      )
      return
    }

    const targetGroup = groups.find((group) => group.droppableId === over.id)
    if (targetGroup) {
      dispatch(moveBlock({ activeId: active.id, categoryId: targetGroup.categoryId }))
    }
  }

  const handleCreateTopic = () => {
    dispatch(addBlock({ title: `Topic ${blocks.length + 1}` }))
    onAfterSelect?.()
  }

  const toggleCategory = (categoryId) => {
    setCollapsedCategoryIds((current) => {
      const next = new Set(current)
      if (next.has(categoryId)) {
        next.delete(categoryId)
      } else {
        next.add(categoryId)
      }
      return next
    })
  }

  const toggleTopic = (topicId) => {
    setExpandedTopicIds((current) => {
      const next = new Set(current)
      if (next.has(topicId)) {
        next.delete(topicId)
      } else {
        next.add(topicId)
      }
      return next
    })
  }

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="space-y-2.5 border-b border-neutral-200 p-3">
        <div className="space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            Topics ({blocks.length})
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setCategoryDialogOpen(true)}
              title="Manage categories"
              className="min-w-0 w-full gap-1 px-1.5"
            >
              <Tag className="h-3.5 w-3.5 shrink-0" />
              <span className="min-w-0 truncate text-xs">Categories</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleCreateTopic}
              className="min-w-0 w-full gap-1 px-1.5"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span className="min-w-0 truncate">Add Topic</span>
            </Button>
          </div>
        </div>

        <AdvancedImportDialog />

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
          <Input
            aria-label="Search topics"
            value={searchQuery}
            onChange={(event) => dispatch(setSearchQuery(event.target.value))}
            placeholder="Search topics or categories..."
            className="h-8 pl-8 pr-7 text-xs"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => dispatch(setSearchQuery(''))}
              className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-neutral-400 hover:text-neutral-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-2">
        {blocks.length === 0 && categories.length === 0 ? (
          <div className="rounded-lg border border-dashed border-neutral-200 bg-neutral-50/70 p-4 text-center">
            <p className="text-xs text-neutral-500">No topics yet.</p>
            <Button type="button" size="sm" className="mt-2.5" onClick={handleCreateTopic}>
              <Plus className="h-3.5 w-3.5" />
              New Topic
            </Button>
          </div>
        ) : normalizedQuery && filteredBlocks.length === 0 ? (
          <div className="p-4 text-center text-xs text-neutral-500">
            No topics match &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={() => setDropIndicator(null)}
              onDragOver={handleDragOver}
              onDragEnd={handleDragEnd}
              onDragCancel={() => setDropIndicator(null)}
            >
              <div className="space-y-2">
                {groups.map((group) => (
                  <CategoryTopicGroup
                    key={group.droppableId}
                    group={group}
                    collapsed={
                      !normalizedQuery && collapsedCategoryIds.has(group.categoryId)
                    }
                    expandedTopicIds={expandedTopicIds}
                    selectedBlockId={selectedBlockId}
                    dragDisabled={Boolean(normalizedQuery)}
                    dropIndicator={dropIndicator}
                    onToggleCategory={toggleCategory}
                    onToggleTopic={toggleTopic}
                    onSelectTopic={(id) => {
                      dispatch(selectBlock(id))
                      onAfterSelect?.()
                    }}
                    onDuplicateTopic={(id) => dispatch(duplicateBlock(id))}
                    onDeleteTopic={setTopicToDelete}
                  />
                ))}
              </div>
            </DndContext>
            {blocks.length === 0 && (
              <p className="px-2 py-3 text-center text-xs text-neutral-500">
                No topics yet. Add a topic or import a folder to get started.
              </p>
            )}
          </>
        )}
      </div>

      <CategoryManagerDialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen} />

      <ConfirmDialog
        open={Boolean(topicToDelete)}
        onOpenChange={(open) => {
          if (!open) setTopicToDelete(null)
        }}
        title={`Delete topic "${topicToDelete?.title || 'Untitled Topic'}"?`}
        description="This topic and all of its snippets will be permanently removed from this session."
        confirmLabel="Delete Topic"
        onConfirm={() => {
          if (topicToDelete) {
            dispatch(deleteBlock(topicToDelete.id))
            setTopicToDelete(null)
          }
        }}
      />
    </div>
  )
}
