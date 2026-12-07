import pagedJsRaw from '../../node_modules/pagedjs/dist/paged.js?raw'
import katexCssRaw from 'katex/dist/katex.min.css?raw'
import { buildDocumentStyles } from '@/compiler/buildDocumentStyles'
import { generateCoverHtml } from '@/compiler/generateCover'
import { generateIndexHtml } from '@/compiler/generateIndex'
import { renderContentHtml } from '@/compiler/renderContent'
import { sanitizeDocumentSettings } from '@/features/document/documentSlice'

export function extractBlockPageMap(rootElement) {
  const pageMap = {}
  if (!rootElement) return pageMap

  const pages = rootElement.querySelectorAll('.pagedjs_page')
  for (const page of pages) {
    const rawNum = page.getAttribute('data-page-number')
    const pageNum = Number.parseInt(rawNum || '', 10)
    if (!Number.isFinite(pageNum) || pageNum <= 0) continue

    const blockEls = page.querySelectorAll('[data-block-id]')
    for (const el of blockEls) {
      const blockId = el.getAttribute('data-block-id')
      if (blockId && !(blockId in pageMap)) {
        pageMap[blockId] = pageNum
      }
    }
  }
  return pageMap
}

export function mapsEqual(a, b) {
  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false
  for (const key of keysA) {
    if (a[key] !== b[key]) return false
  }
  return true
}

function getKatexCssForIframe() {
  // Prefer resolved KaTeX rules from the parent document stylesheets so Vite's font URLs match dev/prod
  const extracted = []
  try {
    for (const sheet of Array.from(document.styleSheets || [])) {
      let rules
      try {
        rules = sheet.cssRules
      } catch {
        continue
      }
      if (!rules) continue
      for (const rule of Array.from(rules)) {
        const text = rule.cssText || ''
        if (text.includes('KaTeX') || text.includes('.katex')) {
          extracted.push(text)
        }
      }
    }
  } catch {
    // Fallback below
  }
  if (extracted.length > 0) {
    return extracted.join('\n')
  }
  return katexCssRaw
}

function writeIframeShell(iframe, title, katexCss) {
  const doc = iframe.contentDocument
  if (!doc) {
    throw new Error('Preview iframe is not accessible.')
  }

  const baseHref = typeof window !== 'undefined' ? window.location.href : ''

  doc.open()
  doc.write(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    ${baseHref ? `<base href="${baseHref}" />` : ''}
    <title>${title}</title>
    <style data-pagedjs-ignore="true">
      ${katexCss}
    </style>
  </head>
  <body>
    <div id="tm-render-target"></div>
  </body>
</html>`)
  doc.close()

  // Inject Paged.js UMD bundle into the isolated iframe window
  const script = doc.createElement('script')
  script.type = 'text/javascript'
  script.textContent = pagedJsRaw
  doc.head.appendChild(script)

  if (!iframe.contentWindow?.Paged?.Previewer) {
    throw new Error('Failed to initialize Paged.js inside the preview document.')
  }
}

async function runSinglePagedPass({ iframe, htmlContent, cssContent, title, katexCss }) {
  writeIframeShell(iframe, title, katexCss)

  const win = iframe.contentWindow
  const doc = iframe.contentDocument
  const target = doc.getElementById('tm-render-target')
  const previewer = new win.Paged.Previewer()

  const styleKey =
    typeof window !== 'undefined' && window.location?.href?.startsWith('http')
      ? window.location.href
      : 'http://localhost/document.css'

  const stylesheetObj = {
    [styleKey]: cssContent,
  }

  const flow = await previewer.preview(htmlContent, [stylesheetObj], target)
  const pageMap = extractBlockPageMap(target)
  const pageCount = target.querySelectorAll('.pagedjs_page').length || flow?.total || 0

  return { pageCount, pageMap }
}

export function buildDocumentHtml({ notebook, categories, blocks, documentSettings, pageMap = {} }) {
  const settings = sanitizeDocumentSettings(documentSettings)
  const coverHtml = settings.includeCover ? generateCoverHtml(notebook) : ''
  const tocHtml = settings.includeTOC
    ? generateIndexHtml({ blocks, categories, pageMap })
    : ''
  const { html: contentHtml, warnings } = renderContentHtml({ blocks, categories })

  return {
    html: `${coverHtml}\n${tocHtml}\n${contentHtml}`,
    warnings,
  }
}

/**
 * Performs real Paged.js pagination inside an isolated iframe.
 * Uses iterative multi-pass rendering when TOC is enabled so TOC page numbers
 * reflect actual rendered starting pages even when the TOC spans multiple pages.
 */
export async function runPaginatedRender({
  iframe,
  notebook,
  categories,
  blocks,
  documentSettings,
}) {
  if (!iframe) {
    throw new Error('Preview iframe reference is missing.')
  }

  const settings = sanitizeDocumentSettings(documentSettings)
  const cssContent = buildDocumentStyles(settings, notebook?.teamName)
  const katexCss = getKatexCssForIframe()
  const docTitle = notebook?.title?.trim() || 'CP-Reference-Notebook'

  let pageMap = {}
  let pageCount = 0
  let warnings = []

  const maxPasses = settings.includeTOC ? 5 : 1

  for (let pass = 1; pass <= maxPasses; pass += 1) {
    const built = buildDocumentHtml({
      notebook,
      categories,
      blocks,
      documentSettings: settings,
      pageMap,
    })
    warnings = built.warnings

    const result = await runSinglePagedPass({
      iframe,
      htmlContent: built.html,
      cssContent,
      title: docTitle,
      katexCss,
    })

    pageCount = result.pageCount
    if (!settings.includeTOC) {
      pageMap = result.pageMap
      break
    }

    if (pass > 1 && mapsEqual(pageMap, result.pageMap)) {
      pageMap = result.pageMap
      break
    }

    pageMap = result.pageMap
  }

  return {
    pageCount,
    pageMap,
    warnings,
  }
}
