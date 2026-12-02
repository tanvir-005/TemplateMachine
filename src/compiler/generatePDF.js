import { sanitizePdfFilename } from '@/lib/utils'

/**
 * Triggers the browser's print-to-PDF workflow on the paginated document iframe.
 * Sets document titles temporarily so the suggested PDF filename matches the notebook title.
 */
export function exportNotebookToPdf({ iframe, notebookTitle }) {
  if (!iframe || !iframe.contentWindow || !iframe.contentDocument) {
    throw new Error('Paginated document preview is not ready yet.')
  }

  const pageCount = iframe.contentDocument.querySelectorAll('.pagedjs_page').length
  if (pageCount === 0) {
    throw new Error('No rendered pages found to export.')
  }

  const pdfFilename = sanitizePdfFilename(notebookTitle)
  const cleanTitle = pdfFilename.replace(/\.pdf$/i, '')

  const prevParentTitle = document.title
  const prevIframeTitle = iframe.contentDocument.title

  try {
    document.title = cleanTitle
    iframe.contentDocument.title = cleanTitle
    iframe.contentWindow.focus()
    iframe.contentWindow.print()
    return { filename: pdfFilename, pageCount }
  } finally {
    // Restore parent title shortly after print dialog opens
    setTimeout(() => {
      document.title = prevParentTitle
      if (iframe.contentDocument) {
        iframe.contentDocument.title = prevIframeTitle
      }
    }, 500)
  }
}
