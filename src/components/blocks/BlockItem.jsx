import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  ChevronDown,
  ChevronRight,
  Copy,
  GripVertical,
  MoreHorizontal,
  Trash2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export function BlockItem({
  block,
  selected,
  expanded,
  dragDisabled,
  dropPosition,
  onToggleExpand,
  onSelect,
  onDuplicate,
  onDelete,
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
    disabled: dragDisabled,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }
  const nonEmptySnippets = block.snippets.filter(
    (snippet) => typeof snippet.content === 'string' && snippet.content.trim(),
  ).length
  const ExpandIcon = expanded ? ChevronDown : ChevronRight
  const title = block.title?.trim() || 'Untitled Topic'

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group relative rounded-lg border bg-white transition-colors',
        selected
          ? 'border-neutral-300 bg-neutral-100/90'
          : 'border-transparent hover:border-neutral-200 hover:bg-neutral-50',
        isDragging && 'z-20 border-neutral-300 opacity-90 shadow-md',
      )}
    >
      {dropPosition === 'before' && (
        <span
          aria-hidden="true"
          className="absolute -top-1 left-2 right-2 z-10 h-0.5 rounded bg-neutral-900"
        />
      )}

      <div className="flex items-center gap-1.5 px-2 py-1.5">
        <button
          type="button"
          aria-label={`Reorder topic ${title}`}
          title={dragDisabled ? 'Clear search to reorder topics' : 'Drag to reorder or move topic'}
          className={cn(
            'flex h-7 w-5 shrink-0 items-center justify-center rounded text-neutral-400',
            dragDisabled
              ? 'cursor-not-allowed opacity-40'
              : 'cursor-grab hover:bg-neutral-100 hover:text-neutral-700 active:cursor-grabbing',
          )}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          aria-label={`Select topic ${title}`}
          onClick={onSelect}
          className="min-w-0 flex-1 cursor-pointer truncate text-left text-xs font-medium text-neutral-900"
        >
          {title}
        </button>

        <button
          type="button"
          aria-label={`${expanded ? 'Collapse' : 'Expand'} topic ${title}`}
          aria-expanded={expanded}
          onClick={onToggleExpand}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400"
        >
          <ExpandIcon className="h-3.5 w-3.5" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Actions for topic ${title}`}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-neutral-400 hover:bg-neutral-200/70 hover:text-neutral-800 cursor-pointer"
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onDuplicate}>
              <Copy className="h-3.5 w-3.5 text-neutral-500" />
              <span>Duplicate topic</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={onDelete}
              className="text-red-600 focus:bg-red-50 focus:text-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete topic</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {expanded && (
        <div className="flex items-center justify-between border-t border-neutral-100 px-3 py-2 text-[11px] text-neutral-500">
          <span>Snippets</span>
          <span className="font-medium text-neutral-700">
            {block.snippets.length} total · {nonEmptySnippets} with content
          </span>
        </div>
      )}

      {dropPosition === 'after' && (
        <span
          aria-hidden="true"
          className="absolute -bottom-1 left-2 right-2 z-10 h-0.5 rounded bg-neutral-900"
        />
      )}
    </div>
  )
}
