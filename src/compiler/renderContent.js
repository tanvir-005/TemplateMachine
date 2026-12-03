import { escapeHtml, renderLatexContent } from '@/compiler/renderLatex'
import { renderCodeToHtml } from '@/compiler/renderCode'

export function renderTextToHtml(text) {
  const normalized = String(text ?? '').replace(/\r\n|\r/g, '\n')
  if (!normalized.trim()) return ''
  // Preserve line breaks and leading spaces faithfully without collapsing whitespace
  return `<div class="tm-text-block">${escapeHtml(normalized)}</div>`
}

export function renderSnippetToHtml(snippet) {
  const warnings = []
  const content = String(snippet?.content ?? '')
  if (!content.trim()) {
    return { html: '', isLong: false, warnings }
  }

  const lineCount = content.split(/\r\n|\r|\n/).length
  const isLong = lineCount > 22 || content.length > 1400

  switch (snippet.type) {
    case 'text':
      return { html: renderTextToHtml(content), isLong, warnings }
    case 'latex': {
      const result = renderLatexContent(content)
      return { html: result.html, isLong, warnings: result.errors }
    }
    case 'cpp':
      return { html: renderCodeToHtml(content, 'cpp'), isLong, warnings }
    case 'python':
      return { html: renderCodeToHtml(content, 'python'), isLong, warnings }
    default:
      throw new Error(`Unsupported snippet type: "${snippet.type}"`)
  }
}

export function renderContentHtml({ blocks, categories }) {
  const categoryMap = new Map()
  for (const cat of categories || []) {
    categoryMap.set(cat.id, cat.name)
  }

  const renderedBlocks = []
  const warnings = []

  for (const block of blocks || []) {
    const categoryName = block.categoryId ? categoryMap.get(block.categoryId) : null
    const blockTitle = block.title?.trim() || 'Untitled Block'

    const renderedSnippets = []
    for (const snippet of block.snippets || []) {
      if (!snippet.content || !snippet.content.trim()) {
        continue
      }
      const { html, isLong, warnings: snipWarnings } = renderSnippetToHtml(snippet)
      if (snipWarnings.length > 0) {
        for (const w of snipWarnings) {
          warnings.push({
            blockId: block.id,
            snippetId: snippet.id,
            message: w.message,
          })
        }
      }
      const snippetTitle = snippet.title?.trim()
      renderedSnippets.push(`
        <article class="tm-snippet ${isLong ? 'tm-snippet-long' : 'tm-snippet-compact'}">
          ${snippetTitle ? `<h4 class="tm-snippet-title">${escapeHtml(snippetTitle)}</h4>` : ''}
          <div class="tm-snippet-body">${html}</div>
        </article>
      `)
    }

    if (renderedSnippets.length === 0) {
      continue
    }

    // Keep the block header glued to the first snippet to avoid orphaned headings
    const firstSnippet = renderedSnippets[0]
    const restSnippets = renderedSnippets.slice(1).join('\n')

    renderedBlocks.push(`
      <section class="tm-block" id="block-${escapeHtml(block.id)}" data-block-id="${escapeHtml(block.id)}">
        <div class="tm-block-lead">
          <header class="tm-block-header">
            ${categoryName ? `<div class="tm-block-category">${escapeHtml(categoryName)}</div>` : ''}
            <h2 class="tm-block-title">${escapeHtml(blockTitle)}</h2>
          </header>
          ${firstSnippet}
        </div>
        ${restSnippets}
      </section>
    `)
  }

  return {
    html: `<main class="tm-main-content">${renderedBlocks.join('\n')}</main>`,
    warnings,
  }
}
