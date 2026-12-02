import katex from 'katex'

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function renderKatexExpr(expr, displayMode, errors) {
  const trimmed = expr.trim()
  if (!trimmed) {
    return ''
  }
  try {
    return katex.renderToString(trimmed, {
      displayMode,
      throwOnError: true,
      trust: false,
      strict: false,
      output: 'html',
    })
  } catch (err) {
    errors.push({
      expression: trimmed,
      message: err?.message || 'Invalid LaTeX expression',
    })
    const fallback = katex.renderToString(trimmed, {
      displayMode,
      throwOnError: false,
      errorColor: '#b91c1c',
      trust: false,
      strict: false,
      output: 'html',
    })
    return fallback
  }
}

function formatPlainTextSegment(text) {
  return escapeHtml(text).replace(/\r\n|\r|\n/g, '<br />')
}

/**
 * Safely renders LaTeX content (inline/display math and plain text) into HTML using KaTeX.
 * Never interprets raw HTML from user input.
 */
export function renderLatexContent(input) {
  const source = String(input ?? '')
  const errors = []

  if (!source.trim()) {
    return { html: '', errors }
  }

  // Check for explicit math delimiters: $$...$$, \[...\], \(...\), $...$
  const delimiterPattern = /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|(?<!\\)\$(?:\\.|[^$\\])+\$)/g
  const matches = [...source.matchAll(delimiterPattern)]

  if (matches.length === 0) {
    // Detect unclosed delimiters
    if (/(?<!\\)\$\$|\\\[|\\\(/.test(source)) {
      errors.push({
        expression: source.trim(),
        message: 'Unclosed math delimiter detected (missing closing $$, \\], or \\)).',
      })
      return {
        html: `<div class="tm-latex-text">${formatPlainTextSegment(source)}</div>`,
        errors,
      }
    }

    // If the user entered a bare math expression (e.g. "\sum_{i=1}^n i" or "\begin{bmatrix}..."),
    // render it as display math directly.
    if (/\\[a-zA-Z]+/.test(source)) {
      const rendered = renderKatexExpr(source, true, errors)
      return {
        html: `<div class="tm-latex-display">${rendered}</div>`,
        errors,
      }
    }

    return {
      html: `<div class="tm-latex-text">${formatPlainTextSegment(source)}</div>`,
      errors,
    }
  }

  let cursor = 0
  const parts = []

  for (const match of matches) {
    const start = match.index
    const token = match[0]
    if (start > cursor) {
      const textSegment = source.slice(cursor, start)
      if (textSegment) {
        parts.push(`<span class="tm-latex-prose">${formatPlainTextSegment(textSegment)}</span>`)
      }
    }

    if (token.startsWith('$$') && token.endsWith('$$')) {
      const expr = token.slice(2, -2)
      parts.push(`<div class="tm-latex-display">${renderKatexExpr(expr, true, errors)}</div>`)
    } else if (token.startsWith('\\[') && token.endsWith('\\]')) {
      const expr = token.slice(2, -2)
      parts.push(`<div class="tm-latex-display">${renderKatexExpr(expr, true, errors)}</div>`)
    } else if (token.startsWith('\\(') && token.endsWith('\\)')) {
      const expr = token.slice(2, -2)
      parts.push(`<span class="tm-latex-inline">${renderKatexExpr(expr, false, errors)}</span>`)
    } else if (token.startsWith('$') && token.endsWith('$')) {
      const expr = token.slice(1, -1)
      parts.push(`<span class="tm-latex-inline">${renderKatexExpr(expr, false, errors)}</span>`)
    }

    cursor = start + token.length
  }

  if (cursor < source.length) {
    const tail = source.slice(cursor)
    if (/(?<!\\)\$\$|\\\[|\\\(/.test(tail)) {
      errors.push({
        expression: tail.trim(),
        message: 'Unclosed math delimiter detected in trailing text.',
      })
    }
    parts.push(`<span class="tm-latex-prose">${formatPlainTextSegment(tail)}</span>`)
  }

  return {
    html: `<div class="tm-latex-rendered">${parts.join('')}</div>`,
    errors,
  }
}
