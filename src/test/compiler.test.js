import { describe, it, expect } from 'vitest'
import { validateNotebookForExport } from '@/compiler/validateNotebook'
import {
  detectSnippetTypeFromFilename,
  extractSnippetTitleFromFilename,
  readSnippetFile,
} from '@/lib/snippetFileUpload'
import { renderLatexContent } from '@/compiler/renderLatex'
import { renderCodeToHtml } from '@/compiler/renderCode'
import { generateCoverHtml } from '@/compiler/generateCover'
import { buildTocGroups, generateIndexHtml } from '@/compiler/generateIndex'
import { extractBlockPageMap } from '@/compiler/paginate'
import { buildDocumentStyles } from '@/compiler/buildDocumentStyles'
import { sanitizePdfFilename } from '@/lib/utils'

describe('File upload and extension detection', () => {
  it('detects all supported snippet extensions', () => {
    expect(detectSnippetTypeFromFilename('notes.txt')).toBe('text')
    expect(detectSnippetTypeFromFilename('math.tex')).toBe('latex')
    expect(detectSnippetTypeFromFilename('dijkstra.cpp')).toBe('cpp')
    expect(detectSnippetTypeFromFilename('tree.cc')).toBe('cpp')
    expect(detectSnippetTypeFromFilename('fft.cxx')).toBe('cpp')
    expect(detectSnippetTypeFromFilename('fast.c')).toBe('cpp')
    expect(detectSnippetTypeFromFilename('template.h')).toBe('cpp')
    expect(detectSnippetTypeFromFilename('segtree.hpp')).toBe('cpp')
    expect(detectSnippetTypeFromFilename('bfs.py')).toBe('python')
    expect(detectSnippetTypeFromFilename('image.png')).toBeNull()
    expect(detectSnippetTypeFromFilename('archive.zip')).toBeNull()
  })

  it('extracts snippet title without extension', () => {
    expect(extractSnippetTitleFromFilename('segment_tree.cpp')).toBe('segment_tree')
    expect(extractSnippetTitleFromFilename('my.algo.v2.py')).toBe('my.algo.v2')
  })

  it('reads valid files and rejects unsupported, empty, or oversized files', async () => {
    const validFile = {
      name: 'fenwick.cpp',
      size: 32,
      text: async () => 'int sum(int i) { return 0; }',
    }
    const parsed = await readSnippetFile(validFile)
    expect(parsed).toEqual({
      title: 'fenwick',
      type: 'cpp',
      content: 'int sum(int i) { return 0; }',
    })

    await expect(
      readSnippetFile({ name: 'bad.js', size: 10, text: async () => 'x' }),
    ).rejects.toThrow(/Unsupported file type/i)

    await expect(
      readSnippetFile({ name: 'empty.txt', size: 0, text: async () => '' }),
    ).rejects.toThrow(/empty/i)

    await expect(
      readSnippetFile({ name: 'huge.cpp', size: 3 * 1024 * 1024, text: async () => 'a' }),
    ).rejects.toThrow(/exceeds/i)
  })
})

describe('Notebook validation for export', () => {
  it('reports missing title, empty blocks, unsupported types, and invalid LaTeX', () => {
    const missingTitle = validateNotebookForExport({
      notebook: { title: '   ' },
      blocks: [],
    })
    expect(missingTitle.valid).toBe(false)
    expect(missingTitle.errors.map((e) => e.code)).toContain('MISSING_TITLE')
    expect(missingTitle.errors.map((e) => e.code)).toContain('NO_BLOCKS')

    const withEmptyBlock = validateNotebookForExport({
      notebook: { title: 'My Notebook' },
      blocks: [
        {
          id: 'b1',
          title: 'Empty Graph Block',
          snippets: [{ id: 's1', title: 'Notes', type: 'text', content: '   ' }],
        },
        {
          id: 'b2',
          title: 'Bad Type Block',
          snippets: [{ id: 's2', title: 'Rust', type: 'rust', content: 'fn main() {}' }],
        },
        {
          id: 'b3',
          title: 'Math Block',
          snippets: [{ id: 's3', title: 'Broken', type: 'latex', content: '$\\frac{1}{$' }],
        },
      ],
    })

    expect(withEmptyBlock.valid).toBe(false)
    expect(withEmptyBlock.errors.some((e) => e.message.includes('Empty Graph Block'))).toBe(true)
    expect(withEmptyBlock.errors.some((e) => e.message.includes('Bad Type Block'))).toBe(true)
    expect(withEmptyBlock.warnings.some((w) => w.code === 'INVALID_LATEX')).toBe(true)
  })
})

describe('Renderers, cover, TOC, and page mapping', () => {
  it('renders KaTeX math safely and escapes HTML', () => {
    const res = renderLatexContent(
      'Complexity $O(n \\log n)$ and matrix \\[\\begin{bmatrix}1 & 2\\\\3 & 4\\end{bmatrix}\\] <script>alert(1)</script>',
    )
    expect(res.errors).toHaveLength(0)
    expect(res.html).toContain('katex')
    expect(res.html).not.toContain('<script>')
    expect(res.html).toContain('&lt;script&gt;')
  })

  it('highlights C++ and Python without line numbers and preserves whitespace', () => {
    const cppHtml = renderCodeToHtml('int main() {\n  return 0;\n}', 'cpp')
    expect(cppHtml).toContain('tok-type')
    expect(cppHtml).toContain('tok-keyword')
    expect(cppHtml).not.toContain('line-number')

    const pyHtml = renderCodeToHtml('def solve(n):\n    return n * 2\n', 'python')
    expect(pyHtml).toContain('tok-keyword')
    expect(pyHtml).toContain('def')
  })

  it('generates cover omitting blank optional fields', () => {
    const html = generateCoverHtml({
      title: 'ICPC Team Reference',
      teamName: 'Bitwise',
      university: '',
      contestName: 'World Finals',
      members: [{ id: '1', name: 'Ada' }, { id: '2', name: 'Linus' }],
      coach: '',
      createdAt: '2026-12-02',
    })
    expect(html).toContain('ICPC Team Reference')
    expect(html).toContain('Bitwise')
    expect(html).toContain('Ada')
    expect(html).not.toContain('Institution')
    expect(html).not.toContain('Coach')
  })

  it('groups TOC by categories, preserves order, handles uncategorized, and maps real page numbers', () => {
    const categories = [
      { id: 'c1', name: 'Data Structures' },
      { id: 'c2', name: 'Graph Theory' },
    ]
    const blocks = [
      { id: 'b1', title: 'Segment Tree', categoryId: 'c1', snippets: [{ id: 's1', type: 'cpp', content: 'code' }] },
      { id: 'b2', title: 'Dijkstra', categoryId: 'c2', snippets: [{ id: 's2', type: 'cpp', content: 'code' }] },
      { id: 'b3', title: 'Fenwick Tree', categoryId: 'c1', snippets: [{ id: 's3', type: 'cpp', content: 'code' }] },
      { id: 'b4', title: 'Fast IO', categoryId: null, snippets: [{ id: 's4', type: 'cpp', content: 'code' }] },
    ]

    const groups = buildTocGroups({ blocks, categories })
    expect(groups.map((g) => g.title)).toEqual(['Data Structures', 'Graph Theory', 'Uncategorized'])
    expect(groups[0].items.map((i) => i.title)).toEqual(['Segment Tree', 'Fenwick Tree'])

    // Simulate paginated DOM pages (including multi-page block b2 spanning pages 5 and 6)
    const root = document.createElement('div')
    root.innerHTML = `
      <div class="pagedjs_page" data-page-number="3"><div data-block-id="b1"></div></div>
      <div class="pagedjs_page" data-page-number="4"><div data-block-id="b3"></div></div>
      <div class="pagedjs_page" data-page-number="5"><div data-block-id="b2"></div></div>
      <div class="pagedjs_page" data-page-number="6"><div data-block-id="b2"></div><div data-block-id="b4"></div></div>
    `
    const pageMap = extractBlockPageMap(root)
    expect(pageMap).toEqual({ b1: 3, b3: 4, b2: 5, b4: 6 })

    const tocHtml = generateIndexHtml({ blocks, categories, pageMap })
    expect(tocHtml).toContain('Segment Tree')
    expect(tocHtml).toContain('03')
    expect(tocHtml).toContain('05')
    expect(tocHtml).toContain('06')
  })

  it('builds dynamic document CSS and sanitizes PDF filenames', () => {
    const css = buildDocumentStyles(
      {
        pageSize: 'A4',
        orientation: 'landscape',
        columns: 3,
        margin: 'compact',
        fontSize: 'small',
        pageNumbers: false,
      },
      'Team Reference',
    )
    expect(css).toContain('size: A4 landscape;')
    expect(css).toContain('--tm-columns: 3;')
    expect(css).toContain('margin: 10mm 9mm;')
    expect(css).toContain('content: none;')

    expect(sanitizePdfFilename('ICPC: Reference / 2026?')).toBe('ICPC-Reference-2026.pdf')
    expect(sanitizePdfFilename('')).toBe('CP-Reference-Notebook.pdf')
  })
})
