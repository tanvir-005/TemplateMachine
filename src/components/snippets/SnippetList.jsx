import { useState } from 'react'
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
import { Code2, FileText, Plus, Sigma } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import {
  addSnippet,
  deleteSnippet,
  reorderSnippets,
  selectSnippet,
  updateSnippet,
} from '@/features/blocks/blocksSlice'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { SnippetCard } from '@/components/snippets/SnippetCard'
import { SnippetUploader } from '@/components/snippets/SnippetUploader'

const DEFAULT_TITLES = {
  text: 'Notes',
  latex: 'Mathematical Formula',
  cpp: 'C++ Implementation',
  python: 'Python Implementation',
}

export function SnippetList({ block }) {
  const dispatch = useAppDispatch()
  const selectedSnippetId = useAppSelector((state) => state.blocks.selectedSnippetId)
  const [snippetToDelete, setSnippetToDelete] = useState(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const handleDragEnd = (event) => {
    const { active, over } = event
    if (over && active.id !== over.id) {
      dispatch(
        reorderSnippets({
          blockId: block.id,
          activeId: active.id,
          overId: over.id,
        }),
      )
    }
  }

  const handleAddSnippet = (type) => {
    dispatch(
      addSnippet({
        blockId: block.id,
        title: DEFAULT_TITLES[type] || 'Snippet',
        type,
        content: '',
      }),
    )
  }

  const handleUploadNewSnippet = ({ title, type, content }) => {
    dispatch(
      addSnippet({
        blockId: block.id,
        title,
        type,
        content,
      }),
    )
  }

  const isLastSnippet = block.snippets.length <= 1

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" size="sm" variant="outline" onClick={() => handleAddSnippet('cpp')}>
            <Plus className="h-3.5 w-3.5" />
            <Code2 className="h-3.5 w-3.5" />
            <span>C++</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => handleAddSnippet('python')}
          >
            <Plus className="h-3.5 w-3.5" />
            <Code2 className="h-3.5 w-3.5" />
            <span>Python</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => handleAddSnippet('latex')}
          >
            <Plus className="h-3.5 w-3.5" />
            <Sigma className="h-3.5 w-3.5" />
            <span>LaTeX</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => handleAddSnippet('text')}
          >
            <Plus className="h-3.5 w-3.5" />
            <FileText className="h-3.5 w-3.5" />
            <span>Text</span>
          </Button>
        </div>

        <SnippetUploader label="Upload Snippet File" onImported={handleUploadNewSnippet} />
      </div>

      {block.snippets.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="This block has no snippets"
          description="Every block needs at least one snippet to appear in the generated PDF. Add a snippet or upload a .cpp, .py, .tex, or .txt file."
          actionLabel="Add C++ Snippet"
          onAction={() => handleAddSnippet('cpp')}
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={block.snippets.map((s) => s.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-4">
              {block.snippets.map((snippet) => (
                <SnippetCard
                  key={snippet.id}
                  snippet={snippet}
                  selected={snippet.id === selectedSnippetId}
                  onSelect={() => dispatch(selectSnippet(snippet.id))}
                  onChange={(patch) =>
                    dispatch(
                      updateSnippet({
                        blockId: block.id,
                        snippetId: snippet.id,
                        ...patch,
                      }),
                    )
                  }
                  onDeleteRequest={(snip) => setSnippetToDelete(snip)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <ConfirmDialog
        open={Boolean(snippetToDelete)}
        onOpenChange={(open) => {
          if (!open) setSnippetToDelete(null)
        }}
        title={`Delete snippet "${snippetToDelete?.title || 'Untitled'}"?`}
        description={
          isLastSnippet
            ? 'Warning: This is the last snippet in this block. Deleting it will leave the block empty, which will be flagged during PDF export.'
            : 'This snippet and its content will be removed from the block.'
        }
        confirmLabel="Delete Snippet"
        onConfirm={() => {
          if (snippetToDelete) {
            dispatch(
              deleteSnippet({
                blockId: block.id,
                snippetId: snippetToDelete.id,
              }),
            )
            setSnippetToDelete(null)
          }
        }}
      />
    </div>
  )
}
