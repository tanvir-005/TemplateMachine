import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { DndContext } from '@dnd-kit/core'
import { Provider } from 'react-redux'
import { createAppStore } from '@/app/store'
import { addBlock, addSnippet } from '@/features/blocks/blocksSlice'
import { addCategory } from '@/features/categories/categoriesSlice'
import { AppLayout } from '@/components/layout/AppLayout'
import { NotebookSetup } from '@/components/notebook/NotebookSetup'
import { BlockEditor } from '@/components/blocks/BlockEditor'
import { BlockList } from '@/components/blocks/BlockList'
import { useAppSelector } from '@/app/hooks'

function TestWorkspace() {
  const activeView = useAppSelector((state) => state.notebook.activeView)
  return (
    <AppLayout>
      {activeView === 'setup' && <NotebookSetup />}
      {activeView === 'editor' && <BlockEditor />}
    </AppLayout>
  )
}

function renderAppWithStore() {
  const store = createAppStore()
  const utils = render(
    <Provider store={store}>
      <TestWorkspace />
    </Provider>,
  )
  return { store, ...utils }
}

function createTopicFrom(button, title) {
  fireEvent.click(button)
  const dialog = screen.getByRole('dialog')
  fireEvent.change(within(dialog).getByLabelText(/Topic name/i), {
    target: { value: title },
  })
  fireEvent.click(within(dialog).getByRole('button', { name: /Create Topic/i }))
}

describe('End-to-end UI workflows', () => {
  it('confirms before clearing notebook details even when there are no topics', () => {
    const { store } = renderAppWithStore()
    fireEvent.change(screen.getByLabelText(/Notebook Title/i), {
      target: { value: 'My Custom Notebook' },
    })

    fireEvent.click(screen.getByRole('button', { name: /New Blank Notebook/i }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent(/document layout settings/i)

    fireEvent.click(within(dialog).getByRole('button', { name: /Reset Notebook/i }))
    expect(store.getState().notebook.title).toBe('Reference Notebook')
  })

  it('Workflow A: creates notebook, manages members, transitions to editor, adds blocks and snippets', () => {
    const { store } = renderAppWithStore()

    expect(
      screen.getAllByText(/Your notebook exists only in this browser session/i).length,
    ).toBeGreaterThan(0)

    const titleInput = screen.getByLabelText(/Notebook Title/i)
    fireEvent.change(titleInput, { target: { value: 'World Finals Notebook' } })

    const memberInput = screen.getByLabelText(/New team member name/i)
    fireEvent.change(memberInput, { target: { value: 'Alice' } })
    fireEvent.click(screen.getByRole('button', { name: /^Add$/i }))

    fireEvent.change(memberInput, { target: { value: 'Bob' } })
    fireEvent.click(screen.getByRole('button', { name: /^Add$/i }))

    expect(store.getState().notebook.members).toHaveLength(2)

    fireEvent.click(screen.getByRole('button', { name: /Continue to Editor/i }))
    expect(store.getState().notebook.activeView).toBe('editor')

    // The sidebar and category view both ask for a topic name before creating it.
    const sidebarAddTopic = screen.getAllByRole('button', { name: /Add Topic/i })[0]
    fireEvent.click(sidebarAddTopic)
    const createDialog = screen.getByRole('dialog')
    fireEvent.click(within(createDialog).getByRole('button', { name: /Create Topic/i }))
    expect(within(createDialog).getByRole('alert')).toHaveTextContent(/Enter a topic name/i)
    fireEvent.change(within(createDialog).getByLabelText(/Topic name/i), {
      target: { value: 'Binary Search' },
    })
    fireEvent.click(within(createDialog).getByRole('button', { name: /Create Topic/i }))
    expect(store.getState().blocks.items).toHaveLength(1)
    expect(store.getState().blocks.items[0].title).toBe('Binary Search')
    expect(store.getState().blocks.items[0].categoryId).toBe(
      store.getState().categories.items[0].id,
    )

    // Add a Python snippet
    fireEvent.click(screen.getByRole('button', { name: /^Python$/i }))
    expect(store.getState().blocks.items[0].snippets).toHaveLength(2)
  })

  it('Workflow B: uploads C++, Python, TXT, and TEX files and rejects unsupported extensions', async () => {
    const { store } = renderAppWithStore()
    fireEvent.click(screen.getByRole('button', { name: /Continue to Editor/i }))
    createTopicFrom(screen.getAllByRole('button', { name: /Add Topic/i })[0], 'File Imports')

    const uploadInputs = screen.getAllByLabelText(/Upload snippet file/i)
    const mainUploader = uploadInputs[0]

    const makeFile = (name, text) => {
      const f = new File([text], name, { type: 'text/plain' })
      f.text = async () => text
      return f
    }

    fireEvent.change(mainUploader, {
      target: { files: [makeFile('dijkstra.cpp', '#include <bits/stdc++.h>\nint main(){}')] },
    })
    await waitFor(() => {
      const snips = store.getState().blocks.items[0].snippets
      expect(snips.some((s) => s.title === 'dijkstra' && s.type === 'cpp')).toBe(true)
    })

    fireEvent.change(mainUploader, {
      target: { files: [makeFile('solver.py', 'def solve():\n    pass')] },
    })
    await waitFor(() => {
      const snips = store.getState().blocks.items[0].snippets
      expect(snips.some((s) => s.title === 'solver' && s.type === 'python')).toBe(true)
    })

    fireEvent.change(mainUploader, {
      target: { files: [makeFile('notes.txt', 'Use 0-indexed arrays.')] },
    })
    await waitFor(() => {
      const snips = store.getState().blocks.items[0].snippets
      expect(snips.some((s) => s.title === 'notes' && s.type === 'text')).toBe(true)
    })

    fireEvent.change(mainUploader, {
      target: { files: [makeFile('formula.tex', '$O(V + E)$')] },
    })
    await waitFor(() => {
      const snips = store.getState().blocks.items[0].snippets
      expect(snips.some((s) => s.title === 'formula' && s.type === 'latex')).toBe(true)
    })

    // Unsupported extension shows alert
    fireEvent.change(mainUploader, {
      target: { files: [makeFile('photo.png', 'binary')] },
    })
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Unsupported file type/i)
    })

    // Multi-file upload imports valid files and reports invalid ones
    expect(mainUploader).toHaveAttribute('multiple')
    fireEvent.change(mainUploader, {
      target: {
        files: [
          makeFile('kruskal.cpp', 'int kruskal() { return 0; }'),
          makeFile('bad.png', 'binary'),
          makeFile('bfs.py', 'def bfs():\n    pass'),
        ],
      },
    })
    await waitFor(() => {
      const snips = store.getState().blocks.items[0].snippets
      expect(snips.some((s) => s.title === 'kruskal' && s.type === 'cpp')).toBe(true)
      expect(snips.some((s) => s.title === 'bfs' && s.type === 'python')).toBe(true)
      expect(screen.getByRole('alert')).toHaveTextContent(/Unsupported file type for "bad\.png"/i)
    })
  })

  it('Workflow C: creates categories in the tree and confirms cascading category deletion', async () => {
    const { store } = renderAppWithStore()
    fireEvent.click(screen.getByRole('button', { name: /Continue to Editor/i }))

    const catInput = screen.getByLabelText(/New category name/i)
    fireEvent.change(catInput, { target: { value: 'Graph Theory' } })
    fireEvent.click(screen.getByRole('button', { name: /Add category/i }))

    expect(store.getState().categories.items).toHaveLength(2)
    const catId = store.getState().categories.items.find(
      (category) => category.name === 'Graph Theory',
    ).id
    createTopicFrom(screen.getAllByRole('button', { name: /Add Topic/i })[1], 'Dijkstra')
    expect(store.getState().blocks.items[0].categoryId).toBe(catId)
    expect(store.getState().blocks.items[0].title).toBe('Dijkstra')

    // Rename category
    fireEvent.click(screen.getByRole('button', { name: /Rename Graph Theory/i }))
    const renameInput = screen.getByLabelText(/Rename category/i)
    fireEvent.change(renameInput, { target: { value: 'Shortest Paths' } })
    fireEvent.click(screen.getByRole('button', { name: /Save category name/i }))
    expect(store.getState().categories.items.find((category) => category.id === catId).name).toBe(
      'Shortest Paths',
    )

    // Confirm details, cancellation, and cascading deletion.
    fireEvent.click(screen.getByRole('button', { name: /Delete Shortest Paths/i }))
    const deleteDialog = screen.getByRole('dialog')
    expect(deleteDialog).toHaveTextContent(/Dijkstra.*1 snippet/i)
    fireEvent.click(within(deleteDialog).getByRole('button', { name: /Cancel/i }))
    expect(store.getState().blocks.items).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: /Delete Shortest Paths/i }))
    fireEvent.click(screen.getByRole('button', { name: /Delete Category/i }))

    expect(store.getState().categories.items).toHaveLength(1)
    expect(store.getState().categories.items[0].name).toBe('Basic')
    expect(store.getState().blocks.items).toHaveLength(0)
    expect(catId).toBeTruthy()
  })

  it('previews folder imports responsively and creates hierarchy only after confirmation', async () => {
    const store = createAppStore()
    render(
      <Provider store={store}>
        <DndContext>
          <BlockList />
        </DndContext>
      </Provider>,
    )

    const folderInput = screen.getByLabelText(/Select folder to import/i)
    const folderPickerClick = vi.spyOn(folderInput, 'click').mockImplementation(() => {})
    fireEvent.click(screen.getByRole('button', { name: /Advanced Import/i }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveClass('max-h-[calc(100dvh-1rem)]')
    expect(dialog).toHaveClass('sm:w-[calc(100%-2rem)]')
    expect(dialog).toHaveClass('flex-col')
    expect(dialog).toHaveClass('overflow-hidden')
    expect(folderPickerClick).not.toHaveBeenCalled()
    expect(screen.getByText(/Graph Theory\/[\s\S]*Traversal\/[\s\S]*bfs\.cpp/i)).toBeInTheDocument()
    expect(screen.getByText(/C\+\+: \.cpp, \.cc, \.cxx, \.c, \.h, \.hpp/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Choose Folder/i }))
    expect(folderPickerClick).toHaveBeenCalledOnce()
    folderPickerClick.mockRestore()

    const file = {
      name: 'bfs.cpp',
      size: 12,
      webkitRelativePath: 'selected/Graphs/Traversal/bfs.cpp',
      text: () => new Promise((resolve) => setTimeout(() => resolve('int bfs() {}'), 10)),
    }
    const longInvalidFile = {
      name: 'Very_Long_Unbreakable_Problem_Name_Without_Any_Spaces_For_Overflow_Test.cpp',
      size: 12,
      webkitRelativePath: 'CP/Very_Long_Unbreakable_Problem_Name_Without_Any_Spaces_For_Overflow_Test.cpp',
      text: async () => 'int main() {}',
    }
    fireEvent.change(folderInput, { target: { files: [file, longInvalidFile] } })

    expect(screen.getAllByRole('status').some((status) =>
      status.textContent.match(/Reading and checking files/i),
    )).toBe(true)
    expect(store.getState().categories.items.map((category) => category.name)).toEqual(['Basic'])
    expect(store.getState().blocks.items).toHaveLength(0)

    await screen.findByText('Snippets (files)')
    expect(screen.getAllByText('Categories').length).toBeGreaterThan(0)
    const issueItem = screen
      .getByText(/Very_Long_Unbreakable_Problem_Name_Without_Any_Spaces_For_Overflow_Test\.cpp/)
      .closest('li')
    expect(issueItem).toHaveClass('[overflow-wrap:anywhere]')
    expect(store.getState().categories.items.map((category) => category.name)).toEqual(['Basic'])

    fireEvent.click(screen.getByRole('button', { name: /Import Files/i }))
    expect(store.getState().categories.items.map((category) => category.name)).toEqual([
      'Basic',
      'Graphs',
    ])
    expect(store.getState().blocks.items).toHaveLength(1)
    expect(store.getState().blocks.items[0].title).toBe('Traversal')
    expect(store.getState().blocks.items[0].snippets).toEqual([
      expect.objectContaining({ title: 'bfs', type: 'cpp', content: 'int bfs() {}' }),
    ])
    expect(screen.getByText('Added 1 snippet across 1 category and 1 topic.')).toBeInTheDocument()
  })

  it('supports collapsing categories, expanding topic details, and selecting a topic', () => {
    const store = createAppStore()
    store.dispatch(addCategory('Graph Theory'))
    const categoryId = store.getState().categories.items.find(
      (category) => category.name === 'Graph Theory',
    ).id
    store.dispatch(addBlock({ title: 'Breadth First Search', categoryId }))
    const firstTopicId = store.getState().blocks.items[0].id
    store.dispatch(
      addSnippet({
        blockId: firstTopicId,
        title: 'Traversal',
        type: 'cpp',
        content: 'int bfs() {}',
      }),
    )
    store.dispatch(addBlock({ title: 'Depth First Search', categoryId }))

    render(
      <Provider store={store}>
        <DndContext>
          <BlockList />
        </DndContext>
      </Provider>,
    )

    fireEvent.click(screen.getByRole('button', { name: /Collapse Graph Theory category/i }))
    expect(screen.queryByRole('button', { name: /Select topic Breadth First Search/i })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /Expand Graph Theory category/i }))
    expect(
      screen.getByRole('button', { name: /Reorder topic Breadth First Search/i }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Expand topic Breadth First Search/i }))
    expect(screen.getByText('Traversal')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Select topic Breadth First Search/i }))
    expect(store.getState().blocks.selectedBlockId).toBe(firstTopicId)
  })

  it('switches between category browse mode and topic snippet editing', () => {
    const store = createAppStore()
    const categoryId = store.getState().categories.items[0].id
    store.dispatch(addBlock({ title: 'Topic A', categoryId }))
    const topicId = store.getState().blocks.items[0].id
    store.dispatch(
      addSnippet({
        blockId: topicId,
        title: 'Implementation',
        type: 'python',
        content: 'print(1)',
      }),
    )

    render(
      <Provider store={store}>
        <BlockEditor />
      </Provider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Basic' }))
    expect(store.getState().blocks.selectedBlockId).toBeNull()
    expect(screen.getByRole('heading', { name: 'Basic' })).toBeInTheDocument()
    expect(screen.getByText('2 snippets')).toBeInTheDocument()

    fireEvent.click(
      screen.getAllByRole('button').find((button) =>
        button.textContent.includes('Topic A') && button.textContent.includes('2 snippets'),
      ),
    )
    expect(store.getState().blocks.selectedBlockId).toBe(topicId)
    expect(screen.getByRole('heading', { name: 'Topic A' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Topic category')).toBeNull()
    expect(screen.queryByLabelText('Topic Title')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Basic' }))
    expect(store.getState().blocks.selectedBlockId).toBeNull()
  })

  it('opens the topic sidebar in the mobile sheet', () => {
    const store = createAppStore()
    store.dispatch(addCategory('Graph Theory'))
    const categoryId = store.getState().categories.items.find(
      (category) => category.name === 'Graph Theory',
    ).id
    store.dispatch(addBlock({ title: 'Breadth First Search', categoryId }))

    render(
      <Provider store={store}>
        <BlockEditor />
      </Provider>,
    )

    fireEvent.click(screen.getByRole('button', { name: /Categories \(2\)/i }))
    let sheet = screen.getByRole('dialog')
    expect(within(sheet).getByText('Categories')).toBeInTheDocument()
    fireEvent.click(
      within(sheet).getByRole('button', { name: /Collapse Graph Theory category/i }),
    )
    fireEvent.click(within(sheet).getByRole('button', { name: /Close panel/i }))

    fireEvent.click(screen.getByRole('button', { name: /Categories \(2\)/i }))
    sheet = screen.getByRole('dialog')
    expect(
      within(sheet).getByRole('button', { name: /Expand Graph Theory category/i }),
    ).toBeInTheDocument()
  })
})
