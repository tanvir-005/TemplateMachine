import { createSlice } from '@reduxjs/toolkit'
import { createId } from '@/lib/utils'
import { resetNotebook } from '@/features/notebook/notebookSlice'

export function normalizeCategoryName(name) {
  return String(name ?? '').trim().replace(/\s+/g, ' ')
}

export function isDuplicateCategoryName(categories, name, excludeId = null) {
  const normalized = normalizeCategoryName(name).toLowerCase()
  if (!normalized) return false
  return categories.some(
    (cat) => cat.id !== excludeId && normalizeCategoryName(cat.name).toLowerCase() === normalized,
  )
}

export function createInitialCategoriesState() {
  const basic = { id: createId('cat'), name: 'Basic' }
  return {
    items: [basic],
    selectedCategoryId: basic.id,
  }
}

const categoriesSlice = createSlice({
  name: 'categories',
  initialState: createInitialCategoriesState,
  reducers: {
    addCategory: {
      reducer(state, action) {
        const { id, name, select } = action.payload
        const cleanName = normalizeCategoryName(name)
        if (!cleanName || isDuplicateCategoryName(state.items, cleanName)) {
          return
        }
        state.items.push({ id, name: cleanName })
        if (select) {
          state.selectedCategoryId = id
        }
      },
      prepare(input) {
        const { name, select = true } =
          typeof input === 'string' ? { name: input } : input || {}
        return {
          payload: {
            id: createId('cat'),
            name,
            select,
          },
        }
      },
    },
    selectCategory(state, action) {
      state.selectedCategoryId = state.items.some((category) => category.id === action.payload)
        ? action.payload
        : null
    },
    renameCategory(state, action) {
      const { id, name } = action.payload
      const cleanName = normalizeCategoryName(name)
      if (!cleanName || isDuplicateCategoryName(state.items, cleanName, id)) {
        return
      }
      const target = state.items.find((c) => c.id === id)
      if (target) {
        target.name = cleanName
      }
    },
    deleteCategory(state, action) {
      const id = action.payload
      state.items = state.items.filter((c) => c.id !== id)
      if (state.selectedCategoryId === id) {
        state.selectedCategoryId = state.items[0]?.id ?? null
      }
    },
  },
  extraReducers: (builder) => {
    builder.addCase(resetNotebook, () => createInitialCategoriesState())
  },
})

export const {
  addCategory,
  renameCategory,
  deleteCategory,
  selectCategory,
} = categoriesSlice.actions

export default categoriesSlice.reducer
