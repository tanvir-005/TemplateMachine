import { ArrowLeft, FileDown, Loader2, RefreshCw, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { sanitizePdfFilename } from '@/lib/utils'

export function PDFToolbar({
  notebookTitle,
  pageCount,
  isRendering,
  canExport,
  onBackToEditor,
  onRefresh,
  onDownloadPdf,
  onToggleSettingsMobile,
}) {
  const filename = sanitizePdfFilename(notebookTitle)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-white px-4 py-2.5">
      <div className="flex items-center gap-2.5">
        <Button type="button" variant="outline" size="sm" onClick={onBackToEditor}>
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Editor</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="lg:hidden"
          onClick={onToggleSettingsMobile}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Settings</span>
        </Button>

        <div className="hidden sm:flex items-center gap-2 text-xs text-neutral-500">
          {isRendering ? (
            <span className="inline-flex items-center gap-1.5 text-neutral-700">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Paginating document...
            </span>
          ) : pageCount > 0 ? (
            <span>
              <strong className="font-medium text-neutral-900">{pageCount}</strong>{' '}
              {pageCount === 1 ? 'page' : 'pages'} &middot;{' '}
              <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] text-neutral-700">
                {filename}
              </code>
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isRendering}
          onClick={onRefresh}
          title="Re-paginate document"
        >
          <RefreshCw className={isRendering ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
          <span className="hidden sm:inline">Refresh</span>
        </Button>

        <Button
          type="button"
          size="sm"
          disabled={!canExport || isRendering}
          onClick={onDownloadPdf}
          title="Opens the print dialog; choose Save as PDF to create a PDF file"
        >
          <FileDown className="h-3.5 w-3.5" />
          <span>Save as PDF</span>
        </Button>
      </div>
    </div>
  )
}
