import { describe, it, expect, vi } from 'vitest'
import { render } from '@testing-library/react'
import { buildDocumentHtml, mapsEqual } from '@/compiler/paginate'
import { buildDocumentStyles } from '@/compiler/buildDocumentStyles'
import { exportNotebookToPdf } from '@/compiler/generatePDF'
import { validateNotebookForExport } from '@/compiler/validateNotebook'
import { CppEditor } from '@/components/snippets/editors/CppEditor'
import { PythonEditor } from '@/components/snippets/editors/PythonEditor'

function createLargeSampleNotebook() {
  const categories = [
    { id: 'c1', name: 'Data Structures' },
    { id: 'c2', name: 'Graph Theory' },
    { id: 'c3', name: 'Mathematics' },
  ]

  const longCpp = Array.from(
    { length: 65 },
    (_, i) => `int step_${i}(int x) { return (x + ${i}) % 1000000007; }`,
  ).join('\n')

  const blocks = [
    {
      id: 'b1',
      title: 'Segment Tree',
      categoryId: 'c1',
      snippets: [
        { id: 's1', title: 'Overview', type: 'text', content: 'Range query in O(log n).' },
        { id: 's2', title: 'C++ Implementation', type: 'cpp', content: longCpp },
      ],
    },
    {
      id: 'b2',
      title: 'Fenwick Tree',
      categoryId: 'c1',
      snippets: [{ id: 's3', title: 'Python', type: 'python', content: 'def add(i, v):\n    pass' }],
    },
    {
      id: 'b3',
      title: 'Disjoint Set Union',
      categoryId: 'c1',
      snippets: [{ id: 's4', title: 'C++', type: 'cpp', content: 'int find(int x) { return x; }' }],
    },
    {
      id: 'b4',
      title: "Dijkstra's Algorithm",
      categoryId: 'c2',
      snippets: [
        { id: 's5', title: 'Complexity', type: 'latex', content: '$O((V + E) \\log V)$' },
        { id: 's6', title: 'C++', type: 'cpp', content: 'void dijkstra(int s) {}' },
      ],
    },
    {
      id: 'b5',
      title: 'Minimum Spanning Tree',
      categoryId: 'c2',
      snippets: [{ id: 's7', title: 'Kruskal', type: 'text', content: 'Sort edges by weight.' }],
    },
    {
      id: 'b6',
      title: 'Topological Sort',
      categoryId: 'c2',
      snippets: [{ id: 's8', title: 'Python', type: 'python', content: 'from collections import deque' }],
    },
    {
      id: 'b7',
      title: 'Modular Arithmetic',
      categoryId: 'c3',
      snippets: [
        {
          id: 's9',
          title: 'Fermat',
          type: 'latex',
          content: '\\[a^{p-1} \\equiv 1 \\pmod{p}\\]',
        },
      ],
    },
    {
      id: 'b8',
      title: 'Matrix Exponentiation',
      categoryId: 'c3',
      snippets: [
        {
          id: 's10',
          title: 'Matrix',
          type: 'latex',
          content: '\\[\\begin{bmatrix}1 & 1\\\\1 & 0\\end{bmatrix}^n\\]',
        },
      ],
    },
  ]

  const notebook = {
    id: 'nb-1',
    title: 'ICPC Team Reference',
    teamName: 'IUBAT PI',
    university: 'Intenational University of...',
    contestName: 'Regional Finals',
    members: [
      { id: 'm1', name: 'Alice' },
      { id: 'm2', name: 'Bob' },
    ],
    coach: 'Dr. Ada',
    createdAt: '2026-12-02',
  }

  return { notebook, categories, blocks }
}

describe('Workflow D: full document compilation, settings, and PDF export', () => {
  it('validates and builds full multi-category notebook HTML with cover, TOC, KaTeX, and code', () => {
    const { notebook, categories, blocks } = createLargeSampleNotebook()
    const validation = validateNotebookForExport({ notebook, blocks })
    expect(validation.valid).toBe(true)
    expect(validation.errors).toHaveLength(0)

    const pageMap = {
      b1: 4,
      b2: 5,
      b3: 5,
      b4: 6,
      b5: 7,
      b6: 8,
      b7: 9,
      b8: 10,
    }

    const { html, warnings } = buildDocumentHtml({
      notebook,
      categories,
      blocks,
      documentSettings: {
        pageSize: 'A4',
        orientation: 'portrait',
        columns: 2,
        margin: 'standard',
        fontSize: 'medium',
        includeCover: true,
        includeTOC: true,
        pageNumbers: true,
      },
      pageMap,
    })

    expect(warnings).toHaveLength(0)
    expect(html).toContain('tm-cover')
    expect(html).toContain('tm-toc')
    expect(html).toContain('ICPC Team Reference')
    expect(html).toContain('Data Structures')
    expect(html).toContain('Graph Theory')
    expect(html).toContain('Mathematics')
    expect(html).toContain('tm-snippet-long')
    expect(html).toContain('katex')
    expect(html).toContain('tok-keyword')
    expect(html).not.toContain('line-number')

    // Exclude cover & TOC check
    const noCoverNoToc = buildDocumentHtml({
      notebook,
      categories,
      blocks,
      documentSettings: { includeCover: false, includeTOC: false },
      pageMap,
    })
    expect(noCoverNoToc.html).not.toContain('tm-cover')
    expect(noCoverNoToc.html).not.toContain('tm-toc')
  })

  it('applies portrait/landscape and 1/2/3 column CSS accurately', () => {
    for (const orientation of ['portrait', 'landscape']) {
      for (const columns of [1, 2, 3]) {
        const css = buildDocumentStyles({ orientation, columns }, 'Sample')
        expect(css).toContain(`size: A4 ${orientation};`)
        expect(css).toContain(`column-count: ${columns};`)
        expect(css).toContain(`.tm-toc-groups {\n      column-count: ${columns};`)
      }
    }
  })

  it('uses the team name in the page footer and safely escapes CSS string characters', () => {
    const css = buildDocumentStyles({ pageNumbers: true }, 'Runtime "Terror" </style>')

    expect(css).toContain('Runtime \\22 Terror\\22')
    expect(css).toContain('\\3c /style\\3e ')
    expect(css).not.toContain('Reference Notebook')
  })

  it('detects TOC page map convergence cleanly', () => {
    expect(mapsEqual({ b1: 3, b2: 4 }, { b1: 3, b2: 4 })).toBe(true)
    expect(mapsEqual({ b1: 3, b2: 4 }, { b1: 4, b2: 5 })).toBe(false)
  })

  it('triggers iframe print with sanitized PDF title', () => {
    const printMock = vi.fn()
    const focusMock = vi.fn()
    const fakeIframe = {
      contentWindow: { print: printMock, focus: focusMock },
      contentDocument: {
        title: '',
        querySelectorAll: () => [{}, {}, {}],
      },
    }

    const res = exportNotebookToPdf({
      iframe: fakeIframe,
      notebookTitle: 'ICPC Team Reference 2026',
    })
    expect(res.filename).toBe('ICPC-Team-Reference-2026.pdf')
    expect(res.pageCount).toBe(3)
    expect(focusMock).toHaveBeenCalledTimes(1)
    expect(printMock).toHaveBeenCalledTimes(1)
  })

  it('mounts C++ and Python CodeMirror 6 editors without line numbers', () => {
    const { container: cppContainer } = render(
      <CppEditor value="int main() { return 0; }" onChange={() => {}} />,
    )
    expect(cppContainer.querySelector('.cm-editor')).toBeInTheDocument()
    expect(cppContainer.querySelector('.cm-lineNumbers')).toBeNull()

    const { container: pyContainer } = render(
      <PythonEditor value="def f():\n    return 1" onChange={() => {}} />,
    )
    expect(pyContainer.querySelector('.cm-editor')).toBeInTheDocument()
    expect(pyContainer.querySelector('.cm-lineNumbers')).toBeNull()
  })
})
