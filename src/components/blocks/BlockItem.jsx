import { useState } from 'react'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileCode2,
  GripVertical,
  Pencil,
  Trash2,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

function SnippetTreeItem({
  blockId,
  snippet,
  selected,
  dragDisabled,
  onSelect,
  onRename,
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(snippet.title)
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
  } = useSortable({
    id: `snippet-source:${snippet.id}`,
    data: { type: 'snippet', blockId, snippetId: snippet.id },
    disabled: dragDisabled,
  })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const save = () => {
    onRename(blockId, snippet.id, draft)
    setEditing(false)
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn('pl-3', isDragging && 'opacity-50')}
    >
      <div
        className={cn(
          'group/snippet flex items-center gap-1 rounded px-1 py-0.5',
          selected ? 'bg-neutral-100 text-neutral-900' : 'text-neutral-600 hover:bg-neutral-50',
          isOver && 'ring-1 ring-neutral-400',
        )}
      >
        <button
          ref={setActivatorNodeRef}
          type="button"
          aria-label={`Drag snippet ${snippet.title || 'Untitled'}`}
          title={dragDisabled ? 'Clear search to move snippets' : 'Drag to move snippet'}
          className={cn(
            'flex h-6 w-5 shrink-0 items-center justify-center rounded text-neutral-400',
            dragDisabled ? 'cursor-not-allowed opacity-40' : 'cursor-grab active:cursor-grabbing',
          )}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-3 w-3" />
        </button>
        <FileCode2 className="h-3 w-3 shrink-0 text-neutral-400" />
        {editing ? (
          <>
            <Input
              aria-label="Snippet title"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') save()
                if (event.key === 'Escape') setEditing(false)
              }}
              className="h-6 min-w-0 flex-1 px-1 text-[11px]"
              autoFocus
            />
            <button type="button" aria-label="Save snippet name" onClick={save}>
              <Check className="h-3 w-3" />
            </button>
            <button
              type="button"
              aria-label="Cancel snippet rename"
              onClick={() => setEditing(false)}
            >
              <X className="h-3 w-3" />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onSelect}
              className="min-w-0 flex-1 truncate text-left text-[11px]"
            >
              {snippet.title || 'Untitled Snippet'}
            </button>
            <button
              type="button"
              aria-label={`Rename snippet ${snippet.title || 'Untitled'}`}
              onClick={() => {
                setDraft(snippet.title)
                setEditing(true)
              }}
              className="rounded p-1 text-neutral-400 opacity-0 group-hover/snippet:opacity-100 focus-visible:opacity-100"
            >
              <Pencil className="h-3 w-3" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export function BlockItem({
  block,
  selected,
  expanded,
  selectedSnippetId,
  editing,
  draft,
  onDraftChange,
  dragDisabled,
  onToggleExpand,
  onSelect,
  onSaveRename,
  onCancelRename,
  onRename,
  onDuplicate,
  onDelete,
  onSelectSnippet,
  onRenameSnippet,
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
    data: { type: 'topic', blockId: block.id, categoryId: block.categoryId },
    disabled: dragDisabled,
  })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }
  const ExpandIcon = expanded ? ChevronDown : ChevronRight
  const title = block.title?.trim() || 'Untitled Topic'

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group/topic relative rounded-lg border transition-colors',
        selected ? 'border-neutral-400 bg-neutral-100/90' : 'border-transparent hover:bg-neutral-50',
        isDragging && 'z-20 border-neutral-300 opacity-80 shadow-md',
      )}
    >
      <div className="flex items-center gap-1 px-1 py-1">
        <button
          type="button"
          aria-label={`Reorder topic ${title}`}
          title={dragDisabled ? 'Clear search to reorder topics' : 'Drag to reorder or move topic'}
          className={cn(
            'flex h-7 w-5 shrink-0 items-center justify-center rounded text-neutral-400',
            dragDisabled ? 'cursor-not-allowed opacity-40' : 'cursor-grab active:cursor-grabbing',
          )}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-label={`Select topic ${title}`}
          aria-pressed={selected}
          onClick={onSelect}
          className="min-w-0 flex-1 truncate text-left text-xs font-medium text-neutral-900"
        >
          {title}
        </button>
        <button
          type="button"
          aria-label={`${expanded ? 'Collapse' : 'Expand'} topic ${title}`}
          aria-expanded={expanded}
          onClick={onToggleExpand}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-neutral-500 hover:bg-neutral-100"
        >
          <ExpandIcon className="h-3.5 w-3.5" />
        </button>
        {!editing && (
          <div className="flex shrink-0 items-center opacity-0 group-hover/topic:opacity-100 focus-within:opacity-100">
            <button
              type="button"
              aria-label={`Rename topic ${title}`}
              onClick={onRename}
              className="rounded p-1 text-neutral-400 hover:text-neutral-800"
            >
              <Pencil className="h-3 w-3" />
            </button>
            <button
              type="button"
              aria-label={`Duplicate topic ${title}`}
              onClick={onDuplicate}
              className="rounded p-1 text-neutral-400 hover:text-neutral-800"
            >
              <Copy className="h-3 w-3" />
            </button>
            <button
              type="button"
              aria-label={`Delete topic ${title}`}
              onClick={onDelete}
              className="rounded p-1 text-neutral-400 hover:text-red-600"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>

      {editing && (
        <div className="flex gap-1 border-t border-neutral-200 px-2 py-1.5">
          <Input
            aria-label="Rename topic"
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') onSaveRename()
              if (event.key === 'Escape') onCancelRename()
            }}
            className="h-7 min-w-0 text-xs"
            autoFocus
          />
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Save topic name"
            onClick={onSaveRename}
            className="h-7 w-7"
          >
            <Check className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Cancel topic rename"
            onClick={onCancelRename}
            className="h-7 w-7"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {expanded && (
        <div className="space-y-0.5 border-t border-neutral-100 py-1">
          {block.snippets.length === 0 ? (
            <p className="px-4 py-1 text-[11px] text-neutral-400">No snippets.</p>
          ) : (
            <SortableContext
              items={block.snippets.map((snippet) => `snippet-source:${snippet.id}`)}
              strategy={verticalListSortingStrategy}
            >
              {block.snippets.map((snippet) => (
                <SnippetTreeItem
                  key={snippet.id}
                  blockId={block.id}
                  snippet={snippet}
                  selected={snippet.id === selectedSnippetId}
                  dragDisabled={dragDisabled}
                  onSelect={() => onSelectSnippet(block.id, snippet.id)}
                  onRename={onRenameSnippet}
                />
              ))}
            </SortableContext>
          )}
        </div>
      )}
    </div>
  )
}
