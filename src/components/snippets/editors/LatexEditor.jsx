import { useMemo, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { renderLatexContent } from '@/compiler/renderLatex'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function LatexEditor({ value, onChange }) {
  const [mode, setMode] = useState('split')
  const { html, errors } = useMemo(() => renderLatexContent(value), [value])

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-neutral-500">
          Supports inline (<code className="rounded bg-neutral-100 px-1">$...$</code>) and display (
          <code className="rounded bg-neutral-100 px-1">\[...\]</code>,{' '}
          <code className="rounded bg-neutral-100 px-1">$$...$$</code>) KaTeX expressions.
        </span>
        <Tabs value={mode} onValueChange={setMode}>
          <TabsList>
            <TabsTrigger value="split">Split</TabsTrigger>
            <TabsTrigger value="edit">Source</TabsTrigger>
            <TabsTrigger value="preview">Preview</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div
        className={
          mode === 'split' ? 'grid grid-cols-1 gap-3 lg:grid-cols-2' : 'grid grid-cols-1'
        }
      >
        {(mode === 'split' || mode === 'edit') && (
          <Textarea
            aria-label="LaTeX snippet source"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={
              'Example:\nTime complexity is $O(n \\log n)$.\n\\[\n\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}\n\\]'
            }
            className="min-h-[220px] resize-y font-mono text-xs leading-relaxed"
            spellCheck={false}
          />
        )}

        {(mode === 'split' || mode === 'preview') && (
          <div className="min-h-[220px] overflow-x-auto rounded-lg border border-neutral-200 bg-neutral-50/70 p-4">
            {value.trim() ? (
              <div
                className="prose-sm text-sm text-neutral-900 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            ) : (
              <p className="text-xs text-neutral-400">Live KaTeX math preview will appear here.</p>
            )}
          </div>
        )}
      </div>

      {errors.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <div className="space-y-0.5">
            <div className="font-medium">LaTeX syntax warning</div>
            {errors.map((err, i) => (
              <div key={i} className="text-[11px] text-amber-800">
                {err.message}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
