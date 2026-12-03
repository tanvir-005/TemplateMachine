import { useState } from 'react'
import { BookPlus, PanelLeft, SlidersHorizontal } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { addBlock } from '@/features/blocks/blocksSlice'
import { BlockList } from '@/components/blocks/BlockList'
import { BlockHeader } from '@/components/blocks/BlockHeader'
import { BlockInspector } from '@/components/blocks/BlockInspector'
import { SnippetList } from '@/components/snippets/SnippetList'
import { EmptyState } from '@/components/common/EmptyState'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent } from '@/components/ui/sheet'

export function BlockEditor() {
  const dispatch = useAppDispatch()
  const { items: blocks, selectedBlockId } = useAppSelector((state) => state.blocks)
  const selectedBlock = blocks.find((b) => b.id === selectedBlockId) || null

  const [leftSheetOpen, setLeftSheetOpen] = useState(false)
  const [rightSheetOpen, setRightSheetOpen] = useState(false)
  const [collapsedCategoryIds, setCollapsedCategoryIds] = useState(() => new Set())
  const [expandedTopicIds, setExpandedTopicIds] = useState(() => new Set())
  const treeState = {
    collapsedCategoryIds,
    setCollapsedCategoryIds,
    expandedTopicIds,
    setExpandedTopicIds,
  }

  return (
    <div className="flex flex-1 min-h-0 flex-col lg:flex-row bg-neutral-50/70">
      {/* Mobile panel triggers */}
      <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-3 py-2 lg:hidden">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setLeftSheetOpen(true)}
        >
          <PanelLeft className="h-3.5 w-3.5" />
          <span>Topics ({blocks.length})</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setRightSheetOpen(true)}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Inspector</span>
        </Button>
      </div>

      {/* Desktop Left Panel (~240px-260px) */}
      <aside className="hidden lg:flex lg:w-[252px] lg:shrink-0 lg:flex-col lg:border-r lg:border-neutral-200 lg:bg-white">
        <BlockList treeState={treeState} />
      </aside>

      {/* Center Panel: Main Editor */}
      <section className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto max-w-4xl space-y-5">
          {selectedBlock ? (
            <>
              <BlockHeader block={selectedBlock} />
              <SnippetList block={selectedBlock} />
            </>
          ) : (
            <EmptyState
              icon={BookPlus}
              title="No topic selected"
              description="Create a topic for an algorithm, data structure, or math reference to start adding snippets."
              actionLabel="Create First Topic"
              onAction={() => dispatch(addBlock({ title: 'Binary Search' }))}
            />
          )}
        </div>
      </section>

      {/* Desktop Right Panel (~280px) */}
      <aside className="hidden xl:flex xl:w-[280px] xl:shrink-0 xl:flex-col xl:border-l xl:border-neutral-200 xl:bg-white">
        <BlockInspector block={selectedBlock} />
      </aside>

      {/* Tablet inspector button for lg screens (< xl) */}
      <div className="hidden lg:flex xl:hidden fixed bottom-4 right-4 z-20">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shadow-sm bg-white"
          onClick={() => setRightSheetOpen(true)}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Inspector &amp; Layout</span>
        </Button>
      </div>

      {/* Mobile/Tablet Left Sheet */}
      <Sheet open={leftSheetOpen} onOpenChange={setLeftSheetOpen}>
        <SheetContent side="left" title="Topics & Categories">
          <BlockList
            onAfterSelect={() => setLeftSheetOpen(false)}
            treeState={treeState}
          />
        </SheetContent>
      </Sheet>

      {/* Mobile/Tablet Right Sheet */}
      <Sheet open={rightSheetOpen} onOpenChange={setRightSheetOpen}>
        <SheetContent side="right" title="Inspector & Document Layout">
          <BlockInspector block={selectedBlock} />
        </SheetContent>
      </Sheet>
    </div>
  )
}
