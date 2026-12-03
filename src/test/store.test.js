import { describe, it, expect } from 'vitest'
import { createAppStore } from '@/app/store'
import {
  addMember,
  removeMember,
  resetNotebook,
  setActiveView,
  updateMember,
  updateNotebookMeta,
} from '@/features/notebook/notebookSlice'
import {
  addCategory,
  deleteCategory,
  renameCategory,
} from '@/features/categories/categoriesSlice'
import {
  addBlock,
  addSnippet,
  assignBlockCategory,
  deleteBlock,
  deleteSnippet,
  duplicateBlock,
  moveBlock,
  reorderBlocks,
  reorderSnippets,
  updateSnippet,
} from '@/features/blocks/blocksSlice'
import {
  DEFAULT_DOCUMENT_SETTINGS,
  sanitizeDocumentSettings,
  updateDocumentSettings,
} from '@/features/document/documentSlice'

describe('Redux store slices (in-memory)', () => {
  it('manages notebook metadata and team members', () => {
    const store = createAppStore()
    store.dispatch(updateNotebookMeta({ title: 'ICPC Notebook', teamName: 'Alpha' }))
    store.dispatch(addMember('Alice'))
    store.dispatch(addMember('Bob'))

    let state = store.getState().notebook
    expect(state.title).toBe('ICPC Notebook')
    expect(state.teamName).toBe('Alpha')
    expect(state.members).toHaveLength(2)

    const aliceId = state.members[0].id
    store.dispatch(updateMember({ id: aliceId, name: 'Alice Chen' }))
    store.dispatch(removeMember(state.members[1].id))
    store.dispatch(setActiveView('editor'))

    state = store.getState().notebook
    expect(state.members).toHaveLength(1)
    expect(state.members[0].name).toBe('Alice Chen')
    expect(state.activeView).toBe('editor')

    store.dispatch(resetNotebook())
    expect(store.getState().notebook.members).toHaveLength(0)
  })

  it('creates, renames, prevents duplicates, and deletes categories while preserving blocks', () => {
    const store = createAppStore()
    store.dispatch(addCategory('Graph Theory'))
    store.dispatch(addCategory('  graph theory  ')) // duplicate ignoring case/whitespace
    store.dispatch(addCategory('Dynamic Programming'))

    let categories = store.getState().categories.items
    expect(categories).toHaveLength(2)

    const graphCatId = categories[0].id
    store.dispatch(addBlock({ title: 'Dijkstra', categoryId: graphCatId }))
    store.dispatch(renameCategory({ id: graphCatId, name: 'Graphs & Trees' }))

    categories = store.getState().categories.items
    expect(categories[0].name).toBe('Graphs & Trees')

    // Attempt renaming to existing name should be ignored
    store.dispatch(renameCategory({ id: graphCatId, name: 'dynamic programming' }))
    expect(store.getState().categories.items[0].name).toBe('Graphs & Trees')

    // Deleting category must preserve block as uncategorized
    store.dispatch(deleteCategory(graphCatId))
    expect(store.getState().categories.items).toHaveLength(1)
    const blocks = store.getState().blocks.items
    expect(blocks).toHaveLength(1)
    expect(blocks[0].title).toBe('Dijkstra')
    expect(blocks[0].categoryId).toBeNull()
  })

  it('duplicates blocks with new unique IDs and reorders blocks and snippets', () => {
    const store = createAppStore()
    store.dispatch(addCategory('Data Structures'))
    const catId = store.getState().categories.items[0].id

    store.dispatch(addBlock({ title: 'Segment Tree', categoryId: catId }))
    const block1Id = store.getState().blocks.items[0].id
    store.dispatch(
      addSnippet({
        blockId: block1Id,
        title: 'Build & Query',
        type: 'cpp',
        content: 'void build() {}',
      }),
    )

    // Reorder snippets inside block1
    const origSnippets = store.getState().blocks.items[0].snippets
    expect(origSnippets).toHaveLength(2)
    store.dispatch(
      reorderSnippets({
        blockId: block1Id,
        activeId: origSnippets[0].id,
        overId: origSnippets[1].id,
      }),
    )
    expect(store.getState().blocks.items[0].snippets[0].title).toBe('Build & Query')

    // Duplicate block
    store.dispatch(duplicateBlock(block1Id))
    let blocks = store.getState().blocks.items
    expect(blocks).toHaveLength(2)
    const copy = blocks[1]
    expect(copy.title).toBe('Segment Tree (Copy)')
    expect(copy.id).not.toBe(block1Id)
    expect(copy.categoryId).toBe(catId)
    expect(copy.snippets).toHaveLength(2)
    expect(copy.snippets[0].id).not.toBe(blocks[0].snippets[0].id)
    expect(copy.snippets[0].content).toBe('void build() {}')

    // Reorder blocks
    store.dispatch(reorderBlocks({ activeId: copy.id, overId: block1Id }))
    blocks = store.getState().blocks.items
    expect(blocks[0].id).toBe(copy.id)
    expect(blocks[1].id).toBe(block1Id)

    // Switch snippet type preserves content
    const snipId = blocks[0].snippets[0].id
    store.dispatch(updateSnippet({ blockId: copy.id, snippetId: snipId, type: 'python' }))
    expect(store.getState().blocks.items[0].snippets[0].type).toBe('python')
    expect(store.getState().blocks.items[0].snippets[0].content).toBe('void build() {}')

    // Delete snippet & delete block
    store.dispatch(deleteSnippet({ blockId: copy.id, snippetId: snipId }))
    expect(store.getState().blocks.items[0].snippets).toHaveLength(1)
    store.dispatch(assignBlockCategory({ blockId: copy.id, categoryId: null }))
    expect(store.getState().blocks.items[0].categoryId).toBeNull()
    store.dispatch(deleteBlock(copy.id))
    expect(store.getState().blocks.items).toHaveLength(1)
  })

  it('moves topics between categories and inserts them at the requested position', () => {
    const store = createAppStore()
    store.dispatch(addCategory('Graphs'))
    store.dispatch(addCategory('Data Structures'))
    const [graphs, dataStructures] = store.getState().categories.items

    store.dispatch(addBlock({ title: 'BFS', categoryId: graphs.id }))
    const bfsId = store.getState().blocks.items[0].id
    store.dispatch(addBlock({ title: 'DFS', categoryId: graphs.id }))
    const dfsId = store.getState().blocks.items[1].id
    store.dispatch(addBlock({ title: 'Fenwick Tree', categoryId: dataStructures.id }))
    const fenwickId = store.getState().blocks.items[2].id
    store.dispatch(addBlock({ title: 'Segment Tree', categoryId: dataStructures.id }))
    const segmentId = store.getState().blocks.items[3].id

    store.dispatch(
      moveBlock({
        activeId: dfsId,
        overId: segmentId,
        categoryId: dataStructures.id,
        position: 'before',
      }),
    )

    let blocks = store.getState().blocks.items
    expect(blocks.map((block) => block.title)).toEqual([
      'BFS',
      'Fenwick Tree',
      'DFS',
      'Segment Tree',
    ])
    expect(blocks.find((block) => block.id === dfsId).categoryId).toBe(dataStructures.id)

    store.dispatch(moveBlock({ activeId: fenwickId, categoryId: graphs.id }))
    blocks = store.getState().blocks.items
    expect(blocks.map((block) => block.title)).toEqual([
      'BFS',
      'Fenwick Tree',
      'DFS',
      'Segment Tree',
    ])
    expect(blocks.find((block) => block.id === fenwickId).categoryId).toBe(graphs.id)
    expect(blocks.find((block) => block.id === bfsId).categoryId).toBe(graphs.id)
  })

  it('sanitizes document settings with safe defaults', () => {
    const store = createAppStore()
    store.dispatch(
      updateDocumentSettings({
        pageSize: 'Letter', // unsupported -> A4
        orientation: 'landscape',
        columns: 3,
        margin: 'compact',
        fontSize: 'small',
        includeCover: false,
      }),
    )

    const doc = store.getState().document
    expect(doc.pageSize).toBe('A4')
    expect(doc.orientation).toBe('landscape')
    expect(doc.columns).toBe(3)
    expect(doc.margin).toBe('compact')
    expect(doc.fontSize).toBe('small')
    expect(doc.includeCover).toBe(false)
    expect(doc.includeTOC).toBe(true)
    expect(doc.pageNumbers).toBe(true)

    expect(sanitizeDocumentSettings({ columns: 99, fontSize: 'huge' })).toEqual(
      DEFAULT_DOCUMENT_SETTINGS,
    )
  })
})
