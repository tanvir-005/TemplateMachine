import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, AlertTriangle, CheckCircle2, FileWarning, Info } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { setActiveView } from '@/features/notebook/notebookSlice'
import { selectBlock } from '@/features/blocks/blocksSlice'
import { validateNotebookForExport } from '@/compiler/validateNotebook'
import { runPaginatedRender } from '@/compiler/paginate'
import { exportNotebookToPdf } from '@/compiler/generatePDF'
import { DocumentSettings } from '@/components/document/DocumentSettings'
import { PDFToolbar } from '@/components/document/PDFToolbar'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent } from '@/components/ui/sheet'

export function PDFPreview() {
  const dispatch = useAppDispatch()
  const notebook = useAppSelector((state) => state.notebook)
  const categories = useAppSelector((state) => state.categories.items)
  const blocks = useAppSelector((state) => state.blocks.items)
  const documentSettings = useAppSelector((state) => state.document)

  const iframeRef = useRef(null)
  const renderSeqRef = useRef(0)

  const [isRendering, setIsRendering] = useState(false)
  const [pageCount, setPageCount] = useState(0)
  const [renderError, setRenderError] = useState('')
  const [exportStatus, setExportStatus] = useState('')
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false)

  const validation = useMemo(
    () => validateNotebookForExport({ notebook, blocks }),
    [notebook, blocks],
  )

  const renderDocument = useCallback(async () => {
    if (!validation.valid || !iframeRef.current) {
      setPageCount(0)
      return
    }

    const seq = ++renderSeqRef.current
    setIsRendering(true)
    setRenderError('')
    setExportStatus('')

    try {
      const result = await runPaginatedRender({
        iframe: iframeRef.current,
        notebook,
        categories,
        blocks,
        documentSettings,
      })

      if (seq !== renderSeqRef.current) return
      setPageCount(result.pageCount)
    } catch (err) {
      if (seq !== renderSeqRef.current) return
      setRenderError(err?.message || 'Failed to paginate and render document.')
      setPageCount(0)
    } finally {
      if (seq === renderSeqRef.current) {
        setIsRendering(false)
      }
    }
  }, [validation.valid, notebook, categories, blocks, documentSettings])

  useEffect(() => {
    const timer = setTimeout(() => {
      renderDocument()
    }, 120)
    return () => clearTimeout(timer)
  }, [renderDocument])

  const handleDownloadPdf = () => {
    setExportStatus('')
    setRenderError('')
    try {
      const { filename, pageCount: pages } = exportNotebookToPdf({
        iframe: iframeRef.current,
        notebookTitle: notebook.title,
      })
      setExportStatus(
        `Print dialog opened for "${filename}" (${pages} ${pages === 1 ? 'page' : 'pages'}). Select "Save as PDF" in your browser print dialog.`,
      )
    } catch (err) {
      setRenderError(err?.message || 'Unable to launch PDF export.')
    }
  }

  const handleGoFixBlock = (blockId) => {
    if (blockId) {
      dispatch(selectBlock(blockId))
    }
    dispatch(setActiveView('editor'))
  }

  const canExport = validation.valid && !renderError && pageCount > 0

  return (
    <div className="flex flex-1 min-h-0 flex-col bg-neutral-100">
      <PDFToolbar
        notebookTitle={notebook.title}
        pageCount={pageCount}
        isRendering={isRendering}
        canExport={canExport}
        onBackToEditor={() => dispatch(setActiveView('editor'))}
        onRefresh={renderDocument}
        onDownloadPdf={handleDownloadPdf}
        onToggleSettingsMobile={() => setMobileSettingsOpen(true)}
      />

      <div className="flex flex-1 min-h-0">
        {/* Desktop Settings Sidebar */}
        <aside className="hidden lg:block lg:w-[272px] lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-neutral-200 lg:bg-white lg:p-4">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">
            Document Settings
          </h2>
          <DocumentSettings />

          <div className="mt-5 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-[11px] text-neutral-600 space-y-1">
            <div className="flex items-center gap-1.5 font-medium text-neutral-800">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>PDF Print Tip</span>
            </div>
            <p>
              When saving via browser Print, select &ldquo;Save as PDF&rdquo;, paper size{' '}
              <strong>A4</strong>, margins <strong>None/Default</strong>, and disable browser
              &ldquo;Headers and footers&rdquo;.
            </p>
          </div>
        </aside>

        {/* Preview Stage */}
        <div className="flex flex-1 min-w-0 flex-col overflow-hidden">
          {/* Validation Errors / Warnings / Export Feedback */}
          {(validation.errors.length > 0 ||
            validation.warnings.length > 0 ||
            renderError ||
            exportStatus) && (
            <div className="space-y-2 border-b border-neutral-200 bg-white px-4 py-3">
              {validation.errors.map((err, idx) => (
                <div
                  key={`err-${idx}`}
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                >
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                    <span>{err.message}</span>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      err.code === 'MISSING_TITLE'
                        ? dispatch(setActiveView('setup'))
                        : handleGoFixBlock(err.blockId)
                    }
                  >
                    {err.code === 'MISSING_TITLE' ? 'Edit Title' : 'Fix in Editor'}
                  </Button>
                </div>
              ))}

              {validation.warnings.length > 0 && (
                <details className="rounded-lg border border-amber-200 bg-amber-50 text-xs text-amber-900">
                  <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 font-medium [&::-webkit-details-marker]:hidden">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      {validation.warnings.length} warning
                      {validation.warnings.length === 1 ? '' : 's'}
                    </span>
                    <span className="ml-auto text-amber-800">Show details</span>
                  </summary>
                  <div className="max-h-40 space-y-2 overflow-y-auto border-t border-amber-200 p-2">
                    {validation.warnings.map((warn, idx) => (
                      <div
                        key={`warn-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-white/70 px-2 py-1.5"
                      >
                        <span>{warn.message}</span>
                        {warn.blockId && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleGoFixBlock(warn.blockId)}
                          >
                            Inspect Topic
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </details>
              )}

              {renderError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                  <span>{renderError}</span>
                </div>
              )}

              {exportStatus && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-800"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-neutral-700" />
                  <span>{exportStatus}</span>
                </div>
              )}
            </div>
          )}

          {!validation.valid ? (
            <div className="flex flex-1 items-center justify-center p-8">
              <div className="max-w-md rounded-lg border border-neutral-200 bg-white p-6 text-center space-y-3">
                <FileWarning className="mx-auto h-8 w-8 text-neutral-400" />
                <h3 className="text-sm font-semibold text-neutral-900">
                  Document cannot be previewed yet
                </h3>
                <p className="text-xs text-neutral-500">
                  Resolve the validation {validation.errors.length === 1 ? 'issue' : 'issues'} above
                  to generate the paginated PDF preview.
                </p>
                <div className="flex justify-center gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => dispatch(setActiveView('editor'))}
                  >
                    Return to Editor
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="relative flex-1 min-h-0">
              <iframe
                ref={iframeRef}
                title="Paginated PDF Preview"
                className="h-full w-full border-0 bg-neutral-200"
              />
            </div>
          )}
        </div>
      </div>

      <Sheet open={mobileSettingsOpen} onOpenChange={setMobileSettingsOpen}>
        <SheetContent side="right" title="Document Settings">
          <div className="p-4">
            <DocumentSettings />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
