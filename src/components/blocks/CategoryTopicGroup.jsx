import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Check, ChevronDown, ChevronRight, Pencil, Trash2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { BlockItem } from '@/components/blocks/BlockItem'

export function CategoryTopicGroup({
  group,
  collapsed,
  selected,
  selectedBlockId,
  selectedSnippetId,
  expandedTopicIds,
  dragDisabled,
  editingCategory,
  categoryDraft,
  categoryError,
  onCategoryDraftChange,
  onSaveCategory,
  onCancelCategory,
  onRenameCategory,
  onDeleteCategory,
  topicEditingId,
  topicDraft,
  onTopicDraftChange,
  onSaveTopic,
  onCancelTopic,
  onRenameTopic,
  onDeleteTopic,
  onDuplicateTopic,
  onToggleCategory,
  onSelectCategory,
  onToggleTopic,
  onSelectTopic,
  onSelectSnippet,
  onRenameSnippet,
}) {
  const { isOver, setNodeRef } = useDroppable({
    id: `category:${group.categoryId}`,
    data: { type: 'category', categoryId: group.categoryId },
  })
  const ChevronIcon = collapsed ? ChevronRight : ChevronDown

  return (
    <section className="space-y-1">
      <div
        ref={setNodeRef}
        className={cn(
          'group/category flex items-center gap-1 rounded-md border px-1.5 py-1',
          selected ? 'border-neutral-300 bg-neutral-100' : 'border-transparent bg-neutral-50/70',
          isOver && 'ring-2 ring-neutral-400',
        )}
      >
        <button
          type="button"
          aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${group.name} category`}
          aria-expanded={!collapsed}
          onClick={onToggleCategory}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-neutral-500 hover:bg-neutral-200/70 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400"
        >
          <ChevronIcon className="h-3.5 w-3.5" />
        </button>
        {editingCategory ? (
          <>
            <Input
              aria-label="Rename category"
              value={categoryDraft}
              onChange={(event) => onCategoryDraftChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') onSaveCategory()
                if (event.key === 'Escape') onCancelCategory()
              }}
              className="h-7 min-w-0 flex-1 text-xs"
              autoFocus
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Save category name"
              onClick={onSaveCategory}
              className="h-7 w-7"
            >
              <Check className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Cancel category rename"
              onClick={onCancelCategory}
              className="h-7 w-7"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </>
        ) : (
          <>
            <button
              type="button"
              aria-pressed={selected}
              onClick={onSelectCategory}
              className="min-w-0 flex-1 truncate text-left text-xs font-semibold text-neutral-700"
            >
              {group.name}
            </button>
            <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-medium text-neutral-500">
              {group.items.length}
            </span>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={`Rename ${group.name}`}
              onClick={onRenameCategory}
              className="h-7 w-7 text-neutral-400 opacity-0 transition-opacity group-hover/category:opacity-100 focus-visible:opacity-100"
            >
              <Pencil className="h-3 w-3" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={`Delete ${group.name}`}
              onClick={onDeleteCategory}
              className="h-7 w-7 text-neutral-400 opacity-0 transition-opacity group-hover/category:opacity-100 focus-visible:opacity-100 hover:text-red-600"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </>
        )}
      </div>
      {editingCategory && categoryError && (
        <p className="px-10 text-xs text-red-600">{categoryError}</p>
      )}

      {!collapsed && (
        <div className="space-y-1 pl-1">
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
                  selectedSnippetId={selectedSnippetId}
                  editing={topicEditingId === block.id}
                  draft={topicDraft}
                  onDraftChange={onTopicDraftChange}
                  dragDisabled={dragDisabled}
                  onToggleExpand={() => onToggleTopic(block.id)}
                  onSelect={() => onSelectTopic(block.id)}
                  onSaveRename={() => onSaveTopic(block.id)}
                  onCancelRename={onCancelTopic}
                  onRename={() => onRenameTopic(block)}
                  onDuplicate={() => onDuplicateTopic(block.id)}
                  onDelete={() => onDeleteTopic(block)}
                  onSelectSnippet={onSelectSnippet}
                  onRenameSnippet={onRenameSnippet}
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
