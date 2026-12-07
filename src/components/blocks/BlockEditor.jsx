import { useState } from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { AlertTriangle, BookPlus, FolderPlus, PanelLeft } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import {
  moveBlock,
  moveSnippet,
  selectBlock,
  selectSnippet,
} from '@/features/blocks/blocksSlice'
import { selectCategory } from '@/features/categories/categoriesSlice'
import { BlockList } from '@/components/blocks/BlockList'
import { BlockInspector } from '@/components/blocks/BlockInspector'
import { CreateTopicDialog } from '@/components/blocks/CreateTopicDialog'
import { SnippetList } from '@/components/snippets/SnippetList'
import { EmptyState } from '@/components/common/EmptyState'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent } from '@/components/ui/sheet'

function getDropPosition(activeRect, overRect) {
  if (!activeRect || !overRect) return 'after'
  return activeRect.top + activeRect.height / 2 < overRect.top + overRect.height / 2
    ? 'before'
    : 'after'
}

export function BlockEditor() {
  const dispatch = useAppDispatch()
  const blocksState = useAppSelector((state) => state.blocks)
  const categoriesState = useAppSelector((state) => state.categories)
  const blocks = blocksState.items
  const categories = categoriesState.items
  const selectedBlock = blocks.find((block) => block.id === blocksState.selectedBlockId) || null
  const selectedCategory =
    selectedBlock?.categoryId ||
    (categories.some((category) => category.id === categoriesState.selectedCategoryId)
      ? categoriesState.selectedCategoryId
      : null)
  const category = categories.find((item) => item.id === selectedCategory) || null

  const [leftSheetOpen, setLeftSheetOpen] = useState(false)
  const [rightSheetOpen, setRightSheetOpen] = useState(false)
  const [createTopicOpen, setCreateTopicOpen] = useState(false)
  const [createTopicCategoryId, setCreateTopicCategoryId] = useState(null)
  const [collapsedCategoryIds, setCollapsedCategoryIds] = useState(() => new Set())
  const [expandedTopicIds, setExpandedTopicIds] = useState(() => new Set())
  const treeState = {
    collapsedCategoryIds,
    setCollapsedCategoryIds,
    expandedTopicIds,
    setExpandedTopicIds,
  }
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const requestCreateTopic = (categoryId) => {
    if (!categories.some((item) => item.id === categoryId)) return
    setCreateTopicCategoryId(categoryId)
    setCreateTopicOpen(true)
  }

  const handleCreateTopic = () => {
    if (selectedCategory) requestCreateTopic(selectedCategory)
  }

  const handleDragEnd = ({ active, over }) => {
    if (!active || !over) return
    const activeData = active.data.current
    const overData = over.data.current
    if (!activeData || !overData) return

    if (activeData.type === 'topic') {
      if (overData.type === 'category') {
        dispatch(moveBlock({ activeId: active.id, categoryId: overData.categoryId }))
        if (active.id === blocksState.selectedBlockId) {
          dispatch(selectCategory(overData.categoryId))
        }
        return
      }

      if (overData.type === 'topic' && active.id !== over.id) {
        dispatch(
          moveBlock({
            activeId: active.id,
            overId: over.id,
            categoryId: overData.categoryId,
            position: getDropPosition(active.rect.current.translated, over.rect),
          }),
        )
        if (active.id === blocksState.selectedBlockId) {
          dispatch(selectCategory(overData.categoryId))
        }
      }
      return
    }

    if (activeData.type !== 'snippet') return

    if (overData.type === 'category') {
      const targetHasTopics = blocks.some((block) => block.categoryId === overData.categoryId)
      if (targetHasTopics) return
      const action = dispatch(
        moveSnippet({
          sourceBlockId: activeData.blockId,
          snippetId: activeData.snippetId,
          targetCategoryId: overData.categoryId,
        }),
      )
      dispatch(selectCategory(overData.categoryId))
      dispatch(selectBlock(action.payload.createdBlockId))
      dispatch(selectSnippet(activeData.snippetId))
      setLeftSheetOpen(false)
      return
    }

    if (overData.type === 'topic' || overData.type === 'topic-target') {
      const targetBlockId = overData.blockId || over.id
      const targetBlock = blocks.find((block) => block.id === targetBlockId)
      if (!targetBlock) return
      dispatch(
        moveSnippet({
          sourceBlockId: activeData.blockId,
          snippetId: activeData.snippetId,
          targetBlockId,
        }),
      )
      dispatch(selectCategory(targetBlock.categoryId))
      dispatch(selectBlock(targetBlockId))
      dispatch(selectSnippet(activeData.snippetId))
      setLeftSheetOpen(false)
      return
    }

    if (overData.type === 'snippet-target' || overData.type === 'snippet') {
      dispatch(
        moveSnippet({
          sourceBlockId: activeData.blockId,
          snippetId: activeData.snippetId,
          targetBlockId: overData.blockId,
          overSnippetId: overData.snippetId,
          position: getDropPosition(active.rect.current.translated, over.rect),
        }),
      )
      const targetBlock = blocks.find((block) => block.id === overData.blockId)
      if (targetBlock) {
        dispatch(selectCategory(targetBlock.categoryId))
        dispatch(selectBlock(targetBlock.id))
        dispatch(selectSnippet(activeData.snippetId))
      }
      setLeftSheetOpen(false)
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <div className="flex min-h-0 flex-1 flex-col bg-neutral-50/70 lg:flex-row">
        <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-3 py-2 lg:hidden">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLeftSheetOpen(true)}
          >
            <PanelLeft className="h-3.5 w-3.5" />
            <span>Categories ({categories.length})</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setRightSheetOpen(true)}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Warnings</span>
          </Button>
        </div>

        <aside className="hidden shrink-0 border-r border-neutral-200 bg-white lg:flex lg:w-[320px] lg:flex-col xl:w-[340px]">
          <BlockList treeState={treeState} onRequestCreateTopic={requestCreateTopic} />
        </aside>

        <section className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-4xl space-y-5">
            {selectedBlock ? (
              <>
                <div className="border-b border-neutral-200 pb-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                    {category?.name || 'Category'}
                  </p>
                  <h1 className="mt-1 text-xl font-semibold text-neutral-900">
                    {selectedBlock.title || 'Untitled Topic'}
                  </h1>
                </div>
                <SnippetList block={selectedBlock} />
              </>
            ) : category ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                      Category
                    </p>
                    <h1 className="mt-1 text-xl font-semibold text-neutral-900">{category.name}</h1>
                  </div>
                  <Button type="button" onClick={handleCreateTopic}>
                    <FolderPlus className="h-4 w-4" />
                    Add Topic
                  </Button>
                </div>

                {blocks.filter((block) => block.categoryId === category.id).length > 0 ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {blocks
                      .filter((block) => block.categoryId === category.id)
                      .map((block) => (
                        <button
                          key={block.id}
                          type="button"
                          onClick={() => {
                            dispatch(selectCategory(category.id))
                            dispatch(selectBlock(block.id))
                          }}
                          className="rounded-lg border border-neutral-200 bg-white p-4 text-left transition-colors hover:border-neutral-400 hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500"
                        >
                          <span className="block font-medium text-neutral-900">
                            {block.title || 'Untitled Topic'}
                          </span>
                          <span className="mt-1 block text-xs text-neutral-500">
                            {block.snippets.length}{' '}
                            {block.snippets.length === 1 ? 'snippet' : 'snippets'}
                          </span>
                        </button>
                      ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={BookPlus}
                    title="No topics in this category"
                    description="Add a topic to start organizing snippets in this category."
                    actionLabel="Add Topic"
                    onAction={handleCreateTopic}
                  />
                )}
              </div>
            ) : (
              <EmptyState
                icon={FolderPlus}
                title="Create a category to get started"
                description="Topics must belong to a category. Add one from the left panel, then create topics inside it."
              />
            )}
          </div>
        </section>

        <aside className="hidden shrink-0 border-l border-neutral-200 bg-white xl:flex xl:w-[280px] xl:flex-col">
          <BlockInspector block={selectedBlock} />
        </aside>

        <div className="fixed bottom-4 right-4 z-20 hidden lg:flex xl:hidden">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="bg-white shadow-sm"
            onClick={() => setRightSheetOpen(true)}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Warnings
          </Button>
        </div>

        <Sheet open={leftSheetOpen} onOpenChange={setLeftSheetOpen}>
          <SheetContent side="left" title="Categories and topics">
            <BlockList
              onAfterSelect={() => setLeftSheetOpen(false)}
              onRequestCreateTopic={requestCreateTopic}
              treeState={treeState}
            />
          </SheetContent>
        </Sheet>

        <Sheet open={rightSheetOpen} onOpenChange={setRightSheetOpen}>
          <SheetContent side="right" title="Warnings">
            <BlockInspector block={selectedBlock} />
          </SheetContent>
        </Sheet>

        <CreateTopicDialog
          open={createTopicOpen}
          onOpenChange={setCreateTopicOpen}
          categoryId={createTopicCategoryId}
          onCreated={() => setLeftSheetOpen(false)}
        />
      </div>
    </DndContext>
  )
}
