import { describe, it, expect, vi } from 'vitest'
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
import { buildDocumentHtml, extractBlockPageMap, runPaginatedRender } from '@/compiler/paginate'
import { buildDocumentStyles } from '@/compiler/buildDocumentStyles'
import { renderContentHtml } from '@/compiler/renderContent'
import { sanitizePdfFilename } from '@/lib/utils'
import { parseFolderImportFiles } from '@/lib/folderImport'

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

    await expect(
      readSnippetFile({ name: 'lying.txt', size: 1, text: async () => 'x'.repeat(3 * 1024 * 1024) }),
    ).rejects.toThrow(/exceeds/i)
  })
})

describe('Advanced folder import parsing', () => {
  const makeFile = (path, content) => {
    const name = path.split('/').at(-1)
    return {
      name,
      size: new TextEncoder().encode(content).byteLength,
      webkitRelativePath: path,
      text: async () => content,
    }
  }

  it('groups folder hierarchy, detects extensions, and disambiguates duplicate file titles', async () => {
    const result = await parseFolderImportFiles([
      makeFile('root/Graphs/BFS/bfs.cpp', 'int bfs() { return 1; }'),
      makeFile('root/graphs/bfs/bfs.cc', 'int bfs() { return 2; }'),
      makeFile('root/Graphs/DFS/dfs.py', 'def dfs(): pass'),
      makeFile('root/Graphs/DFS/notes.txt', 'Graph notes'),
      makeFile('root/Graphs/DFS/formula.tex', '$O(V + E)$'),
      makeFile('root/Graphs/DFS/image.png', 'not supported'),
      makeFile('root/stray.cpp', 'wrong folder depth'),
      makeFile('root/Graphs/DFS/empty.py', '   '),
    ])

    expect(result.categoryCount).toBe(1)
    expect(result.blockCount).toBe(2)
    expect(result.snippetCount).toBe(5)
    expect(result.categories[0].name).toBe('Graphs')
    expect(result.categories[0].blocks[0].name).toBe('BFS')
    expect(result.categories[0].blocks[0].snippets.map((snippet) => snippet.title)).toEqual([
      'bfs',
      'bfs (2)',
    ])
    expect(result.categories[0].blocks[0].snippets.map((snippet) => snippet.type)).toEqual([
      'cpp',
      'cpp',
    ])
    expect(result.categories[0].blocks[1].snippets.map((snippet) => snippet.type)).toEqual([
      'python',
      'text',
      'latex',
    ])
    expect(result.issues).toHaveLength(3)
    expect(result.issues.map((issue) => issue.path)).toContain('root/Graphs/DFS/image.png')
    expect(result.issues.map((issue) => issue.path)).toContain('root/Graphs/DFS/empty.py')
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

  it('renders the cover title, team, metadata, and members in the requested hierarchy', () => {
    const html = generateCoverHtml({
      title: 'ICPC <Reference>',
      teamName: 'Bitwise & Co',
      university: 'Example University',
      contestName: 'World Finals',
      members: [{ id: '1', name: 'Ada <Lovelace>' }, { id: '2', name: 'Linus' }],
      coach: 'Coach One',
      createdAt: '2026-12-02',
    })
    expect(html).not.toContain('tm-cover-kicker')
    expect(html).not.toContain('COMPETITIVE PROGRAMMING REFERENCE')
    expect(html.indexOf('tm-cover-title')).toBeLessThan(html.indexOf('tm-cover-team'))
    expect(html.indexOf('tm-cover-team')).toBeLessThan(html.indexOf('Example University'))
    expect(html).toContain('ICPC &lt;Reference&gt;')
    expect(html).toContain('Bitwise &amp; Co')
    expect(html).toContain('Ada &lt;Lovelace&gt;')
    expect(html).toContain('<span class="tm-cover-member">Ada &lt;Lovelace&gt;</span>')
    expect(html).toContain('<span class="tm-cover-member">Linus</span>')
    expect(html).toContain('World Finals')
    expect(html).toContain('Coach One')
    expect(html).toContain('2026-12-02')
    expect(html).not.toContain(' &middot; ')
  })

  it('omits empty snippet headings and keeps explicitly supplied snippet titles', () => {
    const { html } = renderContentHtml({
      blocks: [
        {
          id: 'b1',
          title: 'Algorithms',
          snippets: [
            { id: 's1', type: 'cpp', title: '', content: 'int main() {}' },
            { id: 's2', type: 'python', title: '', content: 'def solve(): pass' },
            { id: 's3', type: 'cpp', title: 'My implementation', content: 'int solve() {}' },
          ],
        },
      ],
      categories: [],
    })
    expect(html).not.toContain('C++ Implementation')
    expect(html).not.toContain('Python Implementation')
    expect(html).toContain('<h4 class="tm-snippet-title">My implementation</h4>')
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
    expect(css).toContain('.tm-toc-groups')
    expect(css).toContain('column-count: 3;')
    expect(css).toContain('margin: 10mm 9mm;')
    expect(css).toContain('content: none;')

    expect(sanitizePdfFilename('ICPC: Reference / 2026?')).toBe('ICPC-Reference-2026.pdf')
    expect(sanitizePdfFilename('')).toBe('CP-Reference-Notebook.pdf')
  })

  it('uses the selected column count for TOC layout and regenerates page labels for that layout', async () => {
    const target = { currentPages: [] }
    target.querySelectorAll = (selector) =>
      selector === '.pagedjs_page' ? target.currentPages : []
    const doc = {
      open: vi.fn(),
      write: vi.fn(),
      close: vi.fn(),
      createElement: () => ({}),
      head: { appendChild: vi.fn() },
      getElementById: () => target,
    }
    const renderedTocHtml = []
    class FakePreviewer {
      async preview(html, styles) {
        renderedTocHtml.push(html)
        const css = Object.values(styles[0])[0]
        const columns = Number(css.match(/--tm-columns:\s*(\d+)/)?.[1])
        const pageNumber = columns === 3 ? 8 : 3
        target.currentPages = [
          {
            getAttribute: () => String(pageNumber),
            querySelectorAll: () => [{ getAttribute: () => 'b1' }],
          },
        ]
        return { total: 1 }
      }
    }
    const iframe = {
      contentDocument: doc,
      contentWindow: { Paged: { Previewer: FakePreviewer } },
    }
    const common = {
      iframe,
      notebook: { title: 'Notebook' },
      categories: [{ id: 'c1', name: 'Graphs' }],
      blocks: [
        {
          id: 'b1',
          title: 'Breadth First Search',
          categoryId: 'c1',
          snippets: [{ id: 's1', type: 'cpp', title: 'BFS', content: 'int bfs() {}' }],
        },
      ],
    }

    const oneColumn = await runPaginatedRender({
      ...common,
      documentSettings: { columns: 1, includeCover: false, includeTOC: true },
    })
    const threeColumns = await runPaginatedRender({
      ...common,
      documentSettings: { columns: 3, includeCover: false, includeTOC: true },
    })

    expect(oneColumn.pageMap).toEqual({ b1: 3 })
    expect(threeColumns.pageMap).toEqual({ b1: 8 })
    expect(renderedTocHtml.some((html) => html.includes('>03</span>'))).toBe(true)
    expect(renderedTocHtml.some((html) => html.includes('>08</span>'))).toBe(true)

    const settingsCss = buildDocumentStyles({ columns: 1 })
    expect(settingsCss).toContain('--tm-columns: 1;')
    const multiColumnHtml = buildDocumentHtml({
      ...common,
      documentSettings: { columns: 3, includeCover: false, includeTOC: true },
      pageMap: { b1: 8 },
    })
    expect(multiColumnHtml.html).toContain('Breadth First Search')
    expect(generateIndexHtml({ blocks: common.blocks, categories: common.categories, pageMap: { b1: 8 } }))
      .toContain('>08</span>')
  })
})
