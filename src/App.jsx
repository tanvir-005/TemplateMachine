import { Suspense, lazy } from 'react'
import { Provider } from 'react-redux'
import { store } from '@/app/store'
import { useAppSelector } from '@/app/hooks'
import { AppLayout } from '@/components/layout/AppLayout'
import { NotebookSetup } from '@/components/notebook/NotebookSetup'
import { BlockEditor } from '@/components/blocks/BlockEditor'

const PDFPreview = lazy(() =>
  import('@/components/document/PDFPreview').then((mod) => ({ default: mod.PDFPreview })),
)

function WorkspaceRouter() {
  const activeView = useAppSelector((state) => state.notebook.activeView)

  return (
    <AppLayout>
      {activeView === 'setup' && <NotebookSetup />}
      {activeView === 'editor' && <BlockEditor />}
      {activeView === 'preview' && (
        <Suspense
          fallback={
            <div className="flex flex-1 items-center justify-center text-sm text-neutral-500">
              Loading document preview...
            </div>
          }
        >
          <PDFPreview />
        </Suspense>
      )}
    </AppLayout>
  )
}

export function App() {
  return (
    <Provider store={store}>
      <WorkspaceRouter />
    </Provider>
  )
}

export default App
