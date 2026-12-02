import { cppLanguage } from '@codemirror/lang-cpp'
import { pythonLanguage } from '@codemirror/lang-python'
import { highlightTree, tagHighlighter, tags } from '@lezer/highlight'
import { escapeHtml } from '@/compiler/renderLatex'

const printHighlighter = tagHighlighter([
  { tag: [tags.keyword, tags.controlKeyword, tags.operatorKeyword], class: 'tok-keyword' },
  { tag: [tags.typeName, tags.className, tags.namespace], class: 'tok-type' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], class: 'tok-fn' },
  { tag: [tags.string, tags.special(tags.string)], class: 'tok-string' },
  { tag: [tags.number, tags.bool, tags.atom], class: 'tok-number' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], class: 'tok-comment' },
  { tag: [tags.macroName, tags.meta], class: 'tok-macro' },
  { tag: [tags.operator, tags.punctuation], class: 'tok-punct' },
])

export function renderCodeToHtml(source, language) {
  const code = String(source ?? '')
  const parser =
    language === 'python'
      ? pythonLanguage.parser
      : language === 'cpp'
        ? cppLanguage.parser
        : null

  if (!parser) {
    return `<pre class="tm-code-block"><code>${escapeHtml(code)}</code></pre>`
  }

  const tree = parser.parse(code)
  let pos = 0
  const chunks = []

  highlightTree(tree, printHighlighter, (from, to, classes) => {
    if (from > pos) {
      chunks.push(escapeHtml(code.slice(pos, from)))
    }
    const tokenText = escapeHtml(code.slice(from, to))
    if (classes) {
      chunks.push(`<span class="${escapeHtml(classes)}">${tokenText}</span>`)
    } else {
      chunks.push(tokenText)
    }
    pos = to
  })

  if (pos < code.length) {
    chunks.push(escapeHtml(code.slice(pos)))
  }

  return `<pre class="tm-code-block"><code class="tm-code tm-code-${escapeHtml(language)}">${chunks.join('')}</code></pre>`
}
