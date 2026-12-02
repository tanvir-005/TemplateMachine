import { configureStore } from '@reduxjs/toolkit'
import notebookReducer from '@/features/notebook/notebookSlice'
import categoriesReducer from '@/features/categories/categoriesSlice'
import blocksReducer from '@/features/blocks/blocksSlice'
import documentReducer from '@/features/document/documentSlice'

export function createAppStore(preloadedState) {
  return configureStore({
    reducer: {
      notebook: notebookReducer,
      categories: categoriesReducer,
      blocks: blocksReducer,
      document: documentReducer,
    },
    preloadedState,
  })
}

export const store = createAppStore()
