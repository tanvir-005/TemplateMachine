import { useRef, useState } from 'react'
import { AlertCircle, Upload } from 'lucide-react'
import { SUPPORTED_ACCEPT_ATTR, readSnippetFile } from '@/lib/snippetFileUpload'
import { Button } from '@/components/ui/button'

export function SnippetUploader({
  onImported,
  label = 'Upload File',
  variant = 'outline',
  size = 'sm',
  multiple = false,
}) {
  const inputRef = useRef(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (files.length === 0) return

    setError('')
    setLoading(true)
    try {
      if (!multiple) {
        const result = await readSnippetFile(files[0])
        onImported(result)
        return
      }

      const errors = []
      for (const file of files) {
        try {
          const result = await readSnippetFile(file)
          onImported(result)
        } catch (err) {
          errors.push(err?.message || `Failed to read "${file.name}".`)
        }
      }
      if (errors.length > 0) {
        setError(errors.join(' '))
      }
    } catch (err) {
      setError(err?.message || 'Failed to read file.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="inline-flex max-w-full flex-col items-end gap-1">
      <input
        ref={inputRef}
        type="file"
        accept={SUPPORTED_ACCEPT_ATTR}
        multiple={multiple}
        onChange={handleFileChange}
        className="hidden"
        aria-label={multiple ? 'Upload snippet files' : 'Upload snippet file'}
      />
      <Button
        type="button"
        variant={variant}
        size={size}
        disabled={loading}
        onClick={() => inputRef.current?.click()}
      >
        <Upload className="h-3.5 w-3.5" />
        <span>{loading ? 'Reading...' : label}</span>
      </Button>
      {error && (
        <div
          role="alert"
          className="flex max-w-full items-start gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] text-red-700"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="min-w-0 [overflow-wrap:anywhere]">{error}</span>
        </div>
      )}
    </div>
  )
}
