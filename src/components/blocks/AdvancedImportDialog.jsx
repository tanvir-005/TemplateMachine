import { useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, FolderInput, Loader2 } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { addBlock, addSnippet } from '@/features/blocks/blocksSlice'
import { addCategory, normalizeCategoryName } from '@/features/categories/categoriesSlice'
import { parseFolderImportFiles, uniqueSnippetTitle } from '@/lib/folderImport'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

function normalizedName(name) {
  return normalizeCategoryName(name).toLowerCase()
}

export function AdvancedImportDialog() {
  const dispatch = useAppDispatch()
  const categories = useAppSelector((state) => state.categories.items)
  const blocks = useAppSelector((state) => state.blocks.items)
  const inputRef = useRef(null)

  const [open, setOpen] = useState(false)
  const [isReading, setIsReading] = useState(false)
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleOpen = () => {
    setOpen(true)
    setPreview(null)
    setError('')
    setSuccess('')
  }

  const handleFolderChange = async (event) => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (files.length === 0) return

    setPreview(null)
    setError('')
    setSuccess('')
    setIsReading(true)
    try {
      setPreview(await parseFolderImportFiles(files))
    } catch (readError) {
      setError(readError?.message || 'Unable to read the selected folder.')
    } finally {
      setIsReading(false)
    }
  }

  const handleImport = () => {
    if (!preview || preview.snippetCount === 0) return

    const knownCategories = new Map(
      categories.map((category) => [normalizedName(category.name), category]),
    )
    const knownBlocks = [...blocks]

    for (const categoryPlan of preview.categories) {
      const categoryKey = normalizedName(categoryPlan.name)
      let category = knownCategories.get(categoryKey)
      if (!category) {
        const action = dispatch(addCategory(categoryPlan.name))
        category = { id: action.payload.id, name: categoryPlan.name }
        knownCategories.set(categoryKey, category)
      }

      for (const blockPlan of categoryPlan.blocks) {
        let block = knownBlocks.find(
          (existing) =>
            existing.categoryId === category.id &&
            normalizedName(existing.title) === normalizedName(blockPlan.name),
        )
        const usedTitles = new Set(
          (block?.snippets || [])
            .map((snippet) => normalizedName(snippet.title))
            .filter(Boolean),
        )
        const importedSnippets = blockPlan.snippets.map((snippet) => ({
          ...snippet,
          title: uniqueSnippetTitle(snippet.title, usedTitles),
        }))

        if (block) {
          for (const snippet of importedSnippets) {
            dispatch(addSnippet({ blockId: block.id, ...snippet }))
          }
        } else {
          const action = dispatch(
            addBlock({
              title: blockPlan.name,
              categoryId: category.id,
              initialSnippets: importedSnippets,
            }),
          )
          block = {
            id: action.payload.id,
            title: blockPlan.name,
            categoryId: category.id,
            snippets: importedSnippets,
          }
          knownBlocks.push(block)
        }
      }
    }

    setSuccess(
      `Added ${preview.snippetCount} ${preview.snippetCount === 1 ? 'snippet' : 'snippets'} across ${preview.categoryCount} ${preview.categoryCount === 1 ? 'category' : 'categories'} and ${preview.blockCount} ${preview.blockCount === 1 ? 'topic' : 'topics'}.`,
    )
    setOpen(false)
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        webkitdirectory=""
        multiple
        onChange={handleFolderChange}
        className="hidden"
        aria-label="Select folder to import"
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="w-full justify-start"
        onClick={handleOpen}
      >
        <FolderInput className="h-3.5 w-3.5" />
        Advanced Import
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex w-[calc(100%-1rem)] max-w-2xl max-h-[calc(100dvh-1rem)] flex-col overflow-hidden p-4 sm:w-[calc(100%-2rem)] sm:max-h-[calc(100dvh-2rem)] sm:p-6">
          <DialogHeader className="shrink-0 pr-6">
            <DialogTitle>Advanced Folder Import</DialogTitle>
            <DialogDescription>
              Review a folder before adding its supported files as snippets in your notebook.
            </DialogDescription>
          </DialogHeader>

          <div className="min-w-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden pr-1">
            <section className="min-w-0 space-y-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-700">
              <div className="min-w-0">
                <h3 className="font-semibold text-neutral-900">Folder structure</h3>
                <p className="mt-1">
                  Choose one folder with category folders, topic folders inside them, and supported
                  files inside each topic. For example for the structure below, select 'Template' folder:
                </p>
                <pre className="mt-2 max-w-full overflow-x-auto rounded-md border border-neutral-200 bg-white p-2 font-mono text-[11px] leading-relaxed">
{`My Template/
  Graph Theory/
    Traversal/
      bfs.cpp
      dfs.py
    Shortest Paths/
      dijkstra.cpp
  Number Theory/
    GCD LCM/
      built-in functions.cpp
    Sieve/
      sieve of eratosthenes.cpp
      modified sieve.py`}
                </pre>
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-neutral-900">Supported files</h3>
                <p className="mt-1">
                  C++: .cpp, .cc, .cxx, .c, .h, .hpp · Python: .py · Text: .txt · LaTeX: .tex
                </p>
              </div>
              <p>
                Empty or unreadable files, unsupported formats, and files over 2 MB are listed in
                the preview and skipped. Matching categories and topics are reused; duplicate
                snippet names receive a suffix. Nothing is added until you confirm with Import
                Files.
              </p>
            </section>

            <Button
              type="button"
              variant="outline"
              onClick={() => inputRef.current?.click()}
              disabled={isReading}
              className="w-full sm:w-auto"
            >
              <FolderInput className="h-4 w-4" />
              Choose Folder
            </Button>

            {isReading && (
              <div role="status" className="flex items-center gap-2 text-sm text-neutral-600">
                <Loader2 className="h-4 w-4 animate-spin" />
                Reading and checking files...
              </div>
            )}

            {error && (
              <div role="alert" className="flex min-w-0 items-start gap-2 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="min-w-0 [overflow-wrap:anywhere]">{error}</span>
              </div>
            )}

            {preview && (
              <>
                <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-3">
                  {[
                    ['Categories', preview.categoryCount],
                    ['Topics', preview.blockCount],
                    ['Snippets (files)', preview.snippetCount],
                  ].map(([label, count]) => (
                    <div
                      key={label}
                      className="min-w-0 rounded-lg border border-neutral-200 bg-white p-3 text-center"
                    >
                      <div className="text-xl font-semibold text-neutral-900">{count}</div>
                      <div className="text-xs text-neutral-500">{label}</div>
                    </div>
                  ))}
                </div>

                {preview.issues.length > 0 && (
                  <section aria-label="Unsupported or unreadable files" className="min-w-0">
                    <h3 className="mb-2 text-sm font-medium text-neutral-900">
                      Unsupported or unreadable files ({preview.issues.length})
                    </h3>
                    <ul className="max-h-36 space-y-1 overflow-y-auto overflow-x-hidden rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      {preview.issues.map((issue, index) => (
                        <li key={`${issue.path}-${index}`} className="[overflow-wrap:anywhere]">
                          <span className="font-medium">{issue.path}:</span> {issue.message}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {preview.snippetCount === 0 && (
                  <p className="text-sm text-neutral-600">
                    No readable supported files were found. Nothing will be imported.
                  </p>
                )}
              </>
            )}
          </div>

          <DialogFooter className="shrink-0 flex-col-reverse sm:flex-row">
            <Button
              type="button"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="w-full sm:w-auto"
              onClick={handleImport}
              disabled={isReading || !preview || preview.snippetCount === 0}
            >
              Import Files
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {success && (
        <div
          role="status"
          className="flex items-center gap-2 px-3 py-2 text-xs text-green-700"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {success}
        </div>
      )}
    </>
  )
}
