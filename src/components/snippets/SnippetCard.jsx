import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Code2, FileText, GripVertical, Sigma, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { SnippetUploader } from '@/components/snippets/SnippetUploader'
import { TextEditor } from '@/components/snippets/editors/TextEditor'
import { LatexEditor } from '@/components/snippets/editors/LatexEditor'
import { CppEditor } from '@/components/snippets/editors/CppEditor'
import { PythonEditor } from '@/components/snippets/editors/PythonEditor'

const TYPE_META = {
  text: { label: 'Text', icon: FileText, badgeClass: 'border-neutral-200 bg-neutral-100 text-neutral-700' },
  latex: { label: 'LaTeX', icon: Sigma, badgeClass: 'border-neutral-300 bg-neutral-100 text-neutral-900' },
  cpp: { label: 'C++', icon: Code2, badgeClass: 'border-neutral-800 bg-neutral-900 text-white' },
  python: { label: 'Python', icon: Code2, badgeClass: 'border-neutral-300 bg-white text-neutral-800' },
}

export function SnippetCard({
  snippet,
  selected,
  onSelect,
  onChange,
  onDeleteRequest,
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: snippet.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const meta = TYPE_META[snippet.type] || TYPE_META.text
  const TypeIcon = meta.icon

  return (
    <section
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      aria-label={`Snippet ${snippet.title || 'Untitled'}`}
      className={cn(
        'rounded-lg border bg-white transition-colors',
        selected ? 'border-neutral-400' : 'border-neutral-200',
        isDragging && 'z-20 opacity-90 shadow-md',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-neutral-50/70 px-3 py-2 rounded-t-lg">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            type="button"
            aria-label={`Reorder snippet ${snippet.title || 'Untitled'}`}
            title="Drag to reorder snippet"
            className="flex h-7 w-5 shrink-0 cursor-grab items-center justify-center rounded text-neutral-400 hover:text-neutral-700 active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" />
          </button>

          <Badge className={cn('shrink-0 gap-1', meta.badgeClass)}>
            <TypeIcon className="h-3 w-3" />
            <span>{meta.label}</span>
          </Badge>

          <Input
            aria-label="Snippet title"
            value={snippet.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder="Snippet title..."
            className="h-8 min-w-[140px] max-w-xs bg-white text-sm font-medium"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <Select
            value={snippet.type}
            onValueChange={(nextType) => onChange({ type: nextType })}
          >
            <SelectTrigger className="h-8 w-[110px] text-xs" aria-label="Snippet type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="text">Text</SelectItem>
              <SelectItem value="latex">LaTeX</SelectItem>
              <SelectItem value="cpp">C++</SelectItem>
              <SelectItem value="python">Python</SelectItem>
            </SelectContent>
          </Select>

          <SnippetUploader
            label="Import File"
            variant="ghost"
            size="sm"
            onImported={({ title, type, content }) =>
              onChange({
                title: snippet.title.trim() ? snippet.title : title,
                type,
                content,
              })
            }
          />

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Delete snippet ${snippet.title || 'Untitled'}`}
            onClick={(e) => {
              e.stopPropagation()
              onDeleteRequest(snippet)
            }}
            className="h-8 w-8 text-neutral-500 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="p-3">
        {snippet.type === 'text' && (
          <TextEditor
            value={snippet.content}
            onChange={(content) => onChange({ content })}
          />
        )}
        {snippet.type === 'latex' && (
          <LatexEditor
            value={snippet.content}
            onChange={(content) => onChange({ content })}
          />
        )}
        {snippet.type === 'cpp' && (
          <CppEditor
            value={snippet.content}
            onChange={(content) => onChange({ content })}
          />
        )}
        {snippet.type === 'python' && (
          <PythonEditor
            value={snippet.content}
            onChange={(content) => onChange({ content })}
          />
        )}
      </div>
    </section>
  )
}
