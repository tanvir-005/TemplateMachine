import { useRef, useState } from 'react'
import { AlertCircle, Upload } from 'lucide-react'
import { SUPPORTED_ACCEPT_ATTR, readSnippetFile } from '@/lib/snippetFileUpload'
import { Button } from '@/components/ui/button'

export function SnippetUploader({ onImported, label = 'Upload File', variant = 'outline', size = 'sm' }) {
  const inputRef = useRef(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setError('')
    setLoading(true)
    try {
      const result = await readSnippetFile(file)
      onImported(result)
    } catch (err) {
      setError(err?.message || 'Failed to read file.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <input
        ref={inputRef}
        type="file"
        accept={SUPPORTED_ACCEPT_ATTR}
        onChange={handleFileChange}
        className="hidden"
        aria-label="Upload snippet file"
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
          className="flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] text-red-700"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  )
}
