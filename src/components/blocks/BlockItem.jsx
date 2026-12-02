import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Copy, GripVertical, MoreHorizontal, Trash2 } from 'lucide-react'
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
  categoryName,
  selected,
  dragDisabled,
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

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group flex items-center gap-1.5 rounded-lg border px-2 py-2 text-left transition-colors',
        selected
          ? 'border-neutral-300 bg-neutral-100/90 text-neutral-900'
          : 'border-transparent bg-white hover:border-neutral-200 hover:bg-neutral-50',
        isDragging && 'z-20 border-neutral-300 bg-white opacity-90 shadow-md',
      )}
    >
      <button
        type="button"
        aria-label={`Reorder ${block.title}`}
        title={dragDisabled ? 'Clear search to reorder blocks' : 'Drag to reorder'}
        className={cn(
          'flex h-6 w-5 shrink-0 items-center justify-center rounded text-neutral-400',
          dragDisabled
            ? 'cursor-not-allowed opacity-40'
            : 'cursor-grab hover:text-neutral-700 active:cursor-grabbing',
        )}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={() => onSelect(block.id)}
        className="min-w-0 flex-1 text-left cursor-pointer"
      >
        <div className="truncate text-xs font-medium text-neutral-900">
          {block.title?.trim() || 'Untitled Block'}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-neutral-500">
          <span className="truncate">{categoryName || 'Uncategorized'}</span>
          <span>&middot;</span>
          <span className="shrink-0">
            {block.snippets.length} {block.snippets.length === 1 ? 'snippet' : 'snippets'}
          </span>
        </div>
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Actions for ${block.title || 'block'}`}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-neutral-400 hover:bg-neutral-200/70 hover:text-neutral-800 cursor-pointer"
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => onDuplicate(block.id)}>
            <Copy className="h-3.5 w-3.5 text-neutral-500" />
            <span>Duplicate block</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => onDelete(block)}
            className="text-red-600 focus:bg-red-50 focus:text-red-700"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete block</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
