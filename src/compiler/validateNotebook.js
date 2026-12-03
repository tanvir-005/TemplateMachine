import { isValidSnippetType } from '@/features/blocks/blocksSlice'
import { renderLatexContent } from '@/compiler/renderLatex'

export function validateNotebookForExport({ notebook, blocks }) {
  const errors = []
  const warnings = []

  if (!notebook?.title || !notebook.title.trim()) {
    errors.push({
      code: 'MISSING_TITLE',
      message: 'Notebook title is required before exporting to PDF.',
    })
  }

  if (!Array.isArray(blocks) || blocks.length === 0) {
    errors.push({
      code: 'NO_BLOCKS',
      message: 'Add at least one topic before exporting.',
    })
    return { valid: false, errors, warnings }
  }

  for (const block of blocks) {
    const blockLabel = block.title?.trim() || 'Untitled Topic'
    const snippets = Array.isArray(block.snippets) ? block.snippets : []

    if (snippets.length === 0) {
      errors.push({
        code: 'EMPTY_BLOCK',
        blockId: block.id,
        message: `Topic "${blockLabel}" has no snippets. Add at least one snippet or remove the topic.`,
      })
      continue
    }

    let hasUsableSnippet = false

    for (const snippet of snippets) {
      const snippetLabel = snippet.title?.trim() || 'Untitled Snippet'

      if (!isValidSnippetType(snippet.type)) {
        errors.push({
          code: 'UNSUPPORTED_SNIPPET_TYPE',
          blockId: block.id,
          snippetId: snippet.id,
          message: `Snippet "${snippetLabel}" in topic "${blockLabel}" has unsupported type "${snippet.type}".`,
        })
        continue
      }

      if (!snippet.content || !snippet.content.trim()) {
        warnings.push({
          code: 'EMPTY_SNIPPET',
          blockId: block.id,
          snippetId: snippet.id,
          message: `Snippet "${snippetLabel}" in topic "${blockLabel}" is empty.`,
        })
        continue
      }

      hasUsableSnippet = true

      if (snippet.type === 'latex') {
        const { errors: latexErrors } = renderLatexContent(snippet.content)
        for (const err of latexErrors) {
          warnings.push({
            code: 'INVALID_LATEX',
            blockId: block.id,
            snippetId: snippet.id,
            message: `LaTeX warning in "${blockLabel}" → "${snippetLabel}": ${err.message}`,
          })
        }
      }
    }

    if (!hasUsableSnippet) {
      errors.push({
        code: 'EMPTY_BLOCK_CONTENT',
        blockId: block.id,
        message: `Topic "${blockLabel}" contains no non-empty snippets.`,
      })
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  }
}
