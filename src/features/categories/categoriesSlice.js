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

const initialState = {
  items: [],
}

const categoriesSlice = createSlice({
  name: 'categories',
  initialState,
  reducers: {
    addCategory: {
      reducer(state, action) {
        const { id, name } = action.payload
        const cleanName = normalizeCategoryName(name)
        if (!cleanName || isDuplicateCategoryName(state.items, cleanName)) {
          return
        }
        state.items.push({ id, name: cleanName })
      },
      prepare(name) {
        return {
          payload: {
            id: createId('cat'),
            name,
          },
        }
      },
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
    },
  },
  extraReducers: (builder) => {
    builder.addCase(resetNotebook, () => initialState)
  },
})

export const { addCategory, renameCategory, deleteCategory } = categoriesSlice.actions

export default categoriesSlice.reducer
