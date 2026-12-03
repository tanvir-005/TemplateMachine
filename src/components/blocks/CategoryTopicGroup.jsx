import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { BlockItem } from '@/components/blocks/BlockItem'

export function CategoryTopicGroup({
  group,
  collapsed,
  expandedTopicIds,
  selectedBlockId,
  dragDisabled,
  dropIndicator,
  onToggleCategory,
  onToggleTopic,
  onSelectTopic,
  onDuplicateTopic,
  onDeleteTopic,
}) {
  const { isOver, setNodeRef } = useDroppable({
    id: group.droppableId,
    data: { categoryId: group.categoryId },
  })
  const ChevronIcon = collapsed ? ChevronRight : ChevronDown
  const listId = `category-topics-${group.droppableId}`

  return (
    <section className="space-y-1">
      <div
        ref={setNodeRef}
        className={cn(
          'flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold text-neutral-700 transition-colors',
          isOver ? 'bg-neutral-100 ring-2 ring-neutral-400' : 'bg-neutral-50/70',
        )}
      >
        <button
          type="button"
          aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${group.name} category`}
          aria-expanded={!collapsed}
          onClick={() => onToggleCategory(group.categoryId)}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-neutral-500 hover:bg-neutral-200/70 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400"
        >
          <ChevronIcon className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-0 flex-1 truncate">{group.name}</span>
        <span className="shrink-0 rounded-full bg-white px-1.5 py-0.5 text-[10px] font-medium text-neutral-500">
          {group.items.length}
        </span>
      </div>

      {!collapsed && (
        <div id={listId} className="space-y-1 pl-1">
          {group.items.length > 0 ? (
            <SortableContext
              items={group.items.map((block) => block.id)}
              strategy={verticalListSortingStrategy}
            >
              {group.items.map((block) => (
                <BlockItem
                  key={block.id}
                  block={block}
                  selected={block.id === selectedBlockId}
                  expanded={expandedTopicIds.has(block.id)}
                  dragDisabled={dragDisabled}
                  dropPosition={
                    dropIndicator?.id === block.id ? dropIndicator.position : null
                  }
                  onToggleExpand={() => onToggleTopic(block.id)}
                  onSelect={() => onSelectTopic(block.id)}
                  onDuplicate={() => onDuplicateTopic(block.id)}
                  onDelete={() => onDeleteTopic(block)}
                />
              ))}
            </SortableContext>
          ) : (
            <p className="px-3 py-2 text-[11px] text-neutral-400">No topics in this category.</p>
          )}
        </div>
      )}
    </section>
  )
}
