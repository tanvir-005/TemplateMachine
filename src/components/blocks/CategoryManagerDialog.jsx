import { useState } from 'react'
import { Check, Pencil, Plus, Tag, Trash2, X } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/hooks'
import {
  addCategory,
  deleteCategory,
  isDuplicateCategoryName,
  normalizeCategoryName,
  renameCategory,
} from '@/features/categories/categoriesSlice'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

export function CategoryManagerDialog({ open, onOpenChange }) {
  const dispatch = useAppDispatch()
  const categories = useAppSelector((state) => state.categories.items)
  const blocks = useAppSelector((state) => state.blocks.items)

  const [newName, setNewName] = useState('')
  const [addError, setAddError] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editValue, setEditValue] = useState('')
  const [editError, setEditError] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)

  const handleAdd = (e) => {
    e.preventDefault()
    const clean = normalizeCategoryName(newName)
    if (!clean) {
      setAddError('Category name cannot be empty.')
      return
    }
    if (isDuplicateCategoryName(categories, clean)) {
      setAddError('A category with this name already exists.')
      return
    }
    dispatch(addCategory(clean))
    setNewName('')
    setAddError('')
  }

  const startEdit = (cat) => {
    setEditingId(cat.id)
    setEditValue(cat.name)
    setEditError('')
  }

  const saveEdit = (id) => {
    const clean = normalizeCategoryName(editValue)
    if (!clean) {
      setEditError('Category name cannot be empty.')
      return
    }
    if (isDuplicateCategoryName(categories, clean, id)) {
      setEditError('Another category already uses this name.')
      return
    }
    dispatch(renameCategory({ id, name: clean }))
    setEditingId(null)
    setEditError('')
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-neutral-600" />
              <span>Manage Categories</span>
            </DialogTitle>
            <DialogDescription>
              Create, rename, or delete reusable categories. Deleting a category keeps all its
              topics as uncategorized.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAdd} className="space-y-1.5">
            <div className="flex gap-2">
              <Input
                aria-label="New category name"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value)
                  if (addError) setAddError('')
                }}
                placeholder="e.g., Graph Theory, Data Structures"
              />
              <Button type="submit">
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
            {addError && <p className="text-xs text-red-600">{addError}</p>}
          </form>

          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {categories.length === 0 ? (
              <div className="rounded-lg border border-dashed border-neutral-200 bg-neutral-50 py-8 text-center text-xs text-neutral-500">
                No categories created yet.
              </div>
            ) : (
              categories.map((cat) => {
                const count = blocks.filter((b) => b.categoryId === cat.id).length
                const isEditing = editingId === cat.id

                return (
                  <div
                    key={cat.id}
                    className="flex flex-col gap-1 rounded-lg border border-neutral-200 bg-neutral-50/60 px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      {isEditing ? (
                        <div className="flex flex-1 items-center gap-1.5">
                          <Input
                            aria-label="Rename category"
                            value={editValue}
                            onChange={(e) => {
                              setEditValue(e.target.value)
                              if (editError) setEditError('')
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                saveEdit(cat.id)
                              } else if (e.key === 'Escape') {
                                setEditingId(null)
                                setEditError('')
                              }
                            }}
                            className="h-8 text-sm"
                            autoFocus
                          />
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            aria-label="Save category name"
                            onClick={() => saveEdit(cat.id)}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label="Cancel rename"
                            onClick={() => {
                              setEditingId(null)
                              setEditError('')
                            }}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div className="min-w-0 flex-1">
                            <span className="truncate text-sm font-medium text-neutral-900">
                              {cat.name}
                            </span>
                            <span className="ml-2 text-xs text-neutral-500">
                              ({count} {count === 1 ? 'topic' : 'topics'})
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              aria-label={`Rename ${cat.name}`}
                              onClick={() => startEdit(cat)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              aria-label={`Delete ${cat.name}`}
                              onClick={() => setPendingDelete(cat)}
                              className="text-neutral-500 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                    {isEditing && editError && (
                      <p className="text-xs text-red-600">{editError}</p>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setPendingDelete(null)
        }}
        title={`Delete category "${pendingDelete?.name}"?`}
        description="Topics assigned to this category will not be deleted; they will become uncategorized."
        confirmLabel="Delete Category"
        onConfirm={() => {
          if (pendingDelete) {
            dispatch(deleteCategory(pendingDelete.id))
            setPendingDelete(null)
          }
        }}
      />
    </>
  )
}
