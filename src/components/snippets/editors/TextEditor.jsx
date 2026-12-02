import { Textarea } from '@/components/ui/textarea'

export function TextEditor({ value, onChange }) {
  return (
    <Textarea
      aria-label="Plain text snippet content"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Enter algorithm notes, complexity analysis, or edge cases..."
      className="min-h-[220px] resize-y font-sans text-sm leading-relaxed whitespace-pre-wrap"
      spellCheck={false}
    />
  )
}
