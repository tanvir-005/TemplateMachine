import { createSlice } from '@reduxjs/toolkit'
import { arrayMove } from '@dnd-kit/sortable'
import { createId } from '@/lib/utils'
import { deleteCategory } from '@/features/categories/categoriesSlice'
import { resetNotebook } from '@/features/notebook/notebookSlice'

export const SNIPPET_TYPES = ['text', 'latex', 'cpp', 'python']

export function isValidSnippetType(type) {
  return SNIPPET_TYPES.includes(type)
}

function createDefaultSnippet(overrides = {}) {
  return {
    id: createId('snip'),
    title: typeof overrides.title === 'string' ? overrides.title : 'Notes',
    type: isValidSnippetType(overrides.type) ? overrides.type : 'text',
    content: typeof overrides.content === 'string' ? overrides.content : '',
  }
}

const initialState = {
  items: [],
  selectedBlockId: null,
  selectedSnippetId: null,
  searchQuery: '',
}

const blocksSlice = createSlice({
  name: 'blocks',
  initialState,
  reducers: {
    addBlock: {
      reducer(state, action) {
        const { id, title, categoryId, initialSnippet, initialSnippets } = action.payload
        if (typeof categoryId !== 'string' || !categoryId) return
        const snippets = Array.isArray(initialSnippets)
          ? initialSnippets.map(createDefaultSnippet)
          : [createDefaultSnippet(initialSnippet)]
        const block = {
          id,
          title: String(title || 'Untitled Topic').trim() || 'Untitled Topic',
          categoryId,
          snippets,
        }
        state.items.push(block)
        state.selectedBlockId = block.id
        state.selectedSnippetId = snippets[0]?.id ?? null
      },
      prepare({ title = 'Untitled Topic', categoryId, initialSnippet, initialSnippets } = {}) {
        return {
          payload: {
            id: createId('blk'),
            title,
            categoryId,
            initialSnippet,
            initialSnippets,
          },
        }
      },
    },
    selectBlock(state, action) {
      const blockId = action.payload
      const block = state.items.find((b) => b.id === blockId)
      if (!block) {
        state.selectedBlockId = null
        state.selectedSnippetId = null
        return
      }
      state.selectedBlockId = block.id
      state.selectedSnippetId = block.snippets[0]?.id ?? null
    },
    selectSnippet(state, action) {
      state.selectedSnippetId = action.payload
    },
    updateBlock(state, action) {
      const { id, title, categoryId } = action.payload
      const block = state.items.find((b) => b.id === id)
      if (!block) return
      if (typeof title === 'string') {
        block.title = title
      }
      if (typeof categoryId === 'string' && categoryId) {
        block.categoryId = categoryId
      }
    },
    assignBlockCategory(state, action) {
      const { blockId, categoryId } = action.payload
      const block = state.items.find((b) => b.id === blockId)
      if (block && typeof categoryId === 'string' && categoryId) {
        block.categoryId = categoryId
      }
    },
    duplicateBlock(state, action) {
      const index = state.items.findIndex((b) => b.id === action.payload)
      if (index === -1) return
      const source = state.items[index]
      const newSnippets = source.snippets.map((s) => ({
        ...s,
        id: createId('snip'),
      }))
      const copy = {
        id: createId('blk'),
        title: `${source.title || 'Untitled Topic'} (Copy)`,
        categoryId: source.categoryId,
        snippets: newSnippets,
      }
      state.items.splice(index + 1, 0, copy)
      state.selectedBlockId = copy.id
      state.selectedSnippetId = copy.snippets[0]?.id ?? null
    },
    deleteBlock(state, action) {
      const id = action.payload
      const index = state.items.findIndex((b) => b.id === id)
      if (index === -1) return
      state.items.splice(index, 1)
      if (state.selectedBlockId === id) {
        const nextBlock = state.items[index] || state.items[index - 1] || null
        state.selectedBlockId = nextBlock?.id ?? null
        state.selectedSnippetId = nextBlock?.snippets[0]?.id ?? null
      }
    },
    reorderBlocks(state, action) {
      const { activeId, overId } = action.payload
      if (!activeId || !overId || activeId === overId) return
      const oldIndex = state.items.findIndex((b) => b.id === activeId)
      const newIndex = state.items.findIndex((b) => b.id === overId)
      if (oldIndex !== -1 && newIndex !== -1) {
        state.items = arrayMove(state.items, oldIndex, newIndex)
      }
    },
    moveBlock(state, action) {
      const { activeId, overId, categoryId, position = 'after' } = action.payload
      if (!activeId || activeId === overId) return
      if (categoryId !== undefined && (typeof categoryId !== 'string' || !categoryId)) return

      const oldIndex = state.items.findIndex((block) => block.id === activeId)
      if (oldIndex === -1) return

      const [movingBlock] = state.items.splice(oldIndex, 1)
      if (categoryId !== undefined) {
        movingBlock.categoryId = categoryId || null
      }

      const targetIndex = overId
        ? state.items.findIndex((block) => block.id === overId)
        : -1
      let insertIndex
      if (targetIndex !== -1) {
        insertIndex = targetIndex + (position === 'before' ? 0 : 1)
      } else {
        const targetCategoryId = categoryId !== undefined ? categoryId : movingBlock.categoryId
        const lastCategoryIndex = state.items.reduce(
          (lastIndex, block, index) =>
            block.categoryId === targetCategoryId ? index : lastIndex,
          -1,
        )
        insertIndex = lastCategoryIndex === -1 ? state.items.length : lastCategoryIndex + 1
      }

      state.items.splice(insertIndex, 0, movingBlock)
    },
    moveSnippet: {
      reducer(state, action) {
        const {
          sourceBlockId,
          snippetId,
          targetBlockId,
          targetCategoryId,
          overSnippetId,
          position = 'after',
          createdBlockId,
        } = action.payload
        const source = state.items.find((block) => block.id === sourceBlockId)
        const sourceIndex =
          source?.snippets.findIndex((snippet) => snippet.id === snippetId) ?? -1
        if (!source || sourceIndex < 0) return

        if (targetBlockId === sourceBlockId) {
          const targetIndex = source.snippets.findIndex(
            (snippet) => snippet.id === overSnippetId,
          )
          if (targetIndex < 0 || targetIndex === sourceIndex) return
          const [snippet] = source.snippets.splice(sourceIndex, 1)
          const adjustedTargetIndex = source.snippets.findIndex(
            (item) => item.id === overSnippetId,
          )
          source.snippets.splice(
            adjustedTargetIndex + (position === 'after' ? 1 : 0),
            0,
            snippet,
          )
          return
        }

        const [snippet] = source.snippets.splice(sourceIndex, 1)
        const target = state.items.find((block) => block.id === targetBlockId)
        if (target) {
          const targetIndex = target.snippets.findIndex(
            (item) => item.id === overSnippetId,
          )
          const insertIndex =
            targetIndex < 0 ? target.snippets.length : targetIndex + (position === 'after' ? 1 : 0)
          target.snippets.splice(insertIndex, 0, snippet)
          return
        }

        if (typeof targetCategoryId !== 'string' || !targetCategoryId || !createdBlockId) {
          source.snippets.splice(sourceIndex, 0, snippet)
          return
        }
        if (state.items.some((block) => block.categoryId === targetCategoryId)) {
          source.snippets.splice(sourceIndex, 0, snippet)
          return
        }

        state.items.push({
          id: createdBlockId,
          title: 'Untitled Topic',
          categoryId: targetCategoryId,
          snippets: [snippet],
        })
        state.selectedBlockId = createdBlockId
        state.selectedSnippetId = snippet.id
      },
      prepare(payload) {
        return {
          payload: {
            ...payload,
            createdBlockId: createId('blk'),
          },
        }
      },
    },
    setSearchQuery(state, action) {
      state.searchQuery = String(action.payload ?? '')
    },
    addSnippet: {
      reducer(state, action) {
        const { blockId, snippet } = action.payload
        const block = state.items.find((b) => b.id === blockId)
        if (!block) return
        block.snippets.push(snippet)
        state.selectedSnippetId = snippet.id
      },
      prepare({ blockId, title = 'New Snippet', type = 'cpp', content = '' }) {
        return {
          payload: {
            blockId,
            snippet: createDefaultSnippet({ title, type, content }),
          },
        }
      },
    },
    updateSnippet(state, action) {
      const { blockId, snippetId, title, type, content } = action.payload
      const block = state.items.find((b) => b.id === blockId)
      if (!block) return
      const snippet = block.snippets.find((s) => s.id === snippetId)
      if (!snippet) return
      if (typeof title === 'string') {
        snippet.title = title
      }
      if (type !== undefined && isValidSnippetType(type)) {
        snippet.type = type
      }
      if (typeof content === 'string') {
        snippet.content = content
      }
    },
    deleteSnippet(state, action) {
      const { blockId, snippetId } = action.payload
      const block = state.items.find((b) => b.id === blockId)
      if (!block) return
      const idx = block.snippets.findIndex((s) => s.id === snippetId)
      if (idx === -1) return
      block.snippets.splice(idx, 1)
      if (state.selectedSnippetId === snippetId) {
        const next = block.snippets[idx] || block.snippets[idx - 1] || null
        state.selectedSnippetId = next?.id ?? null
      }
    },
    reorderSnippets(state, action) {
      const { blockId, activeId, overId } = action.payload
      if (!activeId || !overId || activeId === overId) return
      const block = state.items.find((b) => b.id === blockId)
      if (!block) return
      const oldIndex = block.snippets.findIndex((s) => s.id === activeId)
      const newIndex = block.snippets.findIndex((s) => s.id === overId)
      if (oldIndex !== -1 && newIndex !== -1) {
        block.snippets = arrayMove(block.snippets, oldIndex, newIndex)
      }
    },
  },
  extraReducers: (builder) => {
    builder.addCase(deleteCategory, (state, action) => {
      const categoryId = action.payload
      const deletedSelectedBlock = state.items.some(
        (block) => block.categoryId === categoryId && block.id === state.selectedBlockId,
      )
      state.items = state.items.filter((block) => block.categoryId !== categoryId)
      if (deletedSelectedBlock) {
        state.selectedBlockId = null
        state.selectedSnippetId = null
      }
    })
    builder.addCase(resetNotebook, () => initialState)
  },
})

export const {
  addBlock,
  selectBlock,
  selectSnippet,
  updateBlock,
  assignBlockCategory,
  duplicateBlock,
  deleteBlock,
  reorderBlocks,
  moveBlock,
  moveSnippet,
  setSearchQuery,
  addSnippet,
  updateSnippet,
  deleteSnippet,
  reorderSnippets,
} = blocksSlice.actions

export default blocksSlice.reducer
