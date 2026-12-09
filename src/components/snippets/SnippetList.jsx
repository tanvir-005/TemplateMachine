import { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { Code2, FileText, Plus, Sigma } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import {
  addSnippet,
  deleteSnippet,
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
  cpp: '',
  python: '',
}

export function SnippetList({ block }) {
  const dispatch = useAppDispatch()
  const selectedSnippetId = useAppSelector((state) => state.blocks.selectedSnippetId)
  const [snippetToDelete, setSnippetToDelete] = useState(null)
  const { setNodeRef, isOver } = useDroppable({
    id: `topic-editor-target:${block.id}`,
    data: { type: 'topic-target', blockId: block.id },
  })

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
    <div
      ref={setNodeRef}
      className={`space-y-4 rounded-lg transition-shadow ${isOver ? 'ring-2 ring-neutral-300' : ''}`}
    >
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

        <SnippetUploader label="Upload Snippet Files" multiple onImported={handleUploadNewSnippet} />
      </div>

      {block.snippets.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="This topic has no snippets"
          description="A topic appears in the PDF only when at least one snippet has content. Add a snippet or upload a .cpp, .py, .tex, or .txt file."
          actionLabel="Add C++ Snippet"
          onAction={() => handleAddSnippet('cpp')}
        />
      ) : (
        <div className="space-y-4">
          {block.snippets.map((snippet) => (
            <SnippetCard
              key={snippet.id}
              blockId={block.id}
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
      )}

      <ConfirmDialog
        open={Boolean(snippetToDelete)}
        onOpenChange={(open) => {
          if (!open) setSnippetToDelete(null)
        }}
        title={`Delete snippet "${snippetToDelete?.title || 'Untitled'}"?`}
        description={
          isLastSnippet
            ? 'Warning: This is the last snippet in this topic. Deleting it will leave the topic empty, which will be flagged during PDF export.'
            : 'This snippet and its content will be removed from the topic.'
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
