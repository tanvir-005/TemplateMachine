import { useMemo } from 'react'
import { cpp } from '@codemirror/lang-cpp'
import { CodeMirrorEditor } from '@/components/snippets/editors/CodeMirrorEditor'

export function CppEditor({ value, onChange }) {
  const ext = useMemo(() => cpp(), [])
  return (
    <CodeMirrorEditor
      value={value}
      onChange={onChange}
      languageExtension={ext}
      placeholderText="// Enter C++ implementation..."
      ariaLabel="C++ code editor"
    />
  )
}
