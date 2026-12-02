import { useEffect, useRef } from 'react'
import { EditorState } from '@codemirror/state'
import { EditorView, keymap, placeholder as cmPlaceholder } from '@codemirror/view'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import {
  HighlightStyle,
  bracketMatching,
  indentUnit,
  syntaxHighlighting,
} from '@codemirror/language'
import { tags } from '@lezer/highlight'

const neutralLightHighlightStyle = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.operatorKeyword], color: '#1d4ed8', fontWeight: '600' },
  { tag: [tags.typeName, tags.className, tags.namespace], color: '#0f766e' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: '#6d28d9' },
  { tag: [tags.string, tags.special(tags.string)], color: '#15803d' },
  { tag: [tags.number, tags.bool, tags.atom], color: '#b45309' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: '#6b7280', fontStyle: 'italic' },
  { tag: [tags.macroName, tags.meta], color: '#9333ea' },
  { tag: [tags.operator, tags.punctuation], color: '#374151' },
])

const lightEditorTheme = EditorView.theme({
  '&': {
    backgroundColor: '#fafafa',
    color: '#18181b',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
    minHeight: '220px',
    maxHeight: '520px',
  },
  '.cm-scroller': {
    minHeight: '220px',
    maxHeight: '520px',
    overflow: 'auto',
    fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    fontSize: '13px',
    lineHeight: '1.55',
  },
  '.cm-content': {
    padding: '10px 12px',
    minHeight: '220px',
  },
  '&.cm-focused': {
    outline: 'none',
    borderColor: '#a1a1aa',
  },
})

export function CodeMirrorEditor({ value, onChange, languageExtension, placeholderText, ariaLabel }) {
  const containerRef = useRef(null)
  const viewRef = useRef(null)
  const onChangeRef = useRef(onChange)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    if (!containerRef.current) return

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        onChangeRef.current(update.state.doc.toString())
      }
    })

    const state = EditorState.create({
      doc: value ?? '',
      extensions: [
        history(),
        bracketMatching(),
        EditorState.tabSize.of(4),
        indentUnit.of('    '),
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        syntaxHighlighting(neutralLightHighlightStyle),
        lightEditorTheme,
        languageExtension,
        cmPlaceholder(placeholderText || ''),
        EditorView.contentAttributes.of({ 'aria-label': ariaLabel || 'Code editor' }),
        updateListener,
      ],
    })

    const view = new EditorView({
      state,
      parent: containerRef.current,
    })
    viewRef.current = view

    return () => {
      view.destroy()
      viewRef.current = null
    }
    // Recreate only when languageExtension changes; doc updates are synced below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [languageExtension])

  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    const currentDoc = view.state.doc.toString()
    const nextDoc = value ?? ''
    if (currentDoc !== nextDoc) {
      view.dispatch({
        changes: { from: 0, to: currentDoc.length, insert: nextDoc },
      })
    }
  }, [value])

  return <div ref={containerRef} className="w-full" />
}
