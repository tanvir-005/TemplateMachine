import { createSlice } from '@reduxjs/toolkit'
import { resetNotebook } from '@/features/notebook/notebookSlice'

export const DEFAULT_DOCUMENT_SETTINGS = {
  pageSize: 'A4',
  orientation: 'portrait',
  columns: 2,
  margin: 'standard',
  fontSize: 'medium',
  includeCover: true,
  includeTOC: true,
  pageNumbers: true,
}

export function sanitizeDocumentSettings(raw = {}) {
  const pageSize = raw.pageSize === 'A4' ? 'A4' : DEFAULT_DOCUMENT_SETTINGS.pageSize
  const orientation =
    raw.orientation === 'portrait' || raw.orientation === 'landscape'
      ? raw.orientation
      : DEFAULT_DOCUMENT_SETTINGS.orientation
  const columnsNum = Number(raw.columns)
  const columns =
    columnsNum === 1 || columnsNum === 2 || columnsNum === 3
      ? columnsNum
      : DEFAULT_DOCUMENT_SETTINGS.columns
  const margin =
    raw.margin === 'standard' || raw.margin === 'compact'
      ? raw.margin
      : DEFAULT_DOCUMENT_SETTINGS.margin
  const fontSize =
    raw.fontSize === 'small' || raw.fontSize === 'medium' || raw.fontSize === 'large'
      ? raw.fontSize
      : DEFAULT_DOCUMENT_SETTINGS.fontSize
  const includeCover =
    typeof raw.includeCover === 'boolean'
      ? raw.includeCover
      : DEFAULT_DOCUMENT_SETTINGS.includeCover
  const includeTOC =
    typeof raw.includeTOC === 'boolean' ? raw.includeTOC : DEFAULT_DOCUMENT_SETTINGS.includeTOC
  const pageNumbers =
    typeof raw.pageNumbers === 'boolean' ? raw.pageNumbers : DEFAULT_DOCUMENT_SETTINGS.pageNumbers

  return {
    pageSize,
    orientation,
    columns,
    margin,
    fontSize,
    includeCover,
    includeTOC,
    pageNumbers,
  }
}

const documentSlice = createSlice({
  name: 'document',
  initialState: { ...DEFAULT_DOCUMENT_SETTINGS },
  reducers: {
    updateDocumentSettings(state, action) {
      return sanitizeDocumentSettings({ ...state, ...action.payload })
    },
    resetDocumentSettings() {
      return { ...DEFAULT_DOCUMENT_SETTINGS }
    },
  },
  extraReducers: (builder) => {
    builder.addCase(resetNotebook, () => ({ ...DEFAULT_DOCUMENT_SETTINGS }))
  },
})

export const { updateDocumentSettings, resetDocumentSettings } = documentSlice.actions

export default documentSlice.reducer
