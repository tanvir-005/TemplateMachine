import { configureStore } from '@reduxjs/toolkit'
import notebookReducer from '@/features/notebook/notebookSlice'
import categoriesReducer from '@/features/categories/categoriesSlice'
import blocksReducer from '@/features/blocks/blocksSlice'
import documentReducer from '@/features/document/documentSlice'
import {
  addBlock,
  assignBlockCategory,
  moveBlock,
  moveSnippet,
  updateBlock,
} from '@/features/blocks/blocksSlice'

function requireExistingCategory({ getState }) {
  return (next) => (action) => {
    if (!action || typeof action !== 'object') return next(action)

    const categories = getState().categories.items
    const categoryId = action.payload?.categoryId ?? action.payload?.targetCategoryId
    const categoryIsRequired =
      action.type === addBlock.type ||
      (action.type === updateBlock.type && action.payload?.categoryId !== undefined) ||
      action.type === assignBlockCategory.type ||
      (action.type === moveBlock.type && action.payload?.categoryId !== undefined) ||
      (action.type === moveSnippet.type && action.payload?.targetCategoryId !== undefined)

    if (categoryIsRequired && !categories.some((category) => category.id === categoryId)) {
      throw new Error('Topics must be assigned to an existing category.')
    }

    return next(action)
  }
}

export function createAppStore(preloadedState) {
  return configureStore({
    reducer: {
      notebook: notebookReducer,
      categories: categoriesReducer,
      blocks: blocksReducer,
      document: documentReducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(requireExistingCategory),
    preloadedState,
  })
}

export const store = createAppStore()
