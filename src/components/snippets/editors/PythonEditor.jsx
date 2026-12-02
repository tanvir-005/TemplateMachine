import { useMemo } from 'react'
import { python } from '@codemirror/lang-python'
import { CodeMirrorEditor } from '@/components/snippets/editors/CodeMirrorEditor'

export function PythonEditor({ value, onChange }) {
  const ext = useMemo(() => python(), [])
  return (
    <CodeMirrorEditor
      value={value}
      onChange={onChange}
      languageExtension={ext}
      placeholderText="# Enter Python implementation..."
      ariaLabel="Python code editor"
    />
  )
}
