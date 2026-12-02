import { createSlice } from '@reduxjs/toolkit'
import { createId } from '@/lib/utils'

const todayISO = () => new Date().toISOString().slice(0, 10)

export const createInitialNotebookState = () => ({
  id: createId('nb'),
  title: 'Competitive Programming Reference',
  teamName: '',
  university: '',
  contestName: '',
  members: [],
  coach: '',
  createdAt: todayISO(),
  activeView: 'setup',
})

const notebookSlice = createSlice({
  name: 'notebook',
  initialState: createInitialNotebookState(),
  reducers: {
    updateNotebookMeta(state, action) {
      const allowed = ['title', 'teamName', 'university', 'contestName', 'coach', 'createdAt']
      for (const key of allowed) {
        if (key in action.payload && typeof action.payload[key] === 'string') {
          state[key] = action.payload[key]
        }
      }
    },
    addMember(state, action) {
      const name = String(action.payload ?? '').trim()
      if (!name) return
      state.members.push({
        id: createId('member'),
        name,
      })
    },
    updateMember(state, action) {
      const { id, name } = action.payload
      const member = state.members.find((m) => m.id === id)
      if (member) {
        member.name = String(name ?? '')
      }
    },
    removeMember(state, action) {
      state.members = state.members.filter((m) => m.id !== action.payload)
    },
    setActiveView(state, action) {
      const view = action.payload
      if (view === 'setup' || view === 'editor' || view === 'preview') {
        state.activeView = view
      }
    },
    resetNotebook() {
      return createInitialNotebookState()
    },
  },
})

export const {
  updateNotebookMeta,
  addMember,
  updateMember,
  removeMember,
  setActiveView,
  resetNotebook,
} = notebookSlice.actions

export default notebookSlice.reducer
